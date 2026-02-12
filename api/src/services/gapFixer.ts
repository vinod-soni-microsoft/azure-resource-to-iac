import { OpenAIClient } from '@azure/openai';
import { AzureCliCredential } from '@azure/identity';
import logger from '../lib/logger.js';

const endpoint = process.env.AZURE_OPENAI_ENDPOINT!;
const deployment = process.env.AZURE_OPENAI_DEPLOYMENT!;

export interface GapFixerResult {
  fixedContent: string;
  changes: string[];
  warnings: string[];
}

export class GapFixerService {
  private client: OpenAIClient;

  constructor() {
    if (!endpoint || !deployment) {
      throw new Error('Azure OpenAI configuration missing');
    }
    
    // Use AzureCliCredential to authenticate with user's Azure CLI login
    // This automatically gets the correct token scope for Cognitive Services
    const credential = new AzureCliCredential();
    this.client = new OpenAIClient(endpoint, credential);
    
    logger.info('GapFixerService initialized with AzureCliCredential');
  }

  async fixBicepCode(bicepContent: string, context?: string): Promise<GapFixerResult> {
    try {
      logger.info('Running Azure OpenAI gap-fixer on Bicep code');

      const systemPrompt = `You are an Azure Infrastructure-as-Code expert specializing in Bicep. Your task is to analyze and improve Bicep code by:

1. Removing read-only properties (id, provisioningState, etc.)
2. Parameterizing hard-coded values (names, locations, SKUs, IP addresses)
3. Converting secrets/passwords to secure parameters with Key Vault references
4. Identifying unsupported properties and suggesting AzAPI alternatives
5. Normalizing and updating apiVersions to current stable versions
6. Fixing invalid or circular dependsOn references
7. Adding proper descriptions to parameters
8. Ensuring best practices (naming conventions, tagging, etc.)

Return your response in this JSON format:
{
  "fixedContent": "the improved Bicep code",
  "changes": ["list of changes made"],
  "warnings": ["list of warnings or recommendations"]
}`;

      const userPrompt = `${context ? `Context: ${context}\n\n` : ''}Please analyze and improve this Bicep code:\n\n${bicepContent}`;

      const result = await this.client.getChatCompletions(deployment, [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ], {
        maxTokens: 4000,
        temperature: 0.3,
        responseFormat: { type: 'json_object' }
      });

      const response = result.choices[0]?.message?.content;
      
      if (!response) {
        throw new Error('No response from Azure OpenAI');
      }

      const parsed = JSON.parse(response);

      return {
        fixedContent: parsed.fixedContent || bicepContent,
        changes: parsed.changes || [],
        warnings: parsed.warnings || []
      };
    } catch (error: any) {
      // Log full error details for debugging
      logger.error({ 
        error,
        errorType: typeof error,
        errorConstructor: error?.constructor?.name,
        errorMessage: error?.message,
        errorString: error?.toString(),
        errorStack: error?.stack,
        errorCode: error?.code,
        errorResponse: error?.response?.data,
        errorStatus: error?.response?.status
      }, 'Gap-fixer failed - Full error details');
      
      const errorMessage = error?.message || error?.toString() || JSON.stringify(error) || 'Unknown error';
      
      // Return original content with error warning
      return {
        fixedContent: bicepContent,
        changes: [],
        warnings: [`Gap-fixer failed: ${errorMessage}. Using original code.`]
      };
    }
  }

  async fixARMTemplate(armTemplate: any): Promise<GapFixerResult> {
    try {
      logger.info('Running Azure OpenAI gap-fixer on ARM template');

      const systemPrompt = `You are an Azure Infrastructure-as-Code expert. Analyze this ARM template and fix common export issues:

1. Remove read-only properties (id, provisioningState, createdTime, etc.)
2. Remove ephemeral runtime properties
3. Parameterize resource names, locations, SKUs
4. Convert secrets to secure parameters
5. Fix invalid resource references
6. Ensure valid dependsOn chains
7. Update apiVersions to current stable versions

Return the fixed ARM template as valid JSON.`;

      const userPrompt = `Fix this ARM template:\n\n${JSON.stringify(armTemplate, null, 2)}`;

      const result = await this.client.getChatCompletions(deployment, [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ], {
        maxTokens: 4000,
        temperature: 0.2,
        responseFormat: { type: 'json_object' }
      });

      const response = result.choices[0]?.message?.content;
      
      if (!response) {
        throw new Error('No response from Azure OpenAI');
      }

      const fixed = JSON.parse(response);

      return {
        fixedContent: JSON.stringify(fixed, null, 2),
        changes: ['ARM template cleaned and optimized'],
        warnings: []
      };
    } catch (error: any) {
      // Log full error details for debugging
      logger.error({ 
        error,
        errorType: typeof error,
        errorConstructor: error?.constructor?.name,
        errorMessage: error?.message,
        errorString: error?.toString(),
        errorStack: error?.stack,
        errorCode: error?.code,
        errorResponse: error?.response?.data,
        errorStatus: error?.response?.status
      }, 'ARM template gap-fixer failed - Full error details');
      
      const errorMessage = error?.message || error?.toString() || JSON.stringify(error) || 'Unknown error';
      
      return {
        fixedContent: JSON.stringify(armTemplate, null, 2),
        changes: [],
        warnings: [`Gap-fixer failed: ${errorMessage}`]
      };
    }
  }

  async fixTerraformCode(terraformContent: string, context?: string): Promise<GapFixerResult> {
    try {
      logger.info('Running Azure OpenAI gap-fixer on Terraform code');

      const systemPrompt = `You are a Terraform expert specializing in Azure infrastructure. Your task is to analyze and improve Terraform code by:

1. Removing read-only or computed attributes
2. Creating reusable variables for hard-coded values
3. Converting sensitive values to secure variables
4. Ensuring proper resource dependencies
5. Using latest stable AzureRM provider features
6. Adding proper variable descriptions and validation
7. Following Terraform best practices and naming conventions
8. Ensuring idiomatic Terraform style

Return your response in this JSON format:
{
  "fixedContent": "the improved Terraform code",
  "changes": ["list of changes made"],
  "warnings": ["list of warnings or recommendations"]
}`;

      const userPrompt = `${context ? `Context: ${context}\n\n` : ''}Please analyze and improve this Terraform code:\n\n${terraformContent}`;

      const result = await this.client.getChatCompletions(deployment, [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ], {
        maxTokens: 4000,
        temperature: 0.3,
        responseFormat: { type: 'json_object' }
      });

      const response = result.choices[0]?.message?.content;
      
      if (!response) {
        throw new Error('No response from Azure OpenAI');
      }

      const parsed = JSON.parse(response);

      return {
        fixedContent: parsed.fixedContent || terraformContent,
        changes: parsed.changes || [],
        warnings: parsed.warnings || []
      };
    } catch (error: any) {
      logger.error({ 
        error,
        errorMessage: error?.message,
        errorStack: error?.stack
      }, 'Terraform gap-fixer failed');
      
      const errorMessage = error?.message || error?.toString() || 'Unknown error';
      
      return {
        fixedContent: terraformContent,
        changes: [],
        warnings: [`Gap-fixer failed: ${errorMessage}. Using original code.`]
      };
    }
  }

  async suggestImprovements(bicepContent: string): Promise<string[]> {
    try {
      const systemPrompt = `You are an Azure Bicep expert. Analyze the provided Bicep code and suggest improvements for:
- Security best practices
- Cost optimization
- Performance improvements
- Reliability and availability
- Maintainability

Return a JSON array of actionable suggestions.`;

      const result = await this.client.getChatCompletions(deployment, [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: bicepContent }
      ], {
        maxTokens: 1000,
        temperature: 0.4,
        responseFormat: { type: 'json_object' }
      });

      const response = result.choices[0]?.message?.content;
      if (!response) return [];

      const parsed = JSON.parse(response);
      return parsed.suggestions || [];
    } catch (error) {
      logger.warn({ error }, 'Failed to generate suggestions');
      return [];
    }
  }
}
