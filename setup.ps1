#!/usr/bin/env pwsh
# Setup script for Azure Bicep Generator
# This script helps you configure the project quickly

Write-Host "🚀 Azure Bicep Generator - Setup Script" -ForegroundColor Cyan
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host ""

# Check prerequisites
Write-Host "📋 Checking prerequisites..." -ForegroundColor Yellow

# Check Node.js
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js version: $nodeVersion" -ForegroundColor Green
    
    $majorVersion = [int]($nodeVersion -replace 'v(\d+)\..*', '$1')
    if ($majorVersion -lt 20) {
        Write-Host "⚠️  Warning: Node.js 20 or higher is recommended" -ForegroundColor Yellow
    }
} catch {
    Write-Host "❌ Node.js not found. Please install Node.js 20 or higher" -ForegroundColor Red
    exit 1
}

# Check npm
try {
    $npmVersion = npm --version
    Write-Host "✅ npm version: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ npm not found" -ForegroundColor Red
    exit 1
}

# Check Azure CLI (optional)
try {
    $azVersion = az version --output tsv 2>$null | ConvertFrom-Json
    Write-Host "✅ Azure CLI version: $($azVersion.'azure-cli')" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Azure CLI not found (optional, but recommended)" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "📦 Installing dependencies..." -ForegroundColor Yellow
npm install

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to install dependencies" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Dependencies installed" -ForegroundColor Green
Write-Host ""

# Setup API configuration
Write-Host "⚙️  Setting up API configuration..." -ForegroundColor Yellow
if (Test-Path "api/.env.local") {
    Write-Host "⚠️  api/.env.local already exists. Skipping..." -ForegroundColor Yellow
} else {
    Copy-Item "api/.env.local.template" "api/.env.local"
    Write-Host "✅ Created api/.env.local from template" -ForegroundColor Green
    Write-Host "⚠️  Please edit api/.env.local with your Azure credentials" -ForegroundColor Yellow
}

# Setup Web configuration
Write-Host "⚙️  Setting up Web configuration..." -ForegroundColor Yellow
if (Test-Path "web/.env.local") {
    Write-Host "⚠️  web/.env.local already exists. Skipping..." -ForegroundColor Yellow
} else {
    Copy-Item "web/.env.local.template" "web/.env.local"
    Write-Host "✅ Created web/.env.local from template" -ForegroundColor Green
    Write-Host "⚠️  Please edit web/.env.local with your Azure AD client ID" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "✅ Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "📝 Next steps:" -ForegroundColor Cyan
Write-Host "1. Follow QUICK_START.md to set up Azure AD app registrations"
Write-Host "2. Edit api/.env.local with your Azure credentials"
Write-Host "3. Edit web/.env.local with your SPA client ID"
Write-Host "4. Run 'npm run dev' to start the application"
Write-Host ""
Write-Host "📚 Documentation:" -ForegroundColor Cyan
Write-Host "- QUICK_START.md - Get started in 5 minutes"
Write-Host "- README.md - Full documentation"
Write-Host "- DEVELOPMENT.md - Architecture and API reference"
Write-Host "- DEPLOYMENT.md - Production deployment guide"
Write-Host ""
Write-Host "🎉 Happy coding!" -ForegroundColor Green
