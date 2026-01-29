import { ModuleCategory, ModuleMappingConfig } from '../types/index.js';

export const MODULE_MAPPING: ModuleMappingConfig = {
  // Networking
  'Microsoft.Network/': ModuleCategory.Networking,
  'Microsoft.Cdn/': ModuleCategory.Networking,
  
  // Compute
  'Microsoft.Compute/': ModuleCategory.Compute,
  'Microsoft.ClassicCompute/': ModuleCategory.Compute,
  
  // Storage
  'Microsoft.Storage/': ModuleCategory.Storage,
  'Microsoft.ClassicStorage/': ModuleCategory.Storage,
  
  // Databases
  'Microsoft.DBforMySQL/': ModuleCategory.Databases,
  'Microsoft.DBforPostgreSQL/': ModuleCategory.Databases,
  'Microsoft.DBforMariaDB/': ModuleCategory.Databases,
  'Microsoft.Sql/': ModuleCategory.Databases,
  'Microsoft.DocumentDB/': ModuleCategory.Databases,
  'Microsoft.Kusto/': ModuleCategory.Databases,
  'Microsoft.Cache/': ModuleCategory.Databases,
  
  // App Services
  'Microsoft.Web/': ModuleCategory.App,
  
  // Containers
  'Microsoft.ContainerService/': ModuleCategory.Containers,
  'Microsoft.ContainerRegistry/': ModuleCategory.Containers,
  'Microsoft.ContainerInstance/': ModuleCategory.Containers,
  'Microsoft.App/': ModuleCategory.Containers,
  
  // Data & Analytics
  'Microsoft.DataFactory/': ModuleCategory.DataAnalytics,
  'Microsoft.Synapse/': ModuleCategory.DataAnalytics,
  'Microsoft.StreamAnalytics/': ModuleCategory.DataAnalytics,
  'Microsoft.EventHub/': ModuleCategory.DataAnalytics,
  'Microsoft.ServiceBus/': ModuleCategory.DataAnalytics,
  'Microsoft.AnalysisServices/': ModuleCategory.DataAnalytics,
  'Microsoft.EventGrid/': ModuleCategory.DataAnalytics,
  
  // Identity & Security
  'Microsoft.KeyVault/': ModuleCategory.Identity,
  'Microsoft.ManagedIdentity/': ModuleCategory.Identity
};

export function categorizeResource(resourceType: string): ModuleCategory {
  for (const [prefix, category] of Object.entries(MODULE_MAPPING)) {
    if (resourceType.startsWith(prefix)) {
      return category;
    }
  }
  return ModuleCategory.Misc;
}

export function getModuleFilename(category: ModuleCategory): string {
  return `modules/${category}.bicep`;
}
