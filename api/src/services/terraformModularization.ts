import { categorizeResource, getModuleFilename } from '../lib/moduleMapping.js';
import { ModuleCategory } from '../types/index.js';
import logger from '../lib/logger.js';

export class TerraformModularizationService {
  splitIntoModules(terraformContent: string): Map<ModuleCategory, string> {
    logger.info('Splitting Terraform into modules');

    const modules = new Map<ModuleCategory, string[]>();
    
    // Initialize all module categories
    Object.values(ModuleCategory).forEach(category => {
      modules.set(category as ModuleCategory, []);
    });

    // Parse the terraform content to extract resources
    // More flexible regex that handles resources with or without trailing newlines
    const resourceMatches = terraformContent.matchAll(
      /resource\s+"([^"]+)"\s+"([^"]+)"\s*\{[\s\S]*?\n?\}/gm
    );

    let matchCount = 0;
    for (const match of resourceMatches) {
      matchCount++;
      const resourceDeclaration = match[0];
      const resourceType = match[1]; // e.g., azurerm_storage_account
      
      logger.info({ resourceType, resourceName: match[2] }, 'Found resource for modularization');
      
      // Convert Terraform resource type to ARM-like type for categorization
      const armType = this.terraformToArmType(resourceType);
      const category = categorizeResource(armType);
      
      const categoryModules = modules.get(category) || [];
      categoryModules.push(resourceDeclaration);
      modules.set(category, categoryModules);
    }

    logger.info({ matchCount, totalLength: terraformContent.length }, 'Resource matching complete');

    // Convert arrays to terraform content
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

  private terraformToArmType(tfType: string): string {
    const typeMap: Record<string, string> = {
      'azurerm_storage_account': 'Microsoft.Storage/storageAccounts',
      'azurerm_virtual_network': 'Microsoft.Network/virtualNetworks',
      'azurerm_network_security_group': 'Microsoft.Network/networkSecurityGroups',
      'azurerm_public_ip': 'Microsoft.Network/publicIPAddresses',
      'azurerm_network_interface': 'Microsoft.Network/networkInterfaces',
      'azurerm_virtual_machine': 'Microsoft.Compute/virtualMachines',
      'azurerm_app_service': 'Microsoft.Web/sites',
      'azurerm_app_service_plan': 'Microsoft.Web/serverFarms',
      'azurerm_mssql_server': 'Microsoft.Sql/servers',
      'azurerm_mssql_database': 'Microsoft.Sql/servers/databases',
      'azurerm_postgresql_server': 'Microsoft.DBforPostgreSQL/servers',
      'azurerm_mysql_server': 'Microsoft.DBforMySQL/servers',
      'azurerm_cosmosdb_account': 'Microsoft.DocumentDB/databaseAccounts',
      'azurerm_key_vault': 'Microsoft.KeyVault/vaults',
      'azurerm_container_registry': 'Microsoft.ContainerRegistry/registries',
      'azurerm_kubernetes_cluster': 'Microsoft.ContainerService/managedClusters',
      'azurerm_servicebus_namespace': 'Microsoft.ServiceBus/namespaces',
      'azurerm_eventhub_namespace': 'Microsoft.EventHub/namespaces',
      'azurerm_redis_cache': 'Microsoft.Cache/Redis',
      'azurerm_cognitive_account': 'Microsoft.CognitiveServices/accounts',
      'azurerm_communication_service': 'Microsoft.Communication/CommunicationServices'
    };

    return typeMap[tfType] || 'Microsoft.Resources/unknown';
  }

  private generateModuleContent(category: ModuleCategory, resources: string[]): string {
    let content = `# ${category.toUpperCase()} MODULE
# Auto-generated module for ${category} resources

variable "location" {
  type        = string
  description = "The location for resources"
}

variable "tags" {
  type        = map(string)
  description = "Tags to apply to resources"
  default     = {}
}

`;

    // Add resources
    for (const resource of resources) {
      content += '\n' + resource + '\n';
    }

    // Add outputs
    content += '\n# Outputs\n';
    const outputMatches = resources.join('\n').matchAll(/resource\s+"[^"]+"\s+"([^"]+)"/g);
    const uniqueNames = new Set<string>();
    
    for (const match of outputMatches) {
      const resourceName = match[1];
      if (!uniqueNames.has(resourceName)) {
        uniqueNames.add(resourceName);
        const tfType = resources.find(r => r.includes(`"${resourceName}"`))?.match(/resource\s+"([^"]+)"/)?.[1];
        if (tfType) {
          content += `output "${resourceName}_id" {\n`;
          content += `  value       = ${tfType}.${resourceName}.id\n`;
          content += `  description = "ID of ${resourceName}"\n`;
          content += '}\n\n';
        }
      }
    }

    return content;
  }

  generateMainTerraform(
    modules: Map<ModuleCategory, string>,
    includeRbac: boolean,
    includePolicy: boolean,
    includeLocks: boolean,
    includeDiagnostics: boolean
  ): string {
    logger.info('Generating main.tf');

    let main = `# MAIN TERRAFORM FILE
# Auto-generated modular Terraform for Azure resources

terraform {
  required_version = ">= 1.0"
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.0"
    }
  }
}

provider "azurerm" {
  features {}
}

variable "location" {
  type        = string
  description = "The location for all resources"
  default     = "eastus"
}

variable "environment" {
  type        = string
  description = "Environment name (e.g., dev, prod)"
  default     = "dev"
}

variable "tags" {
  type        = map(string)
  description = "Common tags to apply to all resources"
  default = {
    Environment = "dev"
    ManagedBy   = "Terraform"
    GeneratedBy = "Azure-Bicep-Generator"
  }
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

      const moduleName = category.toLowerCase().replace(/_/g, '-');
      main += `
# ${category} resources
module "${moduleName}" {
  source = "./modules/${moduleName}"
  
  location = var.location
  tags     = var.tags
}
`;
    }

    // Add RBAC if included
    if (includeRbac && modules.has(ModuleCategory.RBAC)) {
      main += `
# RBAC role assignments
module "rbac" {
  source = "./modules/rbac"
}
`;
    }

    // Add Policy if included
    if (includePolicy && modules.has(ModuleCategory.Policy)) {
      main += `
# Policy assignments
module "policy" {
  source = "./modules/policy"
}
`;
    }

    // Add Locks if included
    if (includeLocks && modules.has(ModuleCategory.Locks)) {
      main += `
# Resource locks
module "locks" {
  source = "./modules/locks"
}
`;
    }

    // Add Diagnostics if included
    if (includeDiagnostics && modules.has(ModuleCategory.Diagnostics)) {
      main += `
# Diagnostic settings
module "diagnostics" {
  source = "./modules/diagnostics"
  
  # Update with your Log Analytics workspace ID and storage account ID
  workspace_id        = ""
  storage_account_id  = ""
}
`;
    }

    // Add outputs
    main += `
# Outputs
output "location" {
  value       = var.location
  description = "The deployed location"
}

output "environment" {
  value       = var.environment
  description = "The environment name"
}
`;

    return main;
  }

  generateTfvarsFile(environment: string = 'dev'): string {
    return `# Terraform Variables File for ${environment} environment
# Auto-generated by Azure Bicep Generator

location    = "eastus"
environment = "${environment}"

tags = {
  Environment = "${environment}"
  ManagedBy   = "Terraform"
  GeneratedBy = "Azure-Bicep-Generator"
}
`;
  }

  generateReadme(resourceGroupName: string, resourceCount: number): string {
    return `# Terraform Infrastructure as Code

Auto-generated Terraform configuration for Azure Resource Group: **${resourceGroupName}**

## Overview

This Terraform configuration was generated from ${resourceCount} Azure resources and follows a modular structure for maintainability and reusability.

## Prerequisites

- [Terraform](https://www.terraform.io/downloads) >= 1.0
- Azure CLI with active authentication
- Appropriate Azure permissions

## Project Structure

\`\`\`
.
├── main.tf                    # Main Terraform configuration
├── variables.tf               # Variable definitions
├── imports.tf                 # Import blocks for existing resources
├── environments/
│   ├── dev.tfvars            # Development environment variables
│   └── prod.tfvars           # Production environment variables
├── scripts/
│   ├── import.sh             # Import script for Linux/Mac
│   └── import.ps1            # Import script for Windows
├── modules/                   # Modular resource definitions
│   ├── networking.tf         # Network resources
│   ├── compute.tf            # Compute resources
│   ├── storage.tf            # Storage resources
│   ├── database.tf           # Database resources
│   └── ...                    # Other modules
└── README.md                  # This file
\`\`\`

## Quick Start

### Option A: Import Existing Resources (Recommended)

If you generated this from **existing Azure resources** and want to manage them with Terraform:

#### Terraform 1.5+ (Recommended Method)

\`\`\`bash
# 1. Initialize Terraform
terraform init

# 2. Import existing resources using import blocks
terraform plan -generate-config-out=imported.tf

# 3. Review the generated configuration
# 4. Apply to complete the import
terraform apply
\`\`\`

#### Terraform < 1.5 (Legacy Method)

\`\`\`bash
# 1. Initialize Terraform
terraform init

# 2. Run the import script
# Linux/Mac:
chmod +x scripts/import.sh
./scripts/import.sh

# Windows (PowerShell):
.\\scripts\\import.ps1

# 3. Verify state
terraform plan
\`\`\`

### Option B: Deploy New Resources

If you want to deploy **new resources** (not import existing ones):

\`\`\`bash
# 1. Initialize Terraform
terraform init

# 2. Remove imports.tf (not needed for new deployments)
rm imports.tf

# 3. Plan the deployment
terraform plan -var-file="environments/dev.tfvars"

# 4. Apply the configuration
terraform apply -var-file="environments/dev.tfvars"
\`\`\`

## Understanding Import Files

### imports.tf
Contains Terraform 1.5+ import blocks. When you run \`terraform plan\`, Terraform will:
1. Import the existing Azure resources into state
2. Generate matching configuration in \`imported.tf\`
3. Allow you to manage these resources going forward

### scripts/import.sh & scripts/import.ps1
Shell scripts with \`terraform import\` commands for each resource. Use these if:
- You're using Terraform < 1.5
- You prefer explicit import commands
- You want to import resources selectively

## Configuration

### Variables

Edit \`environments/dev.tfvars\` or \`environments/prod.tfvars\` to customize:
- \`location\`: Azure region for resources
- \`environment\`: Environment name (dev, staging, prod)
- \`resource_group_name\`: Resource group name
- \`tags\`: Resource tags

### Authentication

Ensure you're authenticated with Azure:

\`\`\`bash
az login
az account set --subscription <subscription-id>
\`\`\`

Or use service principal:

\`\`\`bash
export ARM_CLIENT_ID="<client-id>"
export ARM_CLIENT_SECRET="<client-secret>"
export ARM_SUBSCRIPTION_ID="<subscription-id>"
export ARM_TENANT_ID="<tenant-id>"
\`\`\`

## Module Structure

Each module represents a category of Azure resources:

- **Networking**: Virtual networks, subnets, NSGs, public IPs
- **Compute**: Virtual machines, VM scale sets
- **Storage**: Storage accounts, disks
- **Database**: SQL servers, PostgreSQL, MySQL, Cosmos DB
- **Security**: Key Vaults, security configurations
- **Monitoring**: Log Analytics, Application Insights
- **Identity**: Managed identities, RBAC assignments
- **Messaging**: Service Bus, Event Hub
- **Analytics**: Data services
- **AI/ML**: Cognitive Services, Machine Learning
- **Integration**: Logic Apps, API Management
- **General**: Other resources

## Workflow: Managing Existing Resources

### 1. Import Resources into State

\`\`\`bash
# Using Terraform 1.5+
terraform plan -generate-config-out=imported.tf
terraform apply

# Or using import scripts
./scripts/import.sh  # Linux/Mac
.\\scripts\\import.ps1  # Windows
\`\`\`

### 2. Verify State

\`\`\`bash
terraform state list
terraform state show <resource-address>
\`\`\`

### 3. Make Changes

Edit the \`.tf\` files to modify resource configurations

### 4. Plan & Apply

\`\`\`bash
terraform plan
terraform apply
\`\`\`

## Best Practices

1. **Import First**: If managing existing resources, always import before making changes
2. **Review Generated Code**: Always review the generated Terraform before applying
3. **Use Remote State**: Configure remote backend for team collaboration
4. **Apply Gradually**: Test in dev environment before production
5. **Version Control**: Commit this configuration to Git
6. **Update Variables**: Customize variables for your specific needs
7. **Check Dependencies**: Verify resource dependencies are correctly configured
8. **Backup State**: Keep backups of your Terraform state file

## Remote State (Recommended)

Configure Azure Storage backend for state management:

\`\`\`hcl
terraform {
  backend "azurerm" {
    resource_group_name  = "terraform-state-rg"
    storage_account_name = "tfstate<unique>"
    container_name       = "tfstate"
    key                  = "${resourceGroupName}.tfstate"
  }
}
\`\`\`

## Cleanup

To destroy the infrastructure:

\`\`\`bash
terraform destroy -var-file="dev.tfvars"
\`\`\`

## Notes

- This configuration was auto-generated and may require adjustments
- Some resources may have dependencies that need manual ordering
- Review security settings, especially network rules and access policies
- Update placeholder values (workspace IDs, connection strings, etc.)

## Support

For issues with the generator, visit: [Azure Bicep Generator Repository](https://github.com/your-repo)

---

**Generated**: ${new Date().toISOString()}
**Resource Group**: ${resourceGroupName}
**Resources**: ${resourceCount}
`;
  }

  generateProviderFile(): string {
    return `# Provider Configuration
# Defines Azure provider settings

terraform {
  required_version = ">= 1.0"
  
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.0"
    }
  }
}

provider "azurerm" {
  features {
    key_vault {
      purge_soft_delete_on_destroy = true
    }
    
    resource_group {
      prevent_deletion_if_contains_resources = false
    }
  }
}
`;
  }

  generateVariablesFile(): string {
    return `# Variable Definitions
# Define all variables used in the Terraform configuration

variable "location" {
  type        = string
  description = "The Azure region where resources will be deployed"
  default     = "eastus"
}

variable "environment" {
  type        = string
  description = "Environment name (e.g., dev, staging, prod)"
  default     = "dev"
  
  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "Environment must be dev, staging, or prod."
  }
}

variable "tags" {
  type        = map(string)
  description = "Common tags to apply to all resources"
  default = {
    Environment = "dev"
    ManagedBy   = "Terraform"
    GeneratedBy = "Azure-Bicep-Generator"
  }
}

variable "resource_group_name" {
  type        = string
  description = "Name of the resource group"
}
`;
  }

  generateOutputsFile(): string {
    return `# Outputs
# Define outputs to display after Terraform apply

output "location" {
  value       = var.location
  description = "The deployed location"
}

output "environment" {
  value       = var.environment
  description = "The environment name"
}

output "resource_group_name" {
  value       = var.resource_group_name
  description = "The resource group name"
}
`;
  }

  generateMainTf(modules: Map<ModuleCategory, string>): string {
    return this.generateMainTerraform(modules, false, false, false, false);
  }

  generateVariablesTf(): string {
    return this.generateVariablesFile();
  }

  generateOutputsTf(modules: Map<ModuleCategory, string>): string {
    return this.generateOutputsFile();
  }
}

