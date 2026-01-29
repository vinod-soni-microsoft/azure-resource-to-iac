# Azure Bicep Generator - Development Guide

## Project Structure

```
azure-bicep-generator/
├── api/                          # Backend Express API
│   ├── src/
│   │   ├── routes/              # API route handlers
│   │   │   ├── resourceGroups.ts
│   │   │   ├── resources.ts
│   │   │   ├── generate.ts
│   │   │   ├── download.ts
│   │   │   └── healthz.ts
│   │   ├── services/            # Business logic services
│   │   │   ├── resourceGraph.ts  # Azure Resource Graph queries
│   │   │   ├── exportTemplate.ts # ARM template export
│   │   │   ├── bicep.ts         # Bicep CLI wrapper
│   │   │   ├── rbac.ts          # RBAC role assignments
│   │   │   ├── policy.ts        # Policy assignments
│   │   │   ├── locks.ts         # Resource locks
│   │   │   ├── diagnostics.ts   # Diagnostic settings
│   │   │   ├── gapFixer.ts      # Azure OpenAI integration
│   │   │   └── modularization.ts # Bicep modularization
│   │   ├── lib/                 # Utility libraries
│   │   │   ├── auth.ts          # JWT authentication
│   │   │   ├── credentials.ts   # Azure credentials (OBO)
│   │   │   ├── logger.ts        # Pino logger
│   │   │   ├── moduleMapping.ts # Resource categorization
│   │   │   ├── sessions.ts      # Session management
│   │   │   └── zip.ts           # ZIP creation
│   │   ├── types/               # TypeScript types
│   │   │   └── index.ts
│   │   └── index.ts             # Express app entry point
│   ├── Dockerfile
│   ├── package.json
│   └── tsconfig.json
├── web/                          # React frontend
│   ├── src/
│   │   ├── components/          # React components
│   │   │   ├── Header.tsx
│   │   │   ├── ResourceGroupSelect.tsx
│   │   │   ├── ResourceSelect.tsx
│   │   │   ├── ActionBar.tsx
│   │   │   ├── PreviewTabs.tsx
│   │   │   └── DiagnosticsPanel.tsx
│   │   ├── pages/
│   │   │   └── Home.tsx
│   │   ├── api/
│   │   │   └── client.ts        # API client with auth
│   │   ├── lib/
│   │   │   └── authConfig.ts    # MSAL configuration
│   │   ├── store/
│   │   │   └── appStore.ts      # Zustand state management
│   │   ├── types/
│   │   │   └── index.ts
│   │   └── main.tsx             # React entry point
│   ├── Dockerfile
│   ├── package.json
│   └── vite.config.ts
├── docker-compose.yml
├── package.json                  # Root package.json (workspaces)
└── README.md
```

## Architecture Overview

### Authentication Flow

1. **Frontend (SPA)**:
   - Uses MSAL Browser with PKCE flow
   - Acquires token for `https://management.azure.com/user_impersonation`
   - Sends token in `Authorization: Bearer <token>` header

2. **Backend (API)**:
   - Validates JWT using JWKS from Azure AD
   - Uses On-Behalf-Of (OBO) flow to exchange user token for ARM token
   - Calls Azure Management APIs with user's delegated permissions

### Generation Pipeline

```
User Selection
    ↓
Resource Discovery (Resource Graph)
    ↓
ARM Template Export (batched if >200 resources)
    ↓
[Optional] Gap-Fixer Pre-processing
    ↓
Bicep Decompilation (Bicep CLI)
    ↓
Modularization (by resource category)
    ↓
[Optional] Gap-Fixer Post-processing (per module)
    ↓
RBAC/Policy/Locks/Diagnostics Export
    ↓
Main.bicep + Parameters Generation
    ↓
Session Creation + Preview
    ↓
ZIP Download
```

## Key Components

### Backend Services

#### 1. ResourceGraphService
- Queries Azure Resource Graph
- Lists resource groups and resources
- Handles pagination
- Filters by subscription and resource group

#### 2. ExportTemplateService
- Exports ARM templates via Azure Resource Manager API
- Supports batch export for large resource groups (>200 resources)
- Merges multiple ARM templates
- Deduplicates parameters, variables, and resources

#### 3. BicepService
- Wraps Bicep CLI (`bicep decompile`, `bicep build`, `bicep format`)
- Manages temporary files
- Handles stdout/stderr
- Returns prettified Bicep code

#### 4. ModularizationService
- Categorizes resources by provider/type
- Splits Bicep into modules (networking, compute, storage, etc.)
- Generates main.bicep with module references
- Creates parameters files (.json and .bicepparam)
- Generates deployment README

#### 5. GapFixerService
- Integrates with Azure OpenAI
- Cleans exported ARM templates (removes read-only properties)
- Post-processes Bicep modules
- Parameterizes hard-coded values
- Suggests AzAPI for unsupported properties
- Returns changes and warnings

#### 6. RBAC/Policy/Locks/Diagnostics Services
- Export role assignments (RG + resource scopes)
- Export policy assignments
- Export resource locks
- Export diagnostic settings
- Generate dedicated Bicep modules

### Frontend Components

#### 1. ResourceGroupSelect
- Loads accessible resource groups
- Single-select dropdown
- Shows location metadata

#### 2. ResourceSelect
- Loads resources in selected RG
- Multi-select with "All resources" option
- Shows resource type, SKU badges

#### 3. ActionBar
- Configuration toggles (modularize, RBAC, policy, etc.)
- Generate button (triggers API call)
- Download button (creates ZIP)

#### 4. PreviewTabs
- Tabbed interface for all generated files
- Syntax highlighting (Monaco editor alternative: basic code blocks)
- Sorted: main.bicep first, then modules

#### 5. DiagnosticsPanel
- Shows generation logs
- Color-coded by level (info, warning, error)
- Expandable details

## Configuration

### Backend Environment Variables

```env
# Azure AD
AZURE_TENANT_ID=<tenant-id>
AZURE_CLIENT_ID=<api-app-client-id>
AZURE_CLIENT_SECRET=<api-app-client-secret>
ALLOWED_AUDIENCE=api://<api-app-client-id>

# Azure OpenAI
AZURE_OPENAI_ENDPOINT=https://<resource>.openai.azure.com/
AZURE_OPENAI_API_VERSION=2024-08-01-preview
AZURE_OPENAI_DEPLOYMENT=gpt-4o
AZURE_OPENAI_API_KEY=<key>

# Server
PORT=8080
NODE_ENV=development
LOG_LEVEL=info

# CORS
ALLOWED_ORIGINS=http://localhost:5173
```

### Frontend Environment Variables

```env
VITE_AAD_CLIENT_ID=<spa-app-client-id>
VITE_AAD_TENANT_ID=<tenant-id>
VITE_API_BASE_URL=http://localhost:8080
```

## Development Workflow

### Local Development

1. **Start Backend**:
   ```bash
   cd api
   npm install
   cp .env.local.template .env.local
   # Edit .env.local with your values
   npm run dev
   ```

2. **Start Frontend**:
   ```bash
   cd web
   npm install
   cp .env.local.template .env.local
   # Edit .env.local with your values
   npm run dev
   ```

3. **Access**: Navigate to `http://localhost:5173`

### Docker Development

```bash
# From root directory
npm run docker:up

# Stop
npm run docker:down
```

### Testing

```bash
# Run all tests
npm test

# API tests only
npm test -w api

# Web tests only
npm test -w web

# Watch mode
npm run test:watch -w api
```

## API Reference

### GET /api/healthz
Health check endpoint.

**Response**:
```json
{
  "status": "healthy",
  "timestamp": "2026-01-28T...",
  "service": "azure-bicep-generator-api",
  "version": "1.0.0"
}
```

### GET /api/resourceGroups
List accessible resource groups.

**Headers**: `Authorization: Bearer <token>`

**Response**:
```json
[
  {
    "id": "/subscriptions/.../resourceGroups/my-rg",
    "name": "my-rg",
    "location": "eastus",
    "tags": {}
  }
]
```

### GET /api/resources?rg=<name>
List resources in a resource group.

**Headers**: `Authorization: Bearer <token>`

**Query Parameters**:
- `rg` (required): Resource group name

**Response**:
```json
[
  {
    "id": "/subscriptions/.../resourceGroups/my-rg/providers/Microsoft.Network/virtualNetworks/my-vnet",
    "name": "my-vnet",
    "type": "Microsoft.Network/virtualNetworks",
    "location": "eastus",
    "tags": {},
    "sku": { "name": "Standard" }
  }
]
```

### POST /api/generate
Generate modular Bicep code.

**Headers**: `Authorization: Bearer <token>`

**Request Body**:
```json
{
  "rgName": "my-rg",
  "resourceIds": ["<resource-id-1>", "<resource-id-2>"],
  "includeAllResources": false,
  "modularize": true,
  "includeRbac": true,
  "includePolicy": true,
  "includeLocks": true,
  "includeDiagnostics": true,
  "parameterize": true,
  "runGapFixer": false
}
```

**Response**:
```json
{
  "sessionId": "abc123",
  "files": {
    "main.bicep": "...",
    "modules/networking.bicep": "...",
    "parameters/dev.parameters.json": "..."
  },
  "diagnostics": [
    {
      "level": "info",
      "message": "Found 10 resources to export"
    }
  ]
}
```

### GET /api/download?sessionId=<id>
Download ZIP of generated files.

**Query Parameters**:
- `sessionId` (required): Session ID from /generate

**Response**: `application/zip` binary

## Troubleshooting

### Common Issues

1. **Authentication Failures**
   - Verify app registrations are in the same tenant
   - Check redirect URIs match exactly
   - Ensure API permissions are granted with admin consent
   - Verify token audience matches `ALLOWED_AUDIENCE`

2. **Resource Discovery Issues**
   - User needs `Reader` role on subscription/RG
   - Check that Resource Graph queries are not rate-limited
   - Verify subscription IDs are correct

3. **Bicep Decompilation Errors**
   - Ensure Bicep CLI is installed in Docker image
   - Check that exported ARM template is valid JSON
   - Review stderr output for Bicep warnings

4. **Gap-Fixer Failures**
   - Verify Azure OpenAI endpoint and deployment
   - Check API key and quota limits
   - Review token limits (max 4000 tokens)

5. **Large Resource Groups**
   - Batch export activates for >200 resources
   - May take several minutes
   - Consider filtering to specific resources

## Best Practices

### Security
- Never log tokens or secrets
- Use secure parameters for sensitive values
- Validate all user inputs
- Implement rate limiting
- Use HTTPS in production

### Performance
- Cache Resource Graph results (short TTL)
- Batch ARM exports for large RGs
- Stream ZIP downloads
- Use compression
- Implement request timeouts

### Code Quality
- Type everything with TypeScript
- Write unit tests for services
- Use ESLint and Prettier
- Document public APIs
- Handle errors gracefully

### Deployment
- Use environment-specific configs
- Implement health checks
- Configure logging and monitoring
- Set up CI/CD pipelines
- Use secrets management (Key Vault)

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see LICENSE file for details.
