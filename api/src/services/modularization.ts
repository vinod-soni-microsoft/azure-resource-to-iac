import { categorizeResource, getModuleFilename } from '../lib/moduleMapping.js';
import { ModuleCategory } from '../types/index.js';
import logger from '../lib/logger.js';

export interface ModuleFile {
  filename: string;
  content: string;
  category: ModuleCategory;
  resourceCount: number;
}

export class ModularizationService {
  splitIntoModules(bicepContent: string): Map<ModuleCategory, string> {
    logger.info('Splitting Bicep into modules');

    const modules = new Map<ModuleCategory, string[]>();
    
    // Initialize all module categories
    Object.values(ModuleCategory).forEach(category => {
      modules.set(category as ModuleCategory, []);
    });

    // Parse the bicep content to extract resources
    const resourceMatches = bicepContent.matchAll(
      /resource\s+(\w+)\s+'([^']+)'(?:\s*=\s*\{[\s\S]*?\n\}(?:\n|$))/g
    );

    let matchCount = 0;
    for (const match of resourceMatches) {
      matchCount++;
      const resourceDeclaration = match[0];
      const resourceType = match[2];
      
      logger.info({ resourceType, resourceName: match[1] }, 'Found resource for modularization');
      
      const category = categorizeResource(resourceType);
      const categoryModules = modules.get(category) || [];
      categoryModules.push(resourceDeclaration);
      modules.set(category, categoryModules);
    }

    logger.info({ matchCount, totalLength: bicepContent.length }, 'Resource matching complete');

    // Convert arrays to bicep content
    const moduleContents = new Map<ModuleCategory, string>();
    
    for (const [category, resources] of modules.entries()) {
      if (resources.length > 0) {
        const content = this.generateModuleContent(category, resources);
        moduleContents.set(category, content);
        logger.info({ category, resourceCount: resources.length }, 'Generated module');
      }
    }

    return moduleContents;
  }

  private generateModuleContent(category: ModuleCategory, resources: string[]): string {
    let content = `// ${category.toUpperCase()} MODULE
// Auto-generated module for ${category} resources

@description('The location for resources')
param location string = resourceGroup().location

@description('Tags to apply to resources')
param tags object = {}

`;

    // Add resources
    for (const resource of resources) {
      content += '\n' + resource + '\n';
    }

    // Add outputs
    content += '\n// Outputs\n';
    const outputMatches = resources.join('\n').matchAll(/resource\s+(\w+)\s+/g);
    for (const match of outputMatches) {
      const resourceName = match[1];
      content += `output ${resourceName}Id string = ${resourceName}.id\n`;
    }

    return content;
  }

  generateMainBicep(
    modules: Map<ModuleCategory, string>,
    includeRbac: boolean,
    includePolicy: boolean,
    includeLocks: boolean,
    includeDiagnostics: boolean
  ): string {
    logger.info('Generating main.bicep');

    let main = `// MAIN BICEP FILE
// Auto-generated modular Bicep for Azure resources
targetScope = 'resourceGroup'

@description('The location for all resources')
param location string = resourceGroup().location

@description('Environment name (e.g., dev, prod)')
param environment string = 'dev'

@description('Common tags to apply to all resources')
param tags object = {
  Environment: environment
  ManagedBy: 'Bicep'
  GeneratedBy: 'Azure-Bicep-Generator'
}

`;

    // Add module references
    for (const [category, _] of modules.entries()) {
      if (category === ModuleCategory.RBAC || 
          category === ModuleCategory.Policy || 
          category === ModuleCategory.Locks || 
          category === ModuleCategory.Diagnostics) {
        continue; // Handle these separately
      }

      const filename = getModuleFilename(category);
      main += `
// ${category} resources
module ${category}Module '${filename}' = {
  name: '${category}-deployment'
  params: {
    location: location
    tags: tags
  }
}
`;
    }

    // Add RBAC if included
    if (includeRbac && modules.has(ModuleCategory.RBAC)) {
      main += `
// RBAC role assignments
module rbacModule 'modules/rbac.bicep' = {
  name: 'rbac-deployment'
  params: {
    targetScope: resourceGroup().id
  }
}
`;
    }

    // Add Policy if included
    if (includePolicy && modules.has(ModuleCategory.Policy)) {
      main += `
// Policy assignments
module policyModule 'modules/policy.bicep' = {
  name: 'policy-deployment'
  params: {
    resourceGroupName: resourceGroup().name
  }
}
`;
    }

    // Add Locks if included
    if (includeLocks && modules.has(ModuleCategory.Locks)) {
      main += `
// Resource locks
module locksModule 'modules/locks.bicep' = {
  name: 'locks-deployment'
}
`;
    }

    // Add Diagnostics if included
    if (includeDiagnostics && modules.has(ModuleCategory.Diagnostics)) {
      main += `
// Diagnostic settings
module diagnosticsModule 'modules/diagnostics.bicep' = {
  name: 'diagnostics-deployment'
  params: {
    workspaceId: '' // Update with your Log Analytics workspace ID
    storageAccountId: '' // Update with your storage account ID
  }
}
`;
    }

    // Add outputs
    main += `
// Outputs
output resourceGroupName string = resourceGroup().name
output location string = location
`;

    return main;
  }

  generateParametersFile(environment: string = 'dev'): string {
    const params = {
      $schema: 'https://schema.management.azure.com/schemas/2019-04-01/deploymentParameters.json#',
      contentVersion: '1.0.0.0',
      parameters: {
        location: {
          value: 'eastus'
        },
        environment: {
          value: environment
        },
        tags: {
          value: {
            Environment: environment,
            ManagedBy: 'Bicep',
            DeployedBy: 'DevOps'
          }
        }
      }
    };

    return JSON.stringify(params, null, 2);
  }

  generateBicepParam(environment: string = 'dev'): string {
    return `// Parameters file for ${environment} environment
using './main.bicep'

param location = 'eastus'
param environment = '${environment}'
param tags = {
  Environment: '${environment}'
  ManagedBy: 'Bicep'
  DeployedBy: 'DevOps'
}
`;
  }

  generateReadme(resourceGroupName: string, resourceCount: number): string {
    return `# Azure Bicep Deployment

This deployment was auto-generated from Azure Resource Group: **${resourceGroupName}**

## Contents

- \`main.bicep\` - Main orchestration file
- \`modules/\` - Modular Bicep files organized by resource category
- \`parameters/\` - Environment-specific parameter files

## Resources

Total resources: **${resourceCount}**

Organized into modules:
- **networking.bicep** - Virtual networks, subnets, NSGs, etc.
- **compute.bicep** - Virtual machines, scale sets, etc.
- **storage.bicep** - Storage accounts, disks, etc.
- **databases.bicep** - SQL, Cosmos DB, caches, etc.
- **app.bicep** - App Services, Functions, etc.
- **containers.bicep** - AKS, Container Apps, ACR, etc.
- **data_analytics.bicep** - Data Factory, Synapse, Event Hubs, etc.
- **identity.bicep** - Key Vaults, Managed Identities, etc.
- **rbac.bicep** - Role assignments
- **policy.bicep** - Policy assignments
- **locks.bicep** - Resource locks
- **diagnostics.bicep** - Diagnostic settings

## Deployment

### Prerequisites

- Azure CLI or PowerShell with Bicep extension
- Appropriate Azure permissions

### Deploy to Azure

\`\`\`bash
# Login to Azure
az login

# Set subscription
az account set --subscription <subscription-id>

# Create resource group (if needed)
az group create --name <rg-name> --location eastus

# Deploy
az deployment group create \\
  --resource-group <rg-name> \\
  --template-file main.bicep \\
  --parameters parameters/dev.parameters.json
\`\`\`

### Using Bicep CLI

\`\`\`bash
# Build (validate)
bicep build main.bicep

# Deploy
az deployment group create \\
  --resource-group <rg-name> \\
  --template-file main.bicep
\`\`\`

## Customization

1. **Update Parameters**: Edit \`parameters/dev.parameters.json\` with your values
2. **Modify Resources**: Edit individual module files as needed
3. **Add Resources**: Add new resource declarations to appropriate modules
4. **Secrets**: Replace hard-coded secrets with Key Vault references

## Important Notes

⚠️ **Review Before Deployment**
- This code was generated from existing resources
- Some properties may need manual adjustment
- Secrets and connection strings should be moved to Key Vault
- Resource names may need to be unique

⚠️ **Dependencies**
- Review \`dependsOn\` references
- Ensure proper deployment order
- Some resources may require prerequisites

## Validation

\`\`\`bash
# Validate template
az deployment group validate \\
  --resource-group <rg-name> \\
  --template-file main.bicep \\
  --parameters parameters/dev.parameters.json

# What-if analysis
az deployment group what-if \\
  --resource-group <rg-name> \\
  --template-file main.bicep \\
  --parameters parameters/dev.parameters.json
\`\`\`

## Support

For issues with the generated code:
1. Review Azure Bicep documentation
2. Check module-specific comments
3. Validate with \`bicep build\`
4. Use \`az deployment group what-if\` to preview changes

Generated by: **Azure Bicep Generator**
Date: ${new Date().toISOString()}
`;
  }
}
