# Azure Modular IaC Generator

> **Enterprise Infrastructure as Code Platform** - Reverse-engineer your Azure resources into production-ready, modular Bicep or Terraform code with AI-powered optimization.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)
![IaC](https://img.shields.io/badge/IaC-Bicep%20%7C%20Terraform-blueviolet)

## 📋 Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Architecture](#architecture)
- [Technologies Used](#technologies-used)
- [Prerequisites](#prerequisites)
- [Installation & Setup](#installation--setup)
- [Configuration](#configuration)
- [Usage Guide](#usage-guide)
- [Project Structure](#project-structure)
- [Troubleshooting](#troubleshooting)
- [FAQ](#faq)

---

## 🎯 Overview

**Azure Modular IaC Generator** is a professional web application that automatically converts your existing Azure resources into clean, modular Infrastructure as Code (IaC) in your preferred format - **Bicep** or **Terraform**. It eliminates the manual effort of writing IaC from scratch by scanning your Azure subscriptions, exporting ARM templates, and generating production-ready modules with complete governance configurations.

### What Problem Does It Solve?

- **Manual IaC Creation**: Writing Bicep or Terraform code from scratch for existing resources is time-consuming and error-prone
- **Multi-Format Support**: Teams using different IaC tools can now generate code in their preferred format
- **Governance Gaps**: Manually documenting RBAC, policies, locks, and diagnostics is tedious
- **Code Quality**: Generated ARM templates often contain unnecessary properties and poor structure
- **Learning Curve**: New teams struggle to understand proper IaC patterns and best practices

### What You Get

✅ **Dual IaC Support** - Generate either Bicep or Terraform code based on your preference  
✅ **Terraform Import Files** - Automatically generate import blocks and scripts for managing existing resources  
✅ **Modular Structure** - Separate files for each resource type, easy to maintain  
✅ **Complete Governance** - RBAC assignments, Azure Policies, resource locks included  
✅ **AI Optimization** - Azure OpenAI automatically cleans and improves generated code  
✅ **Production Ready** - Proper parameterization, naming conventions, and best practices  
✅ **Instant Download** - ZIP package with all modules, parameters, and deployment scripts

---

## ✨ Key Features

### 🚀 Core Capabilities

1. **Resource Discovery**
   - Connect to your Azure subscriptions using Azure AD authentication
   - Browse all resource groups across multiple subscriptions
   - Select specific resources or export entire resource groups

2. **Intelligent Code Generation**
   - **Dual IaC Support**: Choose between Bicep or Terraform output format
   - Export ARM templates from Azure Resource Manager
   - Convert to Bicep (using Azure CLI) or Terraform (using custom converter)
   - **Terraform Import Generation**: Automatically create import blocks and scripts to manage existing Azure resources
   - Split monolithic files into modular, maintainable components
   - Auto-generate parameters/variables with proper descriptions and constraints

3. **Governance Integration**
   - **RBAC**: Captures role assignments at all scope levels (subscription, resource group, resource)
   - **Policies**: Exports Azure Policy assignments and their parameters
   - **Locks**: Includes CanNotDelete and ReadOnly resource locks
   - **Diagnostics**: Captures diagnostic settings (logs, metrics, destinations)

4. **AI-Powered Gap Fixer** ⚡
   - Uses **Azure OpenAI GPT-4o** to analyze generated code
   - Supports both Bicep and Terraform optimization
   - Removes read-only properties (id, provisioningState, etc.)
   - Parameterizes hard-coded values automatically
   - Converts secrets to secure parameters with Key Vault references
   - Updates API versions to current stable releases
   - Fixes invalid or circular dependencies

5. **Professional UI**
   - Modern, enterprise-grade React interface
   - IaC format selector (Bicep/Terraform)
   - Real-time code preview with syntax highlighting
   - Responsive design for desktop and mobile
   - Smooth animations and professional styling

---

## 🏗️ Architecture

The solution follows a modern **full-stack monorepo architecture** with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────────┐
│                    USER BROWSER                              │
│  ┌───────────────────────────────────────────────────────┐  │
│  │         React Frontend (Port 5173)                     │  │
│  │  - MSAL Authentication                                 │  │
│  │  - IaC Type Selection (Bicep/Terraform)               │  │
│  │  - Chakra UI Components                                │  │
│  │  - Zustand State Management                            │  │
│  └────────────────┬──────────────────────────────────────┘  │
└───────────────────┼─────────────────────────────────────────┘
                    │ HTTPS (JWT Token)
                    ▼
┌─────────────────────────────────────────────────────────────┐
│              Node.js Backend (Port 8080)                     │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  Express.js API Server                                 │  │
│  │  - JWT Token Validation                                │  │
│  │  - Rate Limiting & Security                            │  │
│  │  - Logging (Pino)                                      │  │
│  └──────┬──────────────────────────────────────────┬─────┘  │
│         │                                           │         │
│  ┌──────▼─────────┐                     ┌──────────▼──────┐ │
│  │ Azure Services  │                     │ Azure OpenAI    │ │
│  │ - Resource Graph│                     │ - GPT-4o Model  │ │
│  │ - ARM Templates │                     │ - Code Analysis │ │
│  │ - RBAC API      │                     │ - Optimization  │ │
│  │ - Policy API    │                     └─────────────────┘ │
│  │ - Monitor API   │                                          │
│  └────────────────┘                                          │
└─────────────────────────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│          Azure CLI / Bicep CLI / Terraform Converter         │
│  - ARM Template Export                                       │
│  - Bicep Decompilation (Azure CLI)                           │
│  - Terraform Conversion (Custom)                             │
│  - Module Generation                                         │
└─────────────────────────────────────────────────────────────┘
```

### Component Breakdown

#### **Frontend (React + TypeScript)**
- **Purpose**: User interface for selecting resources and viewing generated code
- **Port**: 5173 (Vite dev server)
- **Key Libraries**:
  - `@azure/msal-react` - Azure AD authentication
  - `@chakra-ui/react` - UI component library
  - `zustand` - State management
  - `axios` - HTTP client
  - `react-syntax-highlighter` - Code preview

#### **Backend (Node.js + Express + TypeScript)**
- **Purpose**: API server that orchestrates Azure operations
- **Port**: 8080
- **Key Libraries**:
  - `express` - Web framework
  - `@azure/arm-*` - Azure SDK packages
  - `@azure/identity` - Azure authentication
  - `@azure/openai` - AI integration
  - `jsonwebtoken` + `jwks-rsa` - JWT validation
  - `pino` - Structured logging

#### **Azure Integration**
- **Resource Graph**: Query and discover Azure resources
- **ARM Template Export**: Export existing resource configurations
- **RBAC API**: Retrieve role assignments
- **Policy API**: Export policy assignments
- **Diagnostics API**: Capture monitoring settings
- **Azure OpenAI**: AI-powered code optimization

---

## 🛠️ Technologies Used

### Frontend Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| **React** | 18.2.0 | UI framework for building interactive components |
| **TypeScript** | 5.3.3 | Type-safe JavaScript for better code quality |
| **Vite** | 5.0.11 | Fast build tool and dev server |
| **Chakra UI** | 2.8.2 | Professional component library with themes |
| **MSAL React** | 2.0.9 | Microsoft Authentication Library for Azure AD |
| **Zustand** | 4.4.7 | Lightweight state management |
| **Axios** | 1.6.5 | HTTP client for API calls |
| **React Icons** | 4.12.0 | Icon library (Feather Icons) |

### Backend Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| **Node.js** | ≥18.0.0 | JavaScript runtime environment |
| **Express** | 4.18.2 | Web application framework |
| **TypeScript** | 5.3.3 | Type-safe server-side code |
| **Pino** | 8.17.2 | High-performance structured logging |
| **Azure SDK** | Latest | Official Azure client libraries |
| **Azure OpenAI** | 1.0.0-beta.8 | AI-powered code optimization |
| **JWT + JWKS** | Latest | Token-based authentication |
| **Helmet** | 7.1.0 | Security middleware (HTTP headers) |

### Azure Services

| Service | Purpose |
|---------|---------|
| **Azure AD** | User authentication and authorization |
| **Azure Resource Graph** | Fast resource discovery across subscriptions |
| **Azure Resource Manager** | ARM template export and resource management |
| **Azure RBAC** | Role assignment retrieval |
| **Azure Policy** | Policy assignment export |
| **Azure Monitor** | Diagnostic settings capture |
| **Azure OpenAI** | GPT-4o model for code analysis and optimization |

### Development Tools

| Tool | Purpose |
|------|---------|
| **Azure CLI** | ARM template export and Bicep operations |
| **Bicep CLI** | Decompile ARM to Bicep, validate syntax |
| **tsx** | TypeScript execution for hot-reload development |
| **ESLint** | Code linting and quality checks |
| **Prettier** | Code formatting (optional) |

---

## 📦 Prerequisites

Before setting up the application, ensure you have the following installed and configured:

### 1. **Required Software**

```bash
# Node.js (v18 or higher)
node --version  # Should show v18.x.x or higher
npm --version   # Should show v9.x.x or higher

# Azure CLI (latest version)
az --version    # Should show azure-cli 2.x.x or higher

# Bicep CLI (comes with Azure CLI or install separately)
az bicep version  # Should show Bicep CLI version 0.x.x
```

**Installation Links:**
- Node.js: https://nodejs.org/ (download LTS version)
- Azure CLI: https://learn.microsoft.com/en-us/cli/azure/install-azure-cli
- Bicep CLI: Already included with Azure CLI 2.20+

### 2. **Azure Account & Permissions**

- **Azure Subscription**: Active Azure subscription with resources
- **Required Permissions**:
  - `Reader` role on target resource groups/subscriptions
  - `Authorization/roleAssignments/read` for RBAC export
  - `Microsoft.PolicyInsights/policyStates/read` for policy export
  - `Microsoft.Insights/diagnosticSettings/read` for diagnostics
- **Azure AD Permissions**: Ability to create app registrations (or ask your admin)

### 3. **Azure OpenAI (Optional but Recommended)**

If you want to use the AI Gap-Fixer feature:
- **Azure OpenAI Resource**: Deployed with GPT-4o model
- **Authentication**: Ensure `disableLocalAuth` is set to `false` OR use Azure CLI authentication
- **Deployment Name**: Note your deployment name (default: `gpt-4o`)

---

## 🚀 Installation & Setup

Follow these steps to set up the application in your local environment:

### Step 1: Clone the Repository

```bash
# Navigate to your projects folder
cd C:\Projects  # (Windows) or ~/projects (Mac/Linux)

# Clone or extract the project
# If you have it as a ZIP, extract to a folder named 'azure-bicep-generator'
```

### Step 2: Install Dependencies

```bash
# Navigate to project root
cd azure-bicep-generator

# Install backend dependencies
cd api
npm install

# Install frontend dependencies
cd ../web
npm install

# Return to root
cd ..
```

**Expected Output:** You should see successful installation messages for both frontend and backend.

### Step 3: Azure CLI Login

```bash
# Login to your Azure account
az login

# Verify you're logged in
az account show

# (Optional) Set default subscription
az account set --subscription "YOUR_SUBSCRIPTION_ID"
```

### Step 4: Create Azure AD App Registrations

You need to create **TWO** Azure AD app registrations: one for the frontend (SPA) and one for the backend API.

#### 4a. Create Backend API App Registration

```bash
# Open Azure Portal
# Navigate to: Azure Active Directory > App registrations > New registration

Name: Azure Bicep Generator API
Supported account types: Single tenant
Redirect URI: Leave blank (we'll add later)

# After creation, note down:
# - Application (client) ID
# - Directory (tenant) ID

# Go to "Expose an API" tab:
Application ID URI: api://YOUR_API_CLIENT_ID
Add a scope:
  Scope name: user_impersonation
  Who can consent: Admins and users
  Display name: Access Azure Bicep Generator API
  Description: Allows the app to access the API on behalf of the user
```

#### 4b. Create Frontend SPA App Registration

```bash
# Navigate to: Azure Active Directory > App registrations > New registration

Name: Azure Bicep Generator Web
Supported account types: Single tenant
Redirect URI:
  Platform: Single-page application (SPA)
  URI: http://localhost:5173

# After creation, note down:
# - Application (client) ID

# Go to "API permissions" tab:
Add a permission > My APIs > Select "Azure Bicep Generator API"
Select: user_impersonation
Add permissions

# Also add Microsoft Graph permissions:
Add a permission > Microsoft APIs > Microsoft Graph > Delegated permissions
Select: User.Read
Add permissions

# Grant admin consent (click "Grant admin consent" button)
```

---

## ⚙️ Configuration

### Backend Configuration (`api/.env.local`)

Create a file named `.env.local` in the `api` folder:

```bash
cd api
```

Create `api/.env.local` with the following content:

```env
# Azure AD Configuration
AZURE_TENANT_ID=YOUR_TENANT_ID_HERE
AZURE_CLIENT_ID=YOUR_API_CLIENT_ID_HERE
AZURE_CLIENT_SECRET=                    # Leave empty for Azure CLI auth
ALLOWED_AUDIENCE=api://YOUR_API_CLIENT_ID_HERE

# Server Configuration
PORT=8080
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:5173

# Azure OpenAI Configuration (Optional - for AI Gap-Fixer)
AZURE_OPENAI_ENDPOINT=https://your-openai-resource.openai.azure.com/
AZURE_OPENAI_DEPLOYMENT=gpt-4o
AZURE_OPENAI_API_VERSION=2024-02-15-preview
# Note: Uses Azure CLI authentication, no API key needed
```

**How to get values:**
- `AZURE_TENANT_ID`: From Azure AD > Overview > Tenant ID
- `AZURE_CLIENT_ID`: API App Registration > Overview > Application (client) ID
- `ALLOWED_AUDIENCE`: Should be `api://` followed by your API client ID
- `AZURE_OPENAI_ENDPOINT`: Your Azure OpenAI resource > Keys and Endpoint > Endpoint
- `AZURE_OPENAI_DEPLOYMENT`: Your deployment name in Azure OpenAI Studio

### Frontend Configuration (`web/.env.local`)

Create a file named `.env.local` in the `web` folder:

```bash
cd ../web
```

Create `web/.env.local` with the following content:

```env
# Azure AD Configuration
VITE_AAD_CLIENT_ID=YOUR_SPA_CLIENT_ID_HERE
VITE_AAD_TENANT_ID=YOUR_TENANT_ID_HERE
VITE_AAD_REDIRECT_URI=http://localhost:5173

# API Configuration
VITE_API_BASE_URL=http://localhost:8080/api
```

**How to get values:**
- `VITE_AAD_CLIENT_ID`: SPA App Registration > Overview > Application (client) ID
- `VITE_AAD_TENANT_ID`: Same tenant ID as backend
- Other values: Use as shown above for local development

---

## 🎮 Usage Guide

### Starting the Application

#### Option 1: Run Both Servers Separately (Recommended)

**Terminal 1 - Backend:**
```bash
cd C:\Projects\azure-bicep-generator\api
npm run dev
```

You should see:
```
Server running on port 8080
Environment: development
```

**Terminal 2 - Frontend:**
```bash
cd C:\Projects\azure-bicep-generator\web
npm run dev
```

You should see:
```
VITE v5.4.21  ready in 1512 ms
➜  Local:   http://localhost:5173/
```

#### Option 2: Quick Start Script (Future Enhancement)

```bash
# From project root
npm run start
```

### Step-by-Step Workflow

#### 1️⃣ **Access the Application**

Open your browser and navigate to:
```
http://localhost:5173
```

You'll see the professional landing page with feature cards.

#### 2️⃣ **Sign In with Microsoft**

1. Click the **"Sign in with Microsoft"** button
2. Enter your Azure AD credentials
3. Grant consent if prompted
4. You'll be redirected back to the application dashboard

#### 3️⃣ **Select Resource Group**

1. Click the **"Resource Group"** dropdown
2. Wait for the list to load (queries all subscriptions)
3. Select your target resource group
4. The resources will load automatically

#### 4️⃣ **Select Resources (Optional)**

- **Option A: Export All Resources**
  - Leave all checkboxes unchecked
  - The system will export the entire resource group

- **Option B: Select Specific Resources**
  - Check the boxes next to specific resources
  - Only selected resources will be generated

#### 5️⃣ **Configure Generation Options**

In the **"Generation Configuration"** section:

**Select IaC Format:**
- **Bicep**: Native Azure IaC language
- **Terraform**: Multi-cloud IaC tool

Toggle the options:

| Option | Description | Recommended |
|--------|-------------|-------------|
| **IaC Type** | Choose Bicep or Terraform | Your preference |
| **Modularize** | Split code into separate modules per resource type | ✅ Yes |
| **Include RBAC** | Export role assignments | ✅ Yes |
| **Include Policy** | Export policy assignments | ✅ Yes |
| **Include Locks** | Export resource locks | ✅ Yes |
| **Include Diagnostics** | Export diagnostic settings | ✅ Yes |
| **Parameterize** | Create parameters/variables file with values | ✅ Yes |
| **AI Gap-Fixer** ⚡ | Use Azure OpenAI to optimize code | ⚠️ Optional |

**Note about AI Gap-Fixer:**
- Requires Azure OpenAI configuration
- Takes longer to generate (adds 10-30 seconds)
- Significantly improves code quality for both Bicep and Terraform
- Uses Azure CLI authentication

#### 6️⃣ **Generate IaC Code**

1. Select your preferred IaC format (Bicep or Terraform)
2. Click the **"Generate"** button
3. Wait for the generation to complete (typically 5-15 seconds)
4. Watch the real-time progress in the diagnostics panel
5. Preview the generated code in the tabs below

#### 7️⃣ **Review Generated Code**

Switch between tabs to review:
- **Main File**: The main orchestration file (main.bicep or main.tf)
- **ARM Template**: Original exported ARM template (for reference)
- **Parameters/Variables**: Parameter/variable file with actual values
- **Imports** (Terraform only): Import blocks and scripts for existing resources

**What to Look For:**
- ✅ No hard-coded values (everything parameterized)
- ✅ Proper module structure
- ✅ Clean, readable code
- ✅ No read-only properties
- ✅ **Terraform:** Import files generated for managing existing resources
- ✅ Correct API versions

#### 8️⃣ **Download ZIP Package**

1. Click the **"Download ZIP"** button
2. A ZIP file will be downloaded: `bicep-{resourceGroupName}-{timestamp}.zip`
3. Extract the ZIP to see the complete project structure

### Understanding the Downloaded ZIP

```
bicep-{resourceGroupName}-{timestamp}.zip
│
├── main.bicep                    # Main orchestration file
├── main.bicepparam               # Parameters with actual values
├── README.md                     # Deployment instructions
├── deploy.sh                     # Linux/Mac deployment script
├── deploy.ps1                    # Windows deployment script
│
├── modules/                      # Resource modules
│   ├── cognitiveServices.bicep   # Cognitive Services resources
│   ├── communication.bicep       # Communication Services resources
│   └── ...                       # Other resource types
│
├── rbac/                         # RBAC configurations
│   ├── resourceGroup.bicep       # RG-level role assignments
│   ├── cognitiveServices.bicep   # Resource-level assignments
│   └── ...
│
├── policy/                       # Policy configurations
│   └── assignments.bicep         # Policy assignments
│
├── locks/                        # Resource locks
│   └── locks.bicep               # Lock definitions
│
└── diagnostics/                  # Diagnostic settings
    └── settings.bicep            # Monitoring configurations
```

### Deploying the Generated Code

#### Option 1: Azure CLI (Recommended for Testing)

```bash
# Navigate to extracted folder
cd bicep-{resourceGroupName}-{timestamp}

# Login to Azure (if not already)
az login

# Set subscription
az account set --subscription "YOUR_SUBSCRIPTION_ID"

# Validate the deployment (dry-run)
az deployment group validate \
  --resource-group YOUR_RESOURCE_GROUP \
  --template-file main.bicep \
  --parameters main.bicepparam

# Deploy to Azure
az deployment group create \
  --resource-group YOUR_RESOURCE_GROUP \
  --template-file main.bicep \
  --parameters main.bicepparam \
  --mode Incremental

# Watch deployment progress
az deployment group show \
  --resource-group YOUR_RESOURCE_GROUP \
  --name main
```

#### Option 2: PowerShell Script (Windows)

```powershell
# Run the provided script
.\deploy.ps1

# Follow the prompts
```

#### Option 3: Bash Script (Linux/Mac)

```bash
# Make executable
chmod +x deploy.sh

# Run the script
./deploy.sh

# Follow the prompts
```

#### Option 4: Azure DevOps Pipeline

```yaml
# Add to your azure-pipelines.yml
steps:
  - task: AzureCLI@2
    inputs:
      azureSubscription: 'YOUR_SERVICE_CONNECTION'
      scriptType: 'bash'
      scriptLocation: 'inlineScript'
      inlineScript: |
        az deployment group create \
          --resource-group $(resourceGroupName) \
          --template-file main.bicep \
          --parameters main.bicepparam
```

#### Option 5: GitHub Actions

```yaml
# Add to your .github/workflows/deploy.yml
- name: Deploy Bicep
  uses: azure/arm-deploy@v1
  with:
    subscriptionId: ${{ secrets.AZURE_SUBSCRIPTION_ID }}
    resourceGroupName: ${{ secrets.AZURE_RG }}
    template: ./main.bicep
    parameters: ./main.bicepparam
```

---

## � Terraform Import Feature

When generating Terraform code, the tool automatically creates files to help you **import existing Azure resources** into Terraform state.

### What Gets Generated

1. **`imports.tf`** - Terraform 1.5+ import blocks (recommended)
2. **`scripts/import.sh`** - Bash script for Linux/Mac
3. **`scripts/import.ps1`** - PowerShell script for Windows

### Quick Start: Import Existing Resources

#### Method 1: Terraform 1.5+ (Recommended)

```bash
# 1. Initialize Terraform
terraform init

# 2. Let Terraform import resources automatically
terraform plan -generate-config-out=imported.tf

# 3. Apply to complete import
terraform apply

# 4. Verify resources are in state
terraform state list
```

#### Method 2: Legacy Import (Terraform < 1.5)

```bash
# Linux/Mac
chmod +x scripts/import.sh
./scripts/import.sh

# Windows
.\scripts\import.ps1

# Verify
terraform state list
```

### Use Cases

**1. Manage Existing Resources**
- You have resources deployed manually or via Azure Portal
- Want to start managing them with Terraform
- Import brings them under Terraform management

**2. Migrate from ARM/Bicep to Terraform**
- Generate Terraform code from existing resources
- Import resources into Terraform state
- Continue managing with Terraform

**3. Disaster Recovery**
- Lost Terraform state file but resources still exist
- Regenerate code and re-import resources
- Restore state management

### Example Workflow

```bash
# 1. Generate Terraform from Azure (via UI)
# Download the generated ZIP file

# 2. Extract and navigate
unzip terraform-export.zip
cd terraform-export

# 3. Initialize
terraform init

# 4. Import existing resources (Terraform 1.5+)
terraform plan -generate-config-out=imported.tf
terraform apply

# 5. Make changes to .tf files as needed
terraform plan
terraform apply
```

For detailed information, see [**TERRAFORM_IMPORT_GUIDE.md**](TERRAFORM_IMPORT_GUIDE.md).

---

## �📁 Project Structure

```
azure-bicep-generator/
│
├── api/                          # Backend Node.js application
│   ├── src/
│   │   ├── config.ts             # Configuration loader
│   │   ├── index.ts              # Express app entry point
│   │   │
│   │   ├── lib/                  # Shared utilities
│   │   │   ├── auth.ts           # JWT authentication middleware
│   │   │   └── logger.ts         # Pino logger configuration
│   │   │
│   │   ├── routes/               # API endpoints
│   │   │   ├── healthz.ts        # Health check endpoint
│   │   │   ├── resourceGroups.ts # List resource groups
│   │   │   ├── resources.ts      # List resources in RG
│   │   │   ├── generate.ts       # Main Bicep generation endpoint
│   │   │   └── download.ts       # ZIP download endpoint
│   │   │
│   │   ├── services/             # Business logic
│   │   │   ├── resourceGraph.ts  # Azure Resource Graph queries
│   │   │   ├── exportTemplate.ts # ARM template export
│   │   │   ├── bicepGenerator.ts # Bicep code generation
│   │   │   ├── rbac.ts           # RBAC retrieval
│   │   │   ├── policy.ts         # Policy retrieval
│   │   │   ├── lock.ts           # Lock retrieval
│   │   │   ├── diagnostics.ts    # Diagnostics retrieval
│   │   │   └── gapFixer.ts       # Azure OpenAI integration
│   │   │
│   │   └── types/                # TypeScript type definitions
│   │       └── index.ts
│   │
│   ├── .env.local.template       # Environment template
│   ├── package.json              # Backend dependencies
│   └── tsconfig.json             # TypeScript configuration
│
├── web/                          # Frontend React application
│   ├── src/
│   │   ├── main.tsx              # React app entry point
│   │   ├── App.tsx               # Root component with MSAL
│   │   │
│   │   ├── api/                  # API client
│   │   │   └── client.ts         # Axios HTTP client
│   │   │
│   │   ├── components/           # React components
│   │   │   ├── Header.tsx        # Top navigation bar
│   │   │   ├── ResourceGroupSelect.tsx
│   │   │   ├── ResourceSelect.tsx
│   │   │   ├── ActionBar.tsx     # Generation options & buttons
│   │   │   ├── PreviewTabs.tsx   # Code preview tabs
│   │   │   └── DiagnosticsPanel.tsx
│   │   │
│   │   ├── pages/                # Page components
│   │   │   └── Home.tsx          # Main dashboard page
│   │   │
│   │   ├── lib/                  # Frontend utilities
│   │   │   └── authConfig.ts     # MSAL configuration
│   │   │
│   │   ├── store/                # State management
│   │   │   └── appStore.ts       # Zustand store
│   │   │
│   │   └── types/                # TypeScript types
│   │       └── index.ts
│   │
│   ├── .env.local.template       # Environment template
│   ├── package.json              # Frontend dependencies
│   ├── tsconfig.json             # TypeScript configuration
│   ├── vite.config.ts            # Vite build configuration
│   └── index.html                # HTML entry point
│
├── README.md                     # This file
└── .gitignore                    # Git ignore rules
```

---

## 🔧 Troubleshooting

### Common Issues and Solutions

#### 1. **Cannot Start Backend Server**

**Symptom:** Error when running `npm run dev` in api folder

**Possible Causes & Solutions:**

```bash
# Issue: Port 8080 already in use
# Solution: Kill the process using port 8080
# Windows:
Get-Process -Id (Get-NetTCPConnection -LocalPort 8080).OwningProcess | Stop-Process -Force

# Mac/Linux:
lsof -ti:8080 | xargs kill -9

# Issue: Missing dependencies
# Solution: Reinstall dependencies
cd api
rm -rf node_modules
npm install

# Issue: TypeScript compilation errors
# Solution: Check your .env.local file exists and has correct values
cat .env.local
```

#### 2. **Frontend Won't Start**

**Symptom:** Vite dev server fails to start

**Solution:**
```bash
# Check port 5173 availability
netstat -ano | findstr :5173  # Windows
lsof -i :5173                 # Mac/Linux

# Clear cache and reinstall
cd web
rm -rf node_modules .vite
npm install
npm run dev
```

#### 3. **Authentication Fails**

**Symptom:** Login loop or "Invalid token" error

**Solutions:**

a) **Check App Registration Settings:**
```bash
# Verify redirect URI in Azure Portal
Azure AD > App registrations > Your SPA App > Authentication
Redirect URIs should include: http://localhost:5173

# Verify API permissions are granted
Azure AD > App registrations > Your SPA App > API permissions
Should show "user_impersonation" with green checkmark
```

b) **Check Environment Variables:**
```bash
# Frontend .env.local
VITE_AAD_CLIENT_ID=        # Must match SPA app client ID
VITE_AAD_TENANT_ID=        # Must match your tenant ID

# Backend .env.local
AZURE_TENANT_ID=           # Must match your tenant ID
ALLOWED_AUDIENCE=api://... # Must start with api://
```

c) **Clear Browser Cache:**
```bash
# In browser, open DevTools (F12)
# Go to Application > Storage > Clear site data
# Or use incognito/private mode
```

#### 4. **Resource Groups Not Loading**

**Symptom:** Dropdown is empty or shows loading forever

**Solutions:**

a) **Check Azure CLI Login:**
```bash
# Verify you're logged in
az account show

# If not logged in
az login

# Check you have access to subscriptions
az account list --output table
```

b) **Check Backend Logs:**
```bash
# Look for errors in backend terminal
# Common errors:
# - "Unauthorized" → Azure CLI not logged in
# - "Forbidden" → Insufficient permissions
# - "Network error" → Backend not running
```

c) **Verify Permissions:**
```bash
# You need at least Reader role
az role assignment list --assignee YOUR_EMAIL --output table
```

#### 5. **AI Gap-Fixer Not Working**

**Symptom:** "Gap-fixer failed" warning in downloaded files

**Solutions:**

a) **Check Azure OpenAI Configuration:**
```bash
# In api/.env.local, verify:
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
AZURE_OPENAI_DEPLOYMENT=gpt-4o  # Must match your deployment name
AZURE_OPENAI_API_VERSION=2024-02-15-preview
```

b) **Verify Azure CLI Has Access:**
```bash
# Test Azure CLI can access OpenAI
az cognitiveservices account show \
  --name your-openai-resource \
  --resource-group your-rg

# If error: Grant yourself "Cognitive Services User" role
```

c) **Check Deployment Name:**
```bash
# List deployments in Azure OpenAI Studio
# Or via CLI:
az cognitiveservices account deployment list \
  --name your-openai-resource \
  --resource-group your-rg
```

d) **Disable If Not Needed:**
```bash
# In the UI, uncheck "AI Gap-Fixer" option
# Generation will still work without AI optimization
```

#### 6. **Bicep Decompilation Fails**

**Symptom:** Error: "Bicep not found" or decompilation errors

**Solutions:**

a) **Install/Update Bicep:**
```bash
# Install via Azure CLI
az bicep install

# Upgrade to latest version
az bicep upgrade

# Verify installation
az bicep version
```

b) **Check PATH Environment Variable:**
```bash
# Windows: Add to PATH
C:\Users\YOUR_USERNAME\.azure\bin

# Mac/Linux: Add to ~/.bashrc or ~/.zshrc
export PATH=$PATH:~/.azure/bin
```

c) **Manual Bicep Installation:**
```bash
# Visit: https://github.com/Azure/bicep/releases
# Download bicep.exe (Windows) or bicep (Mac/Linux)
# Place in a folder in your PATH
```

#### 7. **ZIP Download Fails**

**Symptom:** "Download failed" error or empty ZIP

**Solutions:**

a) **Check Temp Directory Permissions:**
```bash
# Windows: Ensure C:\Users\USERNAME\AppData\Local\Temp is writable
# Mac/Linux: Ensure /tmp is writable

# Test:
# Windows:
echo "test" > $env:TEMP\test.txt

# Mac/Linux:
echo "test" > /tmp/test.txt
```

b) **Check Disk Space:**
```bash
# Windows:
Get-PSDrive

# Mac/Linux:
df -h
```

c) **Restart Backend Server:**
```bash
# Stop and restart the backend
# This clears any cached file handles
```

#### 8. **Backend Logs Show Errors**

**Common Error Messages:**

```bash
# Error: "AZURE_TENANT_ID is required"
# Solution: Check api/.env.local exists and has correct values

# Error: "Failed to validate token"
# Solution: Check ALLOWED_AUDIENCE matches api:// + client ID

# Error: "Cannot find module"
# Solution: Run 'npm install' in api folder

# Error: "Port 8080 already in use"
# Solution: Kill the process using port 8080 (see Issue #1)

# Error: "Azure CLI not found"
# Solution: Install Azure CLI and login with 'az login'
```

---

## ❓ FAQ (Frequently Asked Questions)

### General Questions

**Q: Is this free to use?**
A: Yes, the tool itself is free. However, you need:
- Azure subscription (may incur costs for existing resources)
- Azure OpenAI (optional, costs ~$0.01-0.10 per generation with AI Gap-Fixer)

**Q: Does this work with Azure Government or Azure China?**
A: Yes, but you need to update the Azure AD authority URLs in the MSAL configuration to point to the correct cloud environment.

**Q: Can I use this in production?**
A: Yes! The generated Bicep code is production-ready. However:
- Always review generated code before deploying
- Test in a non-production environment first
- Consider adding your own validation/approval process

**Q: Does it support all Azure resource types?**
A: Yes, it supports any resource that can be exported via ARM templates. Some resource types may require manual adjustments.

**Q: Can I customize the generated code?**
A: Absolutely! The generated code is yours to modify. Common customizations:
- Add more parameters
- Split/merge modules differently
- Add custom logic or conditionals
- Integrate with your existing IaC patterns

### Technical Questions

**Q: Why do I need two Azure AD app registrations?**
A: One for the frontend (SPA - no secrets) and one for the backend API (validates tokens). This follows Microsoft's recommended security pattern.

**Q: Can I run this on a different port?**
A: Yes:
- Backend: Change `PORT` in `api/.env.local`
- Frontend: Change port in `web/vite.config.ts` and update redirect URI in Azure AD

**Q: Does this support multi-tenant Azure AD?**
A: Currently designed for single-tenant. Multi-tenant support requires changes to MSAL configuration.

**Q: How does the AI Gap-Fixer work?**
A: It sends the ARM template and Bicep code to Azure OpenAI GPT-4o with specific prompts to:
- Identify and remove read-only properties
- Parameterize hard-coded values
- Fix dependencies and references
- Update API versions
- Optimize structure

**Q: Is my data sent to OpenAI?**
A: Only if you enable AI Gap-Fixer. Data is sent to YOUR Azure OpenAI resource (not OpenAI.com), which is within your Azure boundary and complies with Microsoft's data residency.

**Q: Can I disable AI Gap-Fixer permanently?**
A: Yes, simply don't configure the Azure OpenAI settings in `api/.env.local`, or uncheck the option in the UI.

**Q: Why use Azure CLI authentication instead of API keys?**
A: Azure CLI authentication is more secure:
- No secrets stored in environment files
- Uses your existing Azure permissions
- Token automatically refreshes
- Better audit trail

### Usage Questions

**Q: How long does generation take?**
A: Typically:
- Without AI Gap-Fixer: 5-15 seconds
- With AI Gap-Fixer: 20-45 seconds
- Depends on resource count and complexity

**Q: Can I generate code for multiple resource groups at once?**
A: Not directly in the UI, but you can:
- Generate one resource group at a time
- Merge the downloaded ZIPs manually
- Or modify the backend code to support batch processing

**Q: What if my resource group has 100+ resources?**
A: The tool handles large resource groups, but:
- Generation may take longer
- Consider selecting specific resources
- Generated ZIP may be large (10-50 MB)

**Q: Can I schedule automated exports?**
A: Not built-in, but you can:
- Use the backend API directly from scripts
- Create a scheduled task/cron job
- Integrate with Azure DevOps or GitHub Actions

**Q: Does it capture resource dependencies?**
A: Yes, through:
- ARM template dependencies
- Explicit `dependsOn` in Bicep
- AI Gap-Fixer identifies and fixes circular dependencies

### Deployment Questions

**Q: Can I deploy to a different resource group?**
A: Yes, simply change the `--resource-group` parameter when deploying. Note:
- Resource names might conflict if they need to be globally unique
- Some resources (like Key Vault) may be soft-deleted and need recovery

**Q: What if deployment fails?**
A: Common reasons:
- Name conflicts (resource names must be unique)
- Quota limits exceeded
- Insufficient permissions
- Missing dependencies (deploy dependencies first)

**Q: Can I use this for disaster recovery?**
A: Partially. It captures:
- Resource configurations ✅
- RBAC and policies ✅
- Diagnostics settings ✅

But NOT:
- Data inside resources ❌
- Secrets and keys ❌
- Network routing tables ❌

For DR, combine with:
- Azure Backup
- Azure Site Recovery
- Data export tools

**Q: How do I update existing resources?**
A: Deploy with `--mode Complete` instead of `Incremental`:
```bash
az deployment group create \
  --mode Complete \
  --template-file main.bicep \
  --parameters main.bicepparam
```
⚠️ Warning: `Complete` mode deletes resources not in the template!

---

## � GPT Model Usage in Azure Modular IaC Generator

**Short Answer:** GPT is **NOT used** for generating Bicep or Terraform code. It's **only used** for two optional features: **AI Gap-Fixer** and **AI Security Deep Analysis**.

---

### 🔍 Where GPT is Used

#### 1. AI Gap-Fixer Service ([gapFixer.ts](api/src/services/gapFixer.ts))

**Model:** GPT-4o (Azure OpenAI)  
**When:** Only when user enables "AI Gap-Fixer" checkbox  
**Purpose:** Optimize and clean up **already generated** IaC code

**What it does:**
- ✅ Removes read-only properties (id, provisioningState, etc.)
- ✅ Parameterizes hard-coded values (names, locations, SKUs)
- ✅ Converts secrets to secure parameters with Key Vault references
- ✅ Fixes invalid resource references and circular dependencies
- ✅ Updates API versions to current stable versions
- ✅ Applies best practices (naming conventions, tagging)

**Methods:**
- `fixBicepCode()` - Optimizes Bicep modules
- `fixARMTemplate()` - Cleans ARM templates before conversion
- `fixTerraformCode()` - Optimizes Terraform modules

---

#### 2. AI Security Deep Analysis ([securityAssessment.ts](api/src/services/securityAssessment.ts))

**Model:** GPT-4o (Azure OpenAI)  
**When:** Only when user enables "Security Assessment" checkbox AND only for main/primary files  
**Purpose:** Supplement rule-based security scanning with AI-powered analysis

**What it does:**
- 🔒 Analyzes code against CIS Azure Benchmarks
- 🔒 Checks OWASP Cloud Security guidelines
- 🔒 Validates Azure Well-Architected Framework security pillar
- 🔒 Identifies industry best practice violations

**Note:** This is **supplementary** - the primary security scanning uses **rule-based pattern matching** (no AI).

---

### 🚫 Where GPT is NOT Used

#### Code Generation - 100% Deterministic

**1. Bicep Generation:**
- Uses **Azure CLI** `az bicep decompile` command
- Converts ARM templates to Bicep using Microsoft's official tool
- ❌ No AI involved

**2. Terraform Generation:**
- Uses **custom ARM-to-Terraform converter** ([terraform.ts](api/src/services/terraform.ts))
- Deterministic mapping of ARM resource types to Terraform resources
- Property conversion using predefined type mappings
- ❌ No AI involved

**3. Modularization:**
- Uses **regex pattern matching** to split resources by category
- Deterministic categorization logic
- ❌ No AI involved

**4. Security Scanning (Primary):**
- Uses **rule-based pattern matching** (regex)
- Checks for specific patterns like `publicNetworkAccess = 'Enabled'`
- 15+ predefined security rules per IaC type
- ❌ No AI involved

---

### ⚙️ Configuration

Azure OpenAI is configured via environment variables in `api/.env.local`:

```env
AZURE_OPENAI_ENDPOINT=https://your-openai.openai.azure.com/
AZURE_OPENAI_DEPLOYMENT=gpt-4o
AZURE_OPENAI_API_VERSION=2024-08-01-preview
```

**Authentication:** Uses `AzureCliCredential` - automatically authenticates with your Azure CLI login

---

### 📊 Summary Table

| Feature | Uses AI? | What Happens |
|---------|----------|--------------|
| **Bicep Generation** | ❌ No | Azure CLI decompile |
| **Terraform Generation** | ❌ No | Custom converter with type mapping |
| **Modularization** | ❌ No | Regex-based resource splitting |
| **Security Scanning** | ⚠️ Mostly No | Rule-based patterns + optional AI deep scan |
| **AI Gap-Fixer** | ✅ Yes (Optional) | GPT-4o optimizes generated code |

**Key Point:** The core functionality (generation, conversion, modularization, security) works **without any AI**. GPT is only used for **optional enhancement features** that improve code quality.

---

## �🤝 Contributing

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request with detailed description

---

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

## 🆘 Support

Having issues? Try these resources:

1. **Check Troubleshooting Section**: Most common issues are covered above
2. **Check Backend Logs**: Detailed error messages appear in the backend terminal
3. **Check Browser Console**: Frontend errors appear in DevTools (F12)
4. **Azure CLI Issues**: Run `az --version` and `az login --debug` for detailed errors
5. **GitHub Issues**: Create an issue with:
   - Error message (sanitize any secrets!)
   - Steps to reproduce
   - Screenshots if relevant
   - Backend/frontend logs

---

## 🎉 Success!

If you've made it this far and everything is working, congratulations! 🎊

You now have a powerful tool to:
- ✅ Reverse-engineer any Azure resource into Bicep
- ✅ Export complete governance configurations
- ✅ Generate production-ready IaC
- ✅ Leverage AI to optimize your code
- ✅ Accelerate your Azure automation journey

**Happy coding!** 🚀

---

**Last Updated:** January 2026  
**Version:** 1.0.0  
**Author:** Enterprise IaC Team
