import { ResourceGraphClient } from '@azure/arm-resourcegraph';
import { getAzureCredential } from '../lib/credentials.js';
import { AzureResourceSummary, ResourceGroupSummary } from '../types/index.js';
import logger from '../lib/logger.js';
import axios from 'axios';

export class ResourceGraphService {
  private client: ResourceGraphClient;
  private token: string;

  constructor(userToken: string) {
    const credential = getAzureCredential(userToken);
    this.client = new ResourceGraphClient(credential);
    this.token = userToken;
  }

  async getResourceGroups(subscriptionIds: string[]): Promise<ResourceGroupSummary[]> {
    try {
      // Use Azure REST API directly since SDK has credential issues
      const response = await axios.post(
        'https://management.azure.com/providers/Microsoft.ResourceGraph/resources?api-version=2021-03-01',
        {
          subscriptions: subscriptionIds,
          query: `
            ResourceContainers
            | where type =~ 'microsoft.resources/subscriptions/resourcegroups'
            | project id, name, location, tags, managedBy
            | order by name asc
          `
        },
        {
          headers: {
            'Authorization': `Bearer ${this.token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return (response.data.data as any[]).map(rg => ({
        id: rg.id,
        name: rg.name,
        location: rg.location,
        tags: rg.tags || {},
        managedBy: rg.managedBy
      }));
    } catch (error) {
      logger.error({ error }, 'Failed to query resource groups');
      throw new Error('Failed to retrieve resource groups');
    }
  }

  async getResourcesInResourceGroup(
    subscriptionIds: string[],
    resourceGroupName: string,
    resourceIds?: string[]
  ): Promise<AzureResourceSummary[]> {
    try {
      let query = `
        Resources
        | where resourceGroup =~ '${resourceGroupName}'
      `;

      if (resourceIds && resourceIds.length > 0) {
        const idList = resourceIds.map(id => `'${id}'`).join(', ');
        query += `
        | where id in (${idList})`;
      }

      query += `
        | project id, name, type, kind, location, tags, sku
        | order by type asc, name asc
      `;

      logger.info({ query, subscriptionIds, resourceGroupName, resourceIds }, 'Executing Resource Graph query');

      // Use Azure REST API directly
      const response = await axios.post(
        'https://management.azure.com/providers/Microsoft.ResourceGraph/resources?api-version=2021-03-01',
        {
          subscriptions: subscriptionIds,
          query
        },
        {
          headers: {
            'Authorization': `Bearer ${this.token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      logger.info({ resultCount: response.data.data?.length || 0 }, 'Resource Graph query result');

      return (response.data.data as any[]).map(resource => ({
        id: resource.id,
        name: resource.name,
        type: resource.type,
        kind: resource.kind,
        location: resource.location,
        tags: resource.tags || {},
        sku: resource.sku ? {
          name: resource.sku.name,
          tier: resource.sku.tier
        } : undefined
      }));
    } catch (error: any) {
      logger.error({ 
        error,
        message: error?.message,
        response: error?.response?.data,
        status: error?.response?.status
      }, 'Failed to query resources');
      throw new Error('Failed to retrieve resources');
    }
  }

  async getAllSubscriptions(): Promise<Array<{ id: string; name: string }>> {
    try {
      const query = `
        ResourceContainers
        | where type =~ 'microsoft.resources/subscriptions'
        | project id, subscriptionId, name = name
      `;

      // Use Azure REST API directly
      const response = await axios.post(
        'https://management.azure.com/providers/Microsoft.ResourceGraph/resources?api-version=2021-03-01',
        {
          query
        },
        {
          headers: {
            'Authorization': `Bearer ${this.token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return (response.data.data as any[]).map(sub => ({
        id: sub.subscriptionId,
        name: sub.name
      }));
    } catch (error) {
      logger.error({ error }, 'Failed to query subscriptions');
      throw new Error('Failed to retrieve subscriptions');
    }
  }
}
