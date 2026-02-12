import { Configuration, PublicClientApplication } from '@azure/msal-browser';

const clientId = import.meta.env.VITE_AAD_CLIENT_ID;
const tenantId = import.meta.env.VITE_AAD_TENANT_ID;

if (!clientId || !tenantId) {
  console.error('Missing Azure AD config:', { clientId: !!clientId, tenantId: !!tenantId });
  throw new Error('Azure AD configuration is missing. Please check your .env.local file.');
}

export const msalConfig: Configuration = {
  auth: {
    clientId,
    authority: `https://login.microsoftonline.com/${tenantId}`,
    redirectUri: window.location.origin,
    postLogoutRedirectUri: window.location.origin
  },
  cache: {
    cacheLocation: 'localStorage',
    storeAuthStateInCookie: false
  }
};

export const loginRequest = {
  scopes: ['https://management.azure.com/user_impersonation']
};

export const msalInstance = new PublicClientApplication(msalConfig);

// Initialize MSAL asynchronously
msalInstance.initialize();
