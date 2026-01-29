import { AccessToken, GetTokenOptions, TokenCredential } from '@azure/identity';
import logger from './logger.js';
import jwt from 'jsonwebtoken';

const tenantId = process.env.AZURE_TENANT_ID!;
const clientId = process.env.AZURE_CLIENT_ID!;
const clientSecret = process.env.AZURE_CLIENT_SECRET!;

// Custom credential that uses the user's token directly
class DirectTokenCredential implements TokenCredential {
  constructor(private token: string) {}

  async getToken(scopes: string | string[], options?: GetTokenOptions): Promise<AccessToken | null> {
    try {
      // Decode the token to get expiration
      const decoded = jwt.decode(this.token) as any;
      const expiresOnTimestamp = decoded?.exp ? decoded.exp * 1000 : Date.now() + 3600000;
      
      // Return the token directly - it's already valid for Azure Management
      return {
        token: this.token,
        expiresOnTimestamp
      };
    } catch (error) {
      logger.error({ error }, 'Failed to decode token');
      return {
        token: this.token,
        expiresOnTimestamp: Date.now() + 3600000 // 1 hour from now
      };
    }
  }
}

export function getAzureCredential(userToken: string): TokenCredential {
  // Use the user's token directly if it's already an Azure Management token
  return new DirectTokenCredential(userToken);
}

export async function getArmToken(userToken: string): Promise<string> {
  try {
    // If the token is already for Azure Management, use it directly
    // This happens when the frontend requests Azure Management scope
    return userToken;
  } catch (error) {
    logger.error({ error }, 'Failed to get ARM token');
    throw error;
  }
}
