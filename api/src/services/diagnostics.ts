import { MonitorClient } from '@azure/arm-monitor';
import { getAzureCredential } from '../lib/credentials.js';
import { DiagnosticSettingsInfo } from '../types/index.js';
import logger from '../lib/logger.js';

export class DiagnosticsService {
  private client: MonitorClient;

  constructor(userToken: string, subscriptionId: string) {
    const credential = getAzureCredential(userToken);
    this.client = new MonitorClient(credential, subscriptionId);
  }

  async getDiagnosticSettingsForResource(resourceId: string): Promise<DiagnosticSettingsInfo[]> {
    try {
      logger.info({ resourceId }, 'Fetching diagnostic settings');

      const settings: DiagnosticSettingsInfo[] = [];
      
      const result = await this.client.diagnosticSettings.list(resourceId);
      
      if (result.value) {
        for (const setting of result.value) {
          if (setting.id && setting.name) {
            settings.push({
              id: setting.id,
              name: setting.name,
              resourceId,
              workspaceId: setting.workspaceId,
              storageAccountId: setting.storageAccountId,
              eventHubAuthorizationRuleId: setting.eventHubAuthorizationRuleId,
              logs: setting.logs?.map(log => ({
                category: log.category,
                enabled: log.enabled || false
              })),
              metrics: setting.metrics?.map(metric => ({
                category: metric.category,
                enabled: metric.enabled || false
              }))
            });
          }
        }
      }

      return settings;
    } catch (error) {
      logger.warn({ error, resourceId }, 'Failed to fetch diagnostic settings');
      return [];
    }
  }

  async getDiagnosticSettingsForResources(resourceIds: string[]): Promise<DiagnosticSettingsInfo[]> {
    const allSettings: DiagnosticSettingsInfo[] = [];

    for (const resourceId of resourceIds) {
      const settings = await this.getDiagnosticSettingsForResource(resourceId);
      allSettings.push(...settings);
    }

    return allSettings;
  }

  generateDiagnosticsModule(settings: DiagnosticSettingsInfo[]): string {
    if (settings.length === 0) {
      return `// No diagnostic settings found\n`;
    }

    let bicep = `// Diagnostic Settings
// This module contains diagnostic settings discovered from the source environment

@description('Log Analytics Workspace ID for diagnostics')
param workspaceId string = ''

@description('Storage Account ID for diagnostics')
param storageAccountId string = ''

`;

    let index = 0;
    for (const setting of settings) {
      const sanitizedName = setting.name.replace(/[^a-zA-Z0-9]/g, '_');
      const resourceName = setting.resourceId.split('/').pop() || 'unknown';
      
      bicep += `
// Diagnostic setting for ${resourceName}
resource diagnosticSetting_${index} 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: '${sanitizedName}'
  scope: resourceId('${setting.resourceId}')
  properties: {
    ${setting.workspaceId ? `workspaceId: workspaceId` : ''}
    ${setting.storageAccountId ? `storageAccountId: storageAccountId` : ''}
    ${setting.logs && setting.logs.length > 0 ? `
    logs: [
      ${setting.logs.map(log => `
      {
        category: '${log.category}'
        enabled: ${log.enabled}
      }`).join('\n      ')}
    ]` : ''}
    ${setting.metrics && setting.metrics.length > 0 ? `
    metrics: [
      ${setting.metrics.map(metric => `
      {
        category: '${metric.category}'
        enabled: ${metric.enabled}
      }`).join('\n      ')}
    ]` : ''}
  }
}
`;
      index++;
    }

    return bicep;
  }
}
