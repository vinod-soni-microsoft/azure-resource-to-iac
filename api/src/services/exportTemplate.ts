import { ResourceManagementClient } from '@azure/arm-resources';
import { getAzureCredential } from '../lib/credentials.js';
import { ExportTemplateOptions } from '../types/index.js';
import logger from '../lib/logger.js';

export class ExportTemplateService {
  private client: ResourceManagementClient;
  private subscriptionId: string;

  constructor(userToken: string, subscriptionId: string) {
    const credential = getAzureCredential(userToken);
    this.client = new ResourceManagementClient(credential, subscriptionId);
    this.subscriptionId = subscriptionId;
  }

  async exportResourceGroup(
    resourceGroupName: string,
    options?: ExportTemplateOptions
  ): Promise<any> {
    try {
      logger.info({ resourceGroupName, options }, 'Exporting resource group template');

      // Build options string - Azure API expects comma-separated string, not object
      const optionsList: string[] = [];
      if (options?.options?.includeParameterDefaultValue ?? true) {
        optionsList.push('IncludeParameterDefaultValue');
      }
      if (options?.options?.skipResourceNameParameterization ?? false) {
        optionsList.push('SkipResourceNameParameterization');
      }

      const exportOptions: any = {
        resources: options?.resources || ['*'],
        options: optionsList.length > 0 ? optionsList.join(',') : undefined
      };

      const result = await this.client.resourceGroups.beginExportTemplateAndWait(
        resourceGroupName,
        exportOptions
      );

      if (!result.template) {
        throw new Error('Export returned no template');
      }

      return result.template;
    } catch (error: any) {
      logger.error({ error, resourceGroupName }, 'Failed to export template');
      throw new Error(`Template export failed: ${error.message}`);
    }
  }

  async exportResources(
    resourceGroupName: string,
    resourceIds: string[],
    options?: ExportTemplateOptions
  ): Promise<any> {
    try {
      // For specific resources, we need to use the export API with resource filters
      logger.info(
        { resourceGroupName, resourceCount: resourceIds.length },
        'Exporting specific resources'
      );

      // Build options string - Azure API expects comma-separated string, not object
      const optionsList: string[] = [];
      if (options?.options?.includeParameterDefaultValue ?? true) {
        optionsList.push('IncludeParameterDefaultValue');
      }
      if (options?.options?.skipResourceNameParameterization ?? false) {
        optionsList.push('SkipResourceNameParameterization');
      }

      const exportOptions: any = {
        resources: resourceIds,
        options: optionsList.length > 0 ? optionsList.join(',') : undefined
      };

      const result = await this.client.resourceGroups.beginExportTemplateAndWait(
        resourceGroupName,
        exportOptions
      );

      if (!result.template) {
        throw new Error('Export returned no template');
      }

      return result.template;
    } catch (error: any) {
      logger.error({ error, resourceGroupName }, 'Failed to export resources');
      throw new Error(`Resource export failed: ${error.message}`);
    }
  }

  async batchExportResources(
    resourceGroupName: string,
    resourceIds: string[],
    batchSize: number = 150
  ): Promise<any[]> {
    const batches: string[][] = [];
    
    for (let i = 0; i < resourceIds.length; i += batchSize) {
      batches.push(resourceIds.slice(i, i + batchSize));
    }

    logger.info(
      { totalResources: resourceIds.length, batchCount: batches.length },
      'Exporting resources in batches'
    );

    const results = await Promise.all(
      batches.map((batch, index) =>
        this.exportResources(resourceGroupName, batch)
          .catch(error => {
            logger.warn({ error, batchIndex: index }, 'Batch export failed');
            return null;
          })
      )
    );

    return results.filter(r => r !== null);
  }

  mergeTemplates(templates: any[]): any {
    if (templates.length === 0) {
      throw new Error('No templates to merge');
    }

    if (templates.length === 1) {
      return templates[0];
    }

    logger.info({ templateCount: templates.length }, 'Merging templates');

    const merged: any = {
      $schema: templates[0].$schema,
      contentVersion: '1.0.0.0',
      parameters: {},
      variables: {},
      resources: []
    };

    const seenResources = new Set<string>();

    for (const template of templates) {
      // Merge parameters (deduplicate by name)
      if (template.parameters) {
        for (const [key, value] of Object.entries(template.parameters)) {
          if (!merged.parameters[key]) {
            merged.parameters[key] = value;
          }
        }
      }

      // Merge variables (deduplicate by name)
      if (template.variables) {
        for (const [key, value] of Object.entries(template.variables)) {
          if (!merged.variables[key]) {
            merged.variables[key] = value;
          }
        }
      }

      // Merge resources (deduplicate by type + name)
      if (template.resources && Array.isArray(template.resources)) {
        for (const resource of template.resources) {
          const resourceKey = `${resource.type}::${resource.name}`;
          if (!seenResources.has(resourceKey)) {
            merged.resources.push(resource);
            seenResources.add(resourceKey);
          }
        }
      }
    }

    // Sort resources by type and name for consistency
    merged.resources.sort((a: any, b: any) => {
      const typeCompare = a.type.localeCompare(b.type);
      return typeCompare !== 0 ? typeCompare : a.name.localeCompare(b.name);
    });

    return merged;
  }
}
