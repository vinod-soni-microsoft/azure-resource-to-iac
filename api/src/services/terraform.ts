import { exec } from 'child_process';
import { promisify } from 'util';
import { writeFile, unlink, mkdir, readFile } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import logger from '../lib/logger.js';

const execAsync = promisify(exec);

export class TerraformService {
  private tempDir: string;

  constructor() {
    this.tempDir = join(tmpdir(), 'terraform-generator');
  }

  async ensureTempDir(): Promise<void> {
    try {
      await mkdir(this.tempDir, { recursive: true });
    } catch (error) {
      logger.error({ error }, 'Failed to create temp directory');
    }
  }

  /**
   * Convert ARM template to Terraform using aztfexport or manual conversion
   * Since aztfexport requires Azure resources to exist, we'll convert ARM JSON to Terraform HCL
   */
  async convertARMToTerraform(armTemplate: any): Promise<string> {
    await this.ensureTempDir();

    const tempJsonPath = join(this.tempDir, `template-${Date.now()}.json`);
    const tempTfPath = tempJsonPath.replace('.json', '.tf');

    try {
      // Write ARM template to file
      await writeFile(tempJsonPath, JSON.stringify(armTemplate, null, 2));

      logger.info({ tempJsonPath }, 'Converting ARM template to Terraform');

      // Convert ARM JSON to Terraform HCL
      const terraformContent = this.armToTerraformConverter(armTemplate);

      // Write Terraform content
      await writeFile(tempTfPath, terraformContent);

      return terraformContent;
    } catch (error: any) {
      logger.error({ error, message: error.message }, 'Terraform conversion failed');
      throw new Error(`Terraform conversion failed: ${error.message}`);
    } finally {
      // Cleanup
      try {
        await unlink(tempJsonPath);
        await unlink(tempTfPath).catch(() => {});
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  /**
   * Convert ARM template JSON to Terraform HCL
   * This is a simplified converter that handles common Azure resource types
   */
  private armToTerraformConverter(armTemplate: any): string {
    const resources = armTemplate.resources || [];
    const parameters = armTemplate.parameters || {};
    const variables = armTemplate.variables || {};

    let terraformCode = '';

    // Add Terraform configuration block
    terraformCode += `terraform {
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

`;

    // Convert parameters to Terraform variables
    if (Object.keys(parameters).length > 0) {
      terraformCode += '# Variables\n';
      for (const [paramName, paramDef] of Object.entries(parameters)) {
        const param = paramDef as any;
        const tfType = this.armTypeToTerraformType(param.type);
        
        terraformCode += `variable "${this.sanitizeName(paramName)}" {\n`;
        terraformCode += `  type        = ${tfType}\n`;
        
        if (param.defaultValue !== undefined) {
          terraformCode += `  default     = ${JSON.stringify(param.defaultValue)}\n`;
        }
        
        if (param.metadata?.description) {
          terraformCode += `  description = "${param.metadata.description}"\n`;
        }
        
        terraformCode += '}\n\n';
      }
    }

    // Convert ARM variables to Terraform locals
    if (Object.keys(variables).length > 0) {
      terraformCode += 'locals {\n';
      for (const [varName, varValue] of Object.entries(variables)) {
        const sanitizedName = this.sanitizeName(varName);
        const tfValue = this.convertARMExpressionToTerraform(varValue);
        terraformCode += `  ${sanitizedName} = ${tfValue}\n`;
      }
      terraformCode += '}\n\n';
    }

    // Convert resources
    terraformCode += '# Resources\n';
    for (const resource of resources) {
      const tfResource = this.convertResourceToTerraform(resource);
      if (tfResource) {
        terraformCode += tfResource + '\n\n';
      }
    }

    // Add outputs
    terraformCode += '# Outputs\n';
    for (const resource of resources) {
      const resourceName = this.sanitizeName(resource.name);
      const tfResourceType = this.armTypeToTerraformResource(resource.type);
      
      if (tfResourceType) {
        const [provider, type] = tfResourceType.split('_');
        terraformCode += `output "${resourceName}_id" {\n`;
        terraformCode += `  value       = ${tfResourceType}.${resourceName}.id\n`;
        terraformCode += `  description = "ID of ${resource.name}"\n`;
        terraformCode += '}\n\n';
      }
    }

    return terraformCode;
  }

  /**
   * Convert a single ARM resource to Terraform resource block
   */
  private convertResourceToTerraform(resource: any): string | null {
    const tfResourceType = this.armTypeToTerraformResource(resource.type);
    
    if (!tfResourceType) {
      logger.warn({ type: resource.type }, 'Unsupported resource type for Terraform conversion');
      return `# Unsupported resource type: ${resource.type}\n# Resource name: ${resource.name}`;
    }

    const resourceName = this.sanitizeName(resource.name);
    let terraformBlock = `resource "${tfResourceType}" "${resourceName}" {\n`;
    
    // Add name
    if (resource.name) {
      terraformBlock += `  name                = ${this.convertARMExpressionToTerraform(resource.name)}\n`;
    }
    
    // Add location
    if (resource.location) {
      terraformBlock += `  location            = ${this.convertARMExpressionToTerraform(resource.location)}\n`;
    }
    
    // Add resource group name (if needed)
    if (this.requiresResourceGroupName(tfResourceType)) {
      terraformBlock += `  resource_group_name = azurerm_resource_group.main.name\n`;
    }
    
    // Add tags
    if (resource.tags) {
      terraformBlock += `  tags = ${JSON.stringify(resource.tags, null, 2).split('\n').join('\n  ')}\n`;
    }
    
    // Add properties based on resource type
    if (resource.properties) {
      const tfProperties = this.convertPropertiesToTerraform(resource.type, resource.properties);
      terraformBlock += tfProperties;
    }
    
    // Add SKU if present
    if (resource.sku) {
      terraformBlock += this.convertSkuToTerraform(resource.sku);
    }
    
    terraformBlock += '}';
    
    return terraformBlock;
  }

  /**
   * Convert ARM resource type to Terraform resource type
   */
  private armTypeToTerraformResource(armType: string): string | null {
    const typeMap: Record<string, string> = {
      'Microsoft.Storage/storageAccounts': 'azurerm_storage_account',
      'Microsoft.Network/virtualNetworks': 'azurerm_virtual_network',
      'Microsoft.Network/networkSecurityGroups': 'azurerm_network_security_group',
      'Microsoft.Network/publicIPAddresses': 'azurerm_public_ip',
      'Microsoft.Network/networkInterfaces': 'azurerm_network_interface',
      'Microsoft.Network/loadBalancers': 'azurerm_lb',
      'Microsoft.Network/applicationGateways': 'azurerm_application_gateway',
      'Microsoft.Compute/virtualMachines': 'azurerm_virtual_machine',
      'Microsoft.Compute/virtualMachineScaleSets': 'azurerm_virtual_machine_scale_set',
      'Microsoft.Compute/disks': 'azurerm_managed_disk',
      'Microsoft.Web/sites': 'azurerm_app_service',
      'Microsoft.Web/serverFarms': 'azurerm_app_service_plan',
      'Microsoft.Sql/servers': 'azurerm_mssql_server',
      'Microsoft.Sql/servers/databases': 'azurerm_mssql_database',
      'Microsoft.DBforPostgreSQL/servers': 'azurerm_postgresql_server',
      'Microsoft.DBforMySQL/servers': 'azurerm_mysql_server',
      'Microsoft.DocumentDB/databaseAccounts': 'azurerm_cosmosdb_account',
      'Microsoft.KeyVault/vaults': 'azurerm_key_vault',
      'Microsoft.ContainerRegistry/registries': 'azurerm_container_registry',
      'Microsoft.ContainerService/managedClusters': 'azurerm_kubernetes_cluster',
      'Microsoft.ContainerInstance/containerGroups': 'azurerm_container_group',
      'Microsoft.ServiceBus/namespaces': 'azurerm_servicebus_namespace',
      'Microsoft.EventHub/namespaces': 'azurerm_eventhub_namespace',
      'Microsoft.Cache/Redis': 'azurerm_redis_cache',
      'Microsoft.Cdn/profiles': 'azurerm_cdn_profile',
      'Microsoft.Resources/resourceGroups': 'azurerm_resource_group',
      'Microsoft.CognitiveServices/accounts': 'azurerm_cognitive_account',
      'Microsoft.Communication/CommunicationServices': 'azurerm_communication_service'
    };

    return typeMap[armType] || null;
  }

  /**
   * Convert ARM parameter type to Terraform type
   */
  private armTypeToTerraformType(armType: string): string {
    const typeMap: Record<string, string> = {
      'string': 'string',
      'int': 'number',
      'bool': 'bool',
      'object': 'object({})',
      'array': 'list(string)',
      'secureString': 'string',
      'secureObject': 'object({})'
    };

    return typeMap[armType] || 'string';
  }

  /**
   * Check if resource type requires resource_group_name
   */
  private requiresResourceGroupName(tfResourceType: string): boolean {
    const resourcesWithRg = [
      'azurerm_storage_account',
      'azurerm_virtual_network',
      'azurerm_network_security_group',
      'azurerm_public_ip',
      'azurerm_network_interface',
      'azurerm_virtual_machine',
      'azurerm_app_service',
      'azurerm_app_service_plan',
      'azurerm_mssql_server',
      'azurerm_key_vault',
      'azurerm_container_registry',
      'azurerm_kubernetes_cluster'
    ];

    return resourcesWithRg.includes(tfResourceType);
  }

  /**
   * Convert ARM properties to Terraform attributes
   */
  private convertPropertiesToTerraform(resourceType: string, properties: any): string {
    let result = '';
    
    // Convert common security properties that apply to multiple resource types
    if (properties.publicNetworkAccess) {
      const enabled = properties.publicNetworkAccess === 'Enabled' || properties.publicNetworkAccess === true;
      result += `  public_network_access_enabled = ${enabled}\n`;
    }
    
    if (properties.minimumTlsVersion) {
      result += `  minimum_tls_version = "${properties.minimumTlsVersion}"\n`;
    }
    
    // For storage accounts
    if (resourceType === 'Microsoft.Storage/storageAccounts') {
      if (properties.accountType || properties.sku?.name) {
        const accountTier = properties.accountType?.includes('Standard') ? 'Standard' : 'Premium';
        const replicationType = properties.accountType?.split('_')[1] || 'LRS';
        result += `  account_tier             = "${accountTier}"\n`;
        result += `  account_replication_type = "${replicationType}"\n`;
      }
      
      // Security properties for storage
      if (properties.supportsHttpsTrafficOnly !== undefined) {
        result += `  enable_https_traffic_only = ${properties.supportsHttpsTrafficOnly}\n`;
      }
      
      if (properties.allowBlobPublicAccess !== undefined) {
        result += `  allow_blob_public_access = ${properties.allowBlobPublicAccess}\n`;
      }
      
      if (properties.networkAcls) {
        if (properties.networkAcls.defaultAction) {
          result += `  network_rules {\n`;
          result += `    default_action = "${properties.networkAcls.defaultAction}"\n`;
          result += `  }\n`;
        }
      }
    }
    
    // For App Services / Web Apps
    if (resourceType === 'Microsoft.Web/sites') {
      if (properties.httpsOnly !== undefined) {
        result += `  https_only = ${properties.httpsOnly}\n`;
      }
      
      if (properties.clientCertEnabled !== undefined) {
        result += `  client_cert_enabled = ${properties.clientCertEnabled}\n`;
      }
    }
    
    // For SQL/Database servers
    if (resourceType.includes('Microsoft.Sql/servers') || 
        resourceType.includes('Microsoft.DBforPostgreSQL/servers') ||
        resourceType.includes('Microsoft.DBforMySQL/servers')) {
      
      if (properties.administratorLogin) {
        result += `  administrator_login = "${properties.administratorLogin}"\n`;
      }
      
      if (properties.sslEnforcement) {
        result += `  ssl_enforcement_enabled = ${properties.sslEnforcement === 'Enabled'}\n`;
      }
    }
    
    // For Key Vaults
    if (resourceType === 'Microsoft.KeyVault/vaults') {
      if (properties.enableSoftDelete !== undefined) {
        result += `  soft_delete_enabled = ${properties.enableSoftDelete}\n`;
      }
      
      if (properties.enablePurgeProtection !== undefined) {
        result += `  purge_protection_enabled = ${properties.enablePurgeProtection}\n`;
      }
      
      if (properties.networkAcls?.defaultAction) {
        result += `  network_acls {\n`;
        result += `    default_action = "${properties.networkAcls.defaultAction}"\n`;
        result += `    bypass         = "AzureServices"\n`;
        result += `  }\n`;
      }
    }
    
    // For VMs
    if (resourceType === 'Microsoft.Compute/virtualMachines') {
      if (properties.hardwareProfile?.vmSize) {
        result += `  vm_size = "${properties.hardwareProfile.vmSize}"\n`;
      }
    }
    
    return result;
  }

  /**
   * Convert SKU to Terraform format
   */
  private convertSkuToTerraform(sku: any): string {
    if (sku.name) {
      return `  sku_name = "${sku.name}"\n`;
    }
    return '';
  }

  /**
   * Convert ARM expressions to Terraform syntax
   */
  private convertARMExpressionToTerraform(value: any): string {
    if (typeof value === 'string') {
      // Check if it's an ARM expression
      if (value.startsWith('[') && value.endsWith(']')) {
        // Remove square brackets
        const expression = value.substring(1, value.length - 1);
        
        // Convert parameters() to var.
        let tfExpression = expression.replace(/parameters\('([^']+)'\)/g, 'var.$1');
        
        // Convert variables() to local.
        tfExpression = tfExpression.replace(/variables\('([^']+)'\)/g, 'local.$1');
        
        // Convert resourceGroup().location to azurerm_resource_group.main.location
        tfExpression = tfExpression.replace(/resourceGroup\(\)\.location/g, 'azurerm_resource_group.main.location');
        
        // Convert concat to Terraform string interpolation
        tfExpression = tfExpression.replace(/concat\((.*?)\)/g, (match, contents) => {
          const parts = contents.split(',').map((p: string) => p.trim());
          return '"${' + parts.join('}${') + '}"';
        });
        
        return tfExpression;
      }
      
      return `"${value}"`;
    }
    
    return JSON.stringify(value);
  }

  /**
   * Sanitize names for Terraform (replace invalid characters)
   */
  private sanitizeName(name: string): string {
    if (typeof name !== 'string') {
      return 'resource';
    }
    
    // Remove ARM expression brackets if present
    let sanitized = name.replace(/^\[|\]$/g, '');
    
    // Replace invalid characters with underscores
    sanitized = sanitized.replace(/[^a-zA-Z0-9_]/g, '_');
    
    // Ensure it starts with a letter
    if (!/^[a-zA-Z]/.test(sanitized)) {
      sanitized = 'r_' + sanitized;
    }
    
    return sanitized.toLowerCase();
  }

  /**
   * Generate Terraform import blocks and commands for existing resources
   * This allows users to import existing Azure resources into Terraform state
   */
  generateTerraformImports(resources: any[]): {
    importBlocks: string;
    importCommands: string;
    importScript: string;
  } {
    const importBlocks: string[] = [];
    const importCommands: string[] = [];

    importBlocks.push('# Import blocks for Terraform 1.5+ (recommended)');
    importBlocks.push('# Run: terraform plan -generate-config-out=imported.tf');
    importBlocks.push('# Then: terraform apply\n');

    importCommands.push('#!/bin/bash');
    importCommands.push('# Import commands for Terraform < 1.5');
    importCommands.push('# Make sure to run terraform init first\n');

    for (const resource of resources) {
      const tfResourceType = this.armTypeToTerraformResource(resource.type);
      
      if (!tfResourceType) {
        continue;
      }

      const resourceName = this.sanitizeName(resource.name);
      const resourceId = resource.id;

      // Generate import block (Terraform 1.5+)
      importBlocks.push(`import {`);
      importBlocks.push(`  to = ${tfResourceType}.${resourceName}`);
      importBlocks.push(`  id = "${resourceId}"`);
      importBlocks.push(`}\n`);

      // Generate import command
      importCommands.push(`terraform import ${tfResourceType}.${resourceName} "${resourceId}"`);
    }

    // Generate PowerShell script for Windows
    const psCommands: string[] = [];
    psCommands.push('# Import commands for Terraform < 1.5 (PowerShell)');
    psCommands.push('# Make sure to run terraform init first\n');
    
    for (const resource of resources) {
      const tfResourceType = this.armTypeToTerraformResource(resource.type);
      if (!tfResourceType) continue;
      
      const resourceName = this.sanitizeName(resource.name);
      const resourceId = resource.id;
      psCommands.push(`terraform import ${tfResourceType}.${resourceName} "${resourceId}"`);
    }

    return {
      importBlocks: importBlocks.join('\n'),
      importCommands: importCommands.join('\n'),
      importScript: psCommands.join('\n')
    };
  }

  /**
   * Format Terraform code (requires terraform binary)
   */
  async formatTerraform(terraformContent: string): Promise<string> {
    await this.ensureTempDir();

    const tempTfPath = join(this.tempDir, `format-${Date.now()}.tf`);

    try {
      await writeFile(tempTfPath, terraformContent);

      // Try to format with terraform fmt
      try {
        await execAsync(`terraform fmt "${tempTfPath}"`, {
          maxBuffer: 10 * 1024 * 1024
        });

        const formattedContent = await readFile(tempTfPath, 'utf-8');
        return formattedContent;
      } catch (fmtError) {
        // If terraform fmt fails, return original content
        logger.warn({ fmtError }, 'Terraform fmt not available, skipping formatting');
        return terraformContent;
      }
    } catch (error: any) {
      logger.error({ error }, 'Terraform formatting failed');
      return terraformContent;
    } finally {
      try {
        await unlink(tempTfPath);
      } catch {
        // Ignore cleanup errors
      }
    }
  }
}
