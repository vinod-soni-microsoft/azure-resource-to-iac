import axios, { AxiosInstance, AxiosError } from 'axios';
import { msalInstance, loginRequest } from '../lib/authConfig';
import type {
  ResourceGroupSummary,
  AzureResourceSummary,
  GenerationRequest,
  GenerationResponse
} from '../types';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      async (config) => {
        const account = msalInstance.getAllAccounts()[0];
        
        if (account) {
          try {
            const response = await msalInstance.acquireTokenSilent({
              ...loginRequest,
              account
            });
            
            config.headers.Authorization = `Bearer ${response.accessToken}`;
          } catch (error) {
            console.error('Failed to acquire token:', error);
            // Redirect to login
            await msalInstance.loginRedirect(loginRequest);
          }
        }
        
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          // Token expired or invalid, redirect to login
          msalInstance.loginRedirect(loginRequest);
        }
        return Promise.reject(error);
      }
    );
  }

  async healthCheck(): Promise<{ status: string }> {
    const response = await this.client.get('/api/healthz');
    return response.data;
  }

  async getResourceGroups(): Promise<ResourceGroupSummary[]> {
    const response = await this.client.get('/api/resourceGroups');
    return response.data;
  }

  async getResources(resourceGroupName: string): Promise<AzureResourceSummary[]> {
    const response = await this.client.get('/api/resources', {
      params: { rg: resourceGroupName }
    });
    return response.data;
  }

  async generateBicep(request: GenerationRequest): Promise<GenerationResponse> {
    const response = await this.client.post('/api/generate', request);
    return response.data;
  }

  getDownloadUrl(sessionId: string): string {
    return `${baseURL}/api/download?sessionId=${sessionId}`;
  }

  async downloadZip(sessionId: string): Promise<Blob> {
    const response = await this.client.get(`/api/download?sessionId=${sessionId}`, {
      responseType: 'blob'
    });
    return response.data;
  }
}

export const apiClient = new ApiClient();
