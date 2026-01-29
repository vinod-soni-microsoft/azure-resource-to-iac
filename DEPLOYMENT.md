# Deployment Guide - Azure Bicep Generator

## Azure Resource Requirements

### 1. Azure App Registrations (2 required)

#### SPA App Registration
```bash
# Create SPA app
az ad app create \
  --display-name "Bicep Generator SPA" \
  --sign-in-audience AzureADMyOrg \
  --web-redirect-uris "http://localhost:5173" "https://your-domain.com" \
  --enable-id-token-issuance true

# Note the appId (clientId) and tenantId
```

**Required API Permissions**:
- `Azure Service Management` → `user_impersonation` (Delegated)

Grant admin consent via Azure Portal.

#### API App Registration
```bash
# Create API app
az ad app create \
  --display-name "Bicep Generator API" \
  --sign-in-audience AzureADMyOrg

# Create a client secret
az ad app credential reset --id <app-id> --years 2

# Note the appId, password (clientSecret), and tenantId
```

**Expose API**:
- Scope: `user_impersonation`
- Who can consent: Admins and users

**Required API Permissions**:
- `Azure Service Management` → `user_impersonation` (Delegated)

#### Link Apps
Add the API app's `user_impersonation` scope to the SPA app's API permissions.

### 2. Azure OpenAI Resource

```bash
# Create Azure OpenAI resource
az cognitiveservices account create \
  --name bicep-generator-openai \
  --resource-group <your-rg> \
  --location eastus \
  --kind OpenAI \
  --sku S0

# Deploy a model
az cognitiveservices account deployment create \
  --name bicep-generator-openai \
  --resource-group <your-rg> \
  --deployment-name gpt-4o \
  --model-name gpt-4o \
  --model-version "2024-05-13" \
  --model-format OpenAI \
  --sku-capacity 50 \
  --sku-name Standard

# Get endpoint and key
az cognitiveservices account show \
  --name bicep-generator-openai \
  --resource-group <your-rg> \
  --query "properties.endpoint"

az cognitiveservices account keys list \
  --name bicep-generator-openai \
  --resource-group <your-rg>
```

### 3. User Permissions

Users of the application need:
- `Reader` role on subscriptions/resource groups they want to export
- `Microsoft.Resources/deployments/exportTemplate/action` permission

```bash
# Assign Reader role
az role assignment create \
  --assignee <user-principal-id> \
  --role Reader \
  --scope /subscriptions/<subscription-id>
```

## Deployment Options

### Option 1: Azure Container Apps (Recommended)

```bash
# Create resource group
az group create --name bicep-generator-rg --location eastus

# Create Container Apps environment
az containerapp env create \
  --name bicep-generator-env \
  --resource-group bicep-generator-rg \
  --location eastus

# Create API container app
az containerapp create \
  --name bicep-generator-api \
  --resource-group bicep-generator-rg \
  --environment bicep-generator-env \
  --image <your-registry>/bicep-generator-api:latest \
  --target-port 8080 \
  --ingress external \
  --env-vars \
    AZURE_TENANT_ID=<tenant-id> \
    AZURE_CLIENT_ID=<api-client-id> \
    AZURE_CLIENT_SECRET=<api-secret> \
    AZURE_OPENAI_ENDPOINT=<openai-endpoint> \
    AZURE_OPENAI_DEPLOYMENT=gpt-4o \
    AZURE_OPENAI_API_KEY=<openai-key> \
    ALLOWED_AUDIENCE=api://<api-client-id> \
    NODE_ENV=production

# Create Web container app
az containerapp create \
  --name bicep-generator-web \
  --resource-group bicep-generator-rg \
  --environment bicep-generator-env \
  --image <your-registry>/bicep-generator-web:latest \
  --target-port 80 \
  --ingress external \
  --env-vars \
    VITE_AAD_CLIENT_ID=<spa-client-id> \
    VITE_AAD_TENANT_ID=<tenant-id> \
    VITE_API_BASE_URL=https://bicep-generator-api.<region>.azurecontainerapps.io
```

### Option 2: Azure App Service

```bash
# Create App Service Plan
az appservice plan create \
  --name bicep-generator-plan \
  --resource-group bicep-generator-rg \
  --sku B1 \
  --is-linux

# Create API App Service
az webapp create \
  --name bicep-generator-api-<unique> \
  --resource-group bicep-generator-rg \
  --plan bicep-generator-plan \
  --runtime "NODE:20-lts"

# Configure API settings
az webapp config appsettings set \
  --name bicep-generator-api-<unique> \
  --resource-group bicep-generator-rg \
  --settings \
    AZURE_TENANT_ID=<tenant-id> \
    AZURE_CLIENT_ID=<api-client-id> \
    AZURE_CLIENT_SECRET=<api-secret> \
    AZURE_OPENAI_ENDPOINT=<openai-endpoint> \
    AZURE_OPENAI_DEPLOYMENT=gpt-4o \
    AZURE_OPENAI_API_KEY=<openai-key> \
    ALLOWED_AUDIENCE=api://<api-client-id>

# Deploy API code
cd api
npm run build
az webapp deploy --name bicep-generator-api-<unique> \
  --resource-group bicep-generator-rg \
  --src-path dist.zip

# Create Web App Service (for static site)
az staticwebapp create \
  --name bicep-generator-web \
  --resource-group bicep-generator-rg \
  --location eastus
```

### Option 3: Azure Kubernetes Service (AKS)

```bash
# Create AKS cluster
az aks create \
  --name bicep-generator-aks \
  --resource-group bicep-generator-rg \
  --node-count 2 \
  --node-vm-size Standard_D2s_v3 \
  --enable-managed-identity

# Get credentials
az aks get-credentials \
  --name bicep-generator-aks \
  --resource-group bicep-generator-rg

# Create secrets
kubectl create secret generic bicep-generator-secrets \
  --from-literal=azure-tenant-id=<tenant-id> \
  --from-literal=azure-client-id=<api-client-id> \
  --from-literal=azure-client-secret=<api-secret> \
  --from-literal=azure-openai-key=<openai-key>

# Apply Kubernetes manifests (create these based on your setup)
kubectl apply -f k8s/
```

### Option 4: Docker Compose (Local/VM)

```bash
# Clone repository
git clone <repo-url>
cd azure-bicep-generator

# Configure environment
cp api/.env.local.template api/.env.local
cp web/.env.local.template web/.env.local

# Edit .env.local files with your values

# Start services
docker-compose up -d

# View logs
docker-compose logs -f

# Access application at http://localhost:5173
```

## Production Configuration

### Security Checklist

- [ ] Use HTTPS (configure SSL/TLS certificates)
- [ ] Update CORS allowed origins to production domains
- [ ] Store secrets in Azure Key Vault
- [ ] Enable Azure AD Conditional Access policies
- [ ] Configure Web Application Firewall (WAF)
- [ ] Enable DDoS protection
- [ ] Implement rate limiting
- [ ] Set up monitoring and alerting

### Environment Variables (Production)

#### API
```env
AZURE_TENANT_ID=<from-key-vault>
AZURE_CLIENT_ID=<from-key-vault>
AZURE_CLIENT_SECRET=<from-key-vault>
AZURE_OPENAI_ENDPOINT=<from-key-vault>
AZURE_OPENAI_API_KEY=<from-key-vault>
AZURE_OPENAI_DEPLOYMENT=gpt-4o
AZURE_OPENAI_API_VERSION=2024-08-01-preview
ALLOWED_AUDIENCE=api://<api-client-id>
NODE_ENV=production
PORT=8080
LOG_LEVEL=info
ALLOWED_ORIGINS=https://your-domain.com
```

#### Web
```env
VITE_AAD_CLIENT_ID=<spa-client-id>
VITE_AAD_TENANT_ID=<tenant-id>
VITE_API_BASE_URL=https://api.your-domain.com
```

### Using Azure Key Vault

```bash
# Create Key Vault
az keyvault create \
  --name bicep-generator-kv \
  --resource-group bicep-generator-rg \
  --location eastus

# Add secrets
az keyvault secret set --vault-name bicep-generator-kv --name azure-tenant-id --value <tenant-id>
az keyvault secret set --vault-name bicep-generator-kv --name azure-client-id --value <client-id>
az keyvault secret set --vault-name bicep-generator-kv --name azure-client-secret --value <secret>
az keyvault secret set --vault-name bicep-generator-kv --name openai-key --value <key>

# Grant access to Container App managed identity
az keyvault set-policy \
  --name bicep-generator-kv \
  --object-id <container-app-managed-identity-id> \
  --secret-permissions get list
```

Update app to use Key Vault references:
```env
AZURE_CLIENT_SECRET=@Microsoft.KeyVault(SecretUri=https://bicep-generator-kv.vault.azure.net/secrets/azure-client-secret/)
```

## Monitoring and Logging

### Application Insights

```bash
# Create Application Insights
az monitor app-insights component create \
  --app bicep-generator-insights \
  --location eastus \
  --resource-group bicep-generator-rg

# Get instrumentation key
az monitor app-insights component show \
  --app bicep-generator-insights \
  --resource-group bicep-generator-rg \
  --query instrumentationKey
```

Add to environment:
```env
APPLICATIONINSIGHTS_CONNECTION_STRING=<connection-string>
```

### Log Analytics

```bash
# Create Log Analytics workspace
az monitor log-analytics workspace create \
  --resource-group bicep-generator-rg \
  --workspace-name bicep-generator-logs

# Configure diagnostic settings for Container Apps
az monitor diagnostic-settings create \
  --name bicep-generator-diag \
  --resource <container-app-resource-id> \
  --workspace bicep-generator-logs \
  --logs '[{"category":"ContainerAppConsoleLogs","enabled":true}]'
```

## CI/CD Pipeline

### GitHub Actions Example

```yaml
name: Build and Deploy

on:
  push:
    branches: [main]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Build API
        run: |
          cd api
          docker build -t ${{ secrets.ACR_NAME }}.azurecr.io/api:${{ github.sha }} .
      
      - name: Build Web
        run: |
          cd web
          docker build -t ${{ secrets.ACR_NAME }}.azurecr.io/web:${{ github.sha }} .
      
      - name: Push to ACR
        run: |
          echo ${{ secrets.ACR_PASSWORD }} | docker login ${{ secrets.ACR_NAME }}.azurecr.io -u ${{ secrets.ACR_USERNAME }} --password-stdin
          docker push ${{ secrets.ACR_NAME }}.azurecr.io/api:${{ github.sha }}
          docker push ${{ secrets.ACR_NAME }}.azurecr.io/web:${{ github.sha }}
      
      - name: Deploy to Container Apps
        run: |
          az containerapp update \
            --name bicep-generator-api \
            --resource-group bicep-generator-rg \
            --image ${{ secrets.ACR_NAME }}.azurecr.io/api:${{ github.sha }}
```

## Scaling

### Container Apps Auto-scaling

```bash
az containerapp update \
  --name bicep-generator-api \
  --resource-group bicep-generator-rg \
  --min-replicas 1 \
  --max-replicas 10 \
  --scale-rule-name http-scale \
  --scale-rule-type http \
  --scale-rule-http-concurrency 50
```

### Session Storage

For production, replace in-memory sessions with Redis:

```bash
# Create Azure Cache for Redis
az redis create \
  --name bicep-generator-redis \
  --resource-group bicep-generator-rg \
  --location eastus \
  --sku Basic \
  --vm-size c0

# Update API to use Redis for sessions
# Add REDIS_CONNECTION_STRING to environment
```

## Backup and Disaster Recovery

- **Code**: Store in Git repository with proper branching strategy
- **Secrets**: Backup Key Vault to secondary region
- **Configurations**: Store as Infrastructure as Code (Bicep/Terraform)
- **Container Images**: Replicate ACR to secondary region

```bash
# Enable geo-replication for ACR
az acr replication create \
  --registry <acr-name> \
  --location westus2
```

## Cost Optimization

- Use Container Apps consumption plan for variable workloads
- Configure auto-scaling based on actual usage
- Use Azure Reserved Instances for steady-state workloads
- Monitor Azure OpenAI token usage and set quotas
- Implement caching to reduce API calls
- Use Azure Front Door for global load balancing

## Support

For deployment issues:
- Check application logs in Container Apps or App Service
- Review diagnostic settings in Application Insights
- Verify all environment variables are set correctly
- Ensure managed identities have proper permissions
- Test authentication flow with Azure AD
