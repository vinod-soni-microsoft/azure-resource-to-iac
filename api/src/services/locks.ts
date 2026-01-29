import { ResourceManagementClient } from '@azure/arm-resources';
import { getAzureCredential } from '../lib/credentials.js';
import { ResourceLockInfo } from '../types/index.js';
import logger from '../lib/logger.js';

export class LockService {
  private client: ResourceManagementClient;
  private subscriptionId: string;

  constructor(userToken: string, subscriptionId: string) {
    const credential = getAzureCredential(userToken);
    this.client = new ResourceManagementClient(credential, subscriptionId);
    this.subscriptionId = subscriptionId;
  }

  async getLocksForResourceGroup(resourceGroupName: string): Promise<ResourceLockInfo[]> {
    try {
      logger.info({ resourceGroupName }, 'Fetching locks');

      const locks: ResourceLockInfo[] = [];
      
      for await (const lock of this.client.managementLocks.listAtResourceGroupLevel(resourceGroupName)) {
        if (lock.id && lock.name && lock.level) {
          locks.push({
            id: lock.id,
            name: lock.name,
            level: lock.level as 'CanNotDelete' | 'ReadOnly',
            notes: lock.notes,
            scope: `/subscriptions/${this.subscriptionId}/resourceGroups/${resourceGroupName}`
          });
        }
      }

      return locks;
    } catch (error) {
      logger.error({ error, resourceGroupName }, 'Failed to fetch locks');
      return [];
    }
  }

  async getLocksForResources(resourceIds: string[]): Promise<ResourceLockInfo[]> {
    const allLocks: ResourceLockInfo[] = [];

    for (const resourceId of resourceIds) {
      try {
        // Parse resource ID to get the resource group and resource name
        const parts = resourceId.split('/');
        const rgIndex = parts.indexOf('resourceGroups');
        if (rgIndex === -1) continue;

        const resourceGroupName = parts[rgIndex + 1];
        const resourceProviderNamespace = parts[rgIndex + 3];
        const resourceType = parts[rgIndex + 4];
        const resourceName = parts[rgIndex + 5];

        for await (const lock of this.client.managementLocks.listAtResourceLevel(
          resourceGroupName,
          resourceProviderNamespace,
          '',
          resourceType,
          resourceName
        )) {
          if (lock.id && lock.name && lock.level) {
            allLocks.push({
              id: lock.id,
              name: lock.name,
              level: lock.level as 'CanNotDelete' | 'ReadOnly',
              notes: lock.notes,
              scope: resourceId
            });
          }
        }
      } catch (error) {
        logger.warn({ error, resourceId }, 'Failed to fetch locks for resource');
      }
    }

    return allLocks;
  }

  generateLocksModule(locks: ResourceLockInfo[]): string {
    if (locks.length === 0) {
      return `// No resource locks found\n`;
    }

    let bicep = `// Resource Locks
// This module contains resource locks discovered from the source environment

`;

    let index = 0;
    for (const lock of locks) {
      const sanitizedName = lock.name.replace(/[^a-zA-Z0-9]/g, '_');
      
      bicep += `
resource lock_${index} 'Microsoft.Authorization/locks@2020-05-01' = {
  name: '${sanitizedName}'
  properties: {
    level: '${lock.level}'
    ${lock.notes ? `notes: '${lock.notes.replace(/'/g, "\\'")}'` : ''}
  }
}
`;
      index++;
    }

    return bicep;
  }
}
