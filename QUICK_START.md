# Quick Start Guide

Get up and running with Azure Modular IaC Generator in 5 minutes.

## Step 1: Azure AD Configuration (5 min)

### Create SPA App Registration
1. Go to Azure Portal → Azure Active Directory → App registrations
2. Click "New registration"
3. Name: `bicep-generator-spa`
4. Supported account types: Single tenant
5. Redirect URI: **Single-page application** → `http://localhost:5173`
6. Click Register
7. **Copy the Application (client) ID and Directory (tenant) ID**
8. Go to "API permissions" → Add permission → Azure Service Management → user_impersonation
9. Grant admin consent

### Create API App Registration
1. Create another app registration: `bicep-generator-api`
2. Click Register (no redirect URI needed)
3. **Copy the Application (client) ID**
4. Go to "Certificates & secrets" → New client secret → **Copy the secret value**
5. Go to "Expose an API" → Add scope:
   - Scope name: `user_impersonation`
   - Who can consent: Admins and users
   - Save
6. Go to "API permissions" → Add Azure Service Management → user_impersonation

### Link Apps
1. Go back to SPA app registration
2. API permissions → Add permission → My APIs
3. Select `bicep-generator-api` → `user_impersonation`
4. Add permissions

## Step 2: Azure OpenAI Setup (5 min)

```bash
# Create Azure OpenAI resource
az cognitiveservices account create \
  --name bicep-gen-openai \
  --resource-group your-rg \
  --location eastus \
  --kind OpenAI \
  --sku S0

# Deploy GPT-4o model
az cognitiveservices account deployment create \
  --name bicep-gen-openai \
  --resource-group your-rg \
  --deployment-name gpt-4o \
  --model-name gpt-4o \
  --model-version "2024-05-13" \
  --model-format OpenAI \
  --sku-capacity 50 \
  --sku-name Standard

# Get credentials
az cognitiveservices account show \
  --name bicep-gen-openai \
  --resource-group your-rg \
  --query "properties.endpoint" -o tsv

az cognitiveservices account keys list \
  --name bicep-gen-openai \
  --resource-group your-rg
```

## Step 3: Clone and Configure (2 min)

```bash
# Clone repository
git clone https://github.com/yourusername/azure-bicep-generator.git
cd azure-bicep-generator

# Install dependencies
npm install

# Configure API
cd api
cp .env.local.template .env.local
```

Edit `api/.env.local`:
```env
AZURE_TENANT_ID=<your-tenant-id>
AZURE_CLIENT_ID=<api-app-client-id>
AZURE_CLIENT_SECRET=<api-app-secret>
AZURE_OPENAI_ENDPOINT=https://bicep-gen-openai.openai.azure.com/
AZURE_OPENAI_API_VERSION=2024-08-01-preview
AZURE_OPENAI_DEPLOYMENT=gpt-4o
AZURE_OPENAI_API_KEY=<your-openai-key>
ALLOWED_AUDIENCE=api://<api-app-client-id>
PORT=8080
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:5173
```

```bash
# Configure Web
cd ../web
cp .env.local.template .env.local
```

Edit `web/.env.local`:
```env
VITE_AAD_CLIENT_ID=<spa-app-client-id>
VITE_AAD_TENANT_ID=<your-tenant-id>
VITE_API_BASE_URL=http://localhost:8080
```

## Step 4: Run the Application (1 min)

```bash
# From root directory
npm run dev
```

This starts both backend (port 8080) and frontend (port 5173).

Open http://localhost:5173 in your browser.

## Step 5: Use the Application

1. **Sign In** with your Microsoft account
2. **Select a Resource Group** from the dropdown
3. **Select Resources** (or choose "All resources")
4. **Configure Options**:
   - ✅ Modularize (recommended)
   - ✅ Include RBAC
   - ✅ Include Policy
   - ✅ Include Locks
   - ✅ Include Diagnostics
   - ⚠️ AI Gap-Fixer (optional, uses OpenAI tokens)
5. **Click "Generate Modular Bicep"**
6. **Preview** the generated code in tabs
7. **Download ZIP** to get all files

## What You Get

The downloaded ZIP contains:

```
bicep-export/
├── main.bicep                          # Main orchestration file
├── modules/
│   ├── networking.bicep               # Network resources
│   ├── compute.bicep                  # VMs, scale sets
│   ├── storage.bicep                  # Storage accounts
│   ├── databases.bicep                # SQL, Cosmos DB, etc.
│   ├── app.bicep                      # App Services
│   ├── containers.bicep               # AKS, Container Apps
│   ├── data_analytics.bicep           # Data Factory, etc.
│   ├── identity.bicep                 # Key Vault, identities
│   ├── rbac.bicep                     # Role assignments
│   ├── policy.bicep                   # Policy assignments
│   ├── locks.bicep                    # Resource locks
│   └── diagnostics.bicep              # Diagnostic settings
├── parameters/
│   ├── dev.parameters.json            # Dev parameters
│   ├── dev.bicepparam                 # Bicep parameters
│   └── prod.parameters.json           # Prod parameters
└── README.md                           # Deployment instructions
```

## Deploy the Generated Bicep

```bash
# Validate
az deployment group validate \
  --resource-group my-new-rg \
  --template-file main.bicep \
  --parameters parameters/dev.parameters.json

# What-if analysis
az deployment group what-if \
  --resource-group my-new-rg \
  --template-file main.bicep \
  --parameters parameters/dev.parameters.json

# Deploy
az deployment group create \
  --resource-group my-new-rg \
  --template-file main.bicep \
  --parameters parameters/dev.parameters.json
```

## Troubleshooting

### "No resource groups found"
- Ensure you have `Reader` role on the subscription
- Check you're signed in to the correct Azure AD tenant

### "Generation failed"
- Check backend logs in terminal for errors
- Verify Azure OpenAI endpoint and API key (if using gap-fixer)
- Try with a smaller resource group first

### "Authentication failed"
- Verify app registration client IDs match environment variables
- Check redirect URIs are correct
- Ensure API permissions are granted with admin consent
- Clear browser cache and try signing in again

### "Bicep decompilation failed"
- This may indicate an issue with the exported ARM template
- Try without gap-fixer first
- Check that all resources in the RG are exportable

## Next Steps

- Review [README.md](README.md) for detailed features
- Check [DEVELOPMENT.md](DEVELOPMENT.md) for architecture details
- See [DEPLOYMENT.md](DEPLOYMENT.md) for production deployment
- Customize generated Bicep for your needs
- Add secrets to Key Vault references
- Set up CI/CD for infrastructure deployment

## Getting Help

- GitHub Issues: Report bugs and request features
- Documentation: Check README and development guide
- Azure Docs: [Bicep documentation](https://learn.microsoft.com/azure/azure-resource-manager/bicep/)

## Tips

💡 **Start Small**: Test with a simple resource group (2-3 resources) first

💡 **Use Gap-Fixer**: The AI gap-fixer cleans up exported code and removes read-only properties

💡 **Review Before Deploy**: Always review generated code and use `what-if` before deployment

💡 **Parameterize Secrets**: Replace hard-coded secrets with Key Vault references

💡 **Incremental Adoption**: You can deploy modules independently

Enjoy reverse-engineering your Azure infrastructure! 🚀
