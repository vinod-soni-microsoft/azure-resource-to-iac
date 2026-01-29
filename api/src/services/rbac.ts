import { AuthorizationManagementClient } from '@azure/arm-authorization';
import { getAzureCredential } from '../lib/credentials.js';
import { RoleAssignmentInfo } from '../types/index.js';
import logger from '../lib/logger.js';

export class RbacService {
  private client: AuthorizationManagementClient;
  private subscriptionId: string;

  constructor(userToken: string, subscriptionId: string) {
    const credential = getAzureCredential(userToken);
    this.client = new AuthorizationManagementClient(credential, subscriptionId);
    this.subscriptionId = subscriptionId;
  }

  async getRoleAssignmentsForScope(scope: string): Promise<RoleAssignmentInfo[]> {
    try {
      logger.info({ scope }, 'Fetching role assignments');

      const assignments: RoleAssignmentInfo[] = [];
      
      for await (const assignment of this.client.roleAssignments.listForScope(scope)) {
        if (assignment.id && assignment.name && assignment.type) {
          assignments.push({
            id: assignment.id,
            name: assignment.name,
            type: assignment.type,
            scope: assignment.scope || scope,
            roleDefinitionId: assignment.roleDefinitionId || '',
            principalId: assignment.principalId || '',
            principalType: assignment.principalType
          });
        }
      }

      return assignments;
    } catch (error) {
      logger.error({ error, scope }, 'Failed to fetch role assignments');
      return []; // Return empty array instead of throwing to allow partial generation
    }
  }

  async getRoleAssignmentsForResourceGroup(resourceGroupName: string): Promise<RoleAssignmentInfo[]> {
    const scope = `/subscriptions/${this.subscriptionId}/resourceGroups/${resourceGroupName}`;
    return this.getRoleAssignmentsForScope(scope);
  }

  async getRoleAssignmentsForResources(resourceIds: string[]): Promise<RoleAssignmentInfo[]> {
    const allAssignments: RoleAssignmentInfo[] = [];

    for (const resourceId of resourceIds) {
      try {
        const assignments = await this.getRoleAssignmentsForScope(resourceId);
        allAssignments.push(...assignments);
      } catch (error) {
        logger.warn({ error, resourceId }, 'Failed to fetch role assignments for resource');
      }
    }

    return allAssignments;
  }

  generateRbacModule(assignments: RoleAssignmentInfo[]): string {
    if (assignments.length === 0) {
      return `// No RBAC role assignments found\n`;
    }

    let bicep = `// RBAC Role Assignments
// This module contains role assignments discovered from the source environment

@description('The scope at which to apply role assignments')
param targetScope string

`;

    // Group by scope
    const byScope = new Map<string, RoleAssignmentInfo[]>();
    for (const assignment of assignments) {
      const scope = assignment.scope || 'unknown';
      if (!byScope.has(scope)) {
        byScope.set(scope, []);
      }
      byScope.get(scope)!.push(assignment);
    }

    let index = 0;
    for (const [scope, scopeAssignments] of byScope.entries()) {
      bicep += `// Scope: ${scope}\n`;
      
      for (const assignment of scopeAssignments) {
        const roleDefId = assignment.roleDefinitionId.split('/').pop() || 'unknown';
        const sanitizedName = assignment.name.replace(/[^a-zA-Z0-9]/g, '');
        
        bicep += `
resource roleAssignment_${index} 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(targetScope, '${assignment.principalId}', '${roleDefId}')
  scope: resourceGroup()
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '${roleDefId}')
    principalId: '${assignment.principalId}'
    principalType: '${assignment.principalType || 'ServicePrincipal'}'
  }
}
`;
        index++;
      }
    }

    return bicep;
  }
}
