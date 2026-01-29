import { PolicyClient } from '@azure/arm-policy';
import { getAzureCredential } from '../lib/credentials.js';
import { PolicyAssignmentInfo } from '../types/index.js';
import logger from '../lib/logger.js';

export class PolicyService {
  private client: PolicyClient;
  private subscriptionId: string;

  constructor(userToken: string, subscriptionId: string) {
    const credential = getAzureCredential(userToken);
    this.client = new PolicyClient(credential, subscriptionId);
    this.subscriptionId = subscriptionId;
  }

  async getPolicyAssignmentsForResourceGroup(
    resourceGroupName: string
  ): Promise<PolicyAssignmentInfo[]> {
    try {
      logger.info({ resourceGroupName }, 'Fetching policy assignments');

      const assignments: PolicyAssignmentInfo[] = [];
      const scope = `/subscriptions/${this.subscriptionId}/resourceGroups/${resourceGroupName}`;
      
      for await (const assignment of this.client.policyAssignments.listForResourceGroup(resourceGroupName)) {
        if (assignment.id && assignment.name && assignment.type) {
          assignments.push({
            id: assignment.id,
            name: assignment.name,
            type: assignment.type,
            scope: assignment.scope || scope,
            policyDefinitionId: assignment.policyDefinitionId,
            parameters: assignment.parameters as Record<string, unknown>
          });
        }
      }

      return assignments;
    } catch (error) {
      logger.error({ error, resourceGroupName }, 'Failed to fetch policy assignments');
      return [];
    }
  }

  generatePolicyModule(assignments: PolicyAssignmentInfo[]): string {
    if (assignments.length === 0) {
      return `// No policy assignments found\n`;
    }

    let bicep = `// Policy Assignments
// This module contains policy assignments discovered from the source environment

@description('The resource group name for policy assignments')
param resourceGroupName string

`;

    let index = 0;
    for (const assignment of assignments) {
      const sanitizedName = assignment.name.replace(/[^a-zA-Z0-9]/g, '_');
      const policyDefId = assignment.policyDefinitionId || '';
      
      bicep += `
resource policyAssignment_${index} 'Microsoft.Authorization/policyAssignments@2023-04-01' = {
  name: '${sanitizedName}'
  properties: {
    displayName: '${assignment.name}'
    policyDefinitionId: '${policyDefId}'
    ${assignment.parameters ? `parameters: ${JSON.stringify(assignment.parameters, null, 2)}` : ''}
  }
}
`;
      index++;
    }

    return bicep;
  }
}
