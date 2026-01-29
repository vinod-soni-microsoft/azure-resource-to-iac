#!/bin/bash
# Setup script for Azure Bicep Generator (Linux/Mac)
# This script helps you configure the project quickly

echo "🚀 Azure Bicep Generator - Setup Script"
echo "======================================="
echo ""

# Check prerequisites
echo "📋 Checking prerequisites..."

# Check Node.js
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    echo "✅ Node.js version: $NODE_VERSION"
    
    MAJOR_VERSION=$(echo $NODE_VERSION | sed 's/v\([0-9]*\).*/\1/')
    if [ "$MAJOR_VERSION" -lt 20 ]; then
        echo "⚠️  Warning: Node.js 20 or higher is recommended"
    fi
else
    echo "❌ Node.js not found. Please install Node.js 20 or higher"
    exit 1
fi

# Check npm
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm --version)
    echo "✅ npm version: $NPM_VERSION"
else
    echo "❌ npm not found"
    exit 1
fi

# Check Azure CLI (optional)
if command -v az &> /dev/null; then
    AZ_VERSION=$(az version --output tsv 2>/dev/null | grep azure-cli | awk '{print $2}')
    echo "✅ Azure CLI version: $AZ_VERSION"
else
    echo "⚠️  Azure CLI not found (optional, but recommended)"
fi

echo ""
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed"
echo ""

# Setup API configuration
echo "⚙️  Setting up API configuration..."
if [ -f "api/.env.local" ]; then
    echo "⚠️  api/.env.local already exists. Skipping..."
else
    cp "api/.env.local.template" "api/.env.local"
    echo "✅ Created api/.env.local from template"
    echo "⚠️  Please edit api/.env.local with your Azure credentials"
fi

# Setup Web configuration
echo "⚙️  Setting up Web configuration..."
if [ -f "web/.env.local" ]; then
    echo "⚠️  web/.env.local already exists. Skipping..."
else
    cp "web/.env.local.template" "web/.env.local"
    echo "✅ Created web/.env.local from template"
    echo "⚠️  Please edit web/.env.local with your Azure AD client ID"
fi

# Make scripts executable
chmod +x setup.sh 2>/dev/null

echo ""
echo "✅ Setup complete!"
echo ""
echo "📝 Next steps:"
echo "1. Follow QUICK_START.md to set up Azure AD app registrations"
echo "2. Edit api/.env.local with your Azure credentials"
echo "3. Edit web/.env.local with your SPA client ID"
echo "4. Run 'npm run dev' to start the application"
echo ""
echo "📚 Documentation:"
echo "- QUICK_START.md - Get started in 5 minutes"
echo "- README.md - Full documentation"
echo "- DEVELOPMENT.md - Architecture and API reference"
echo "- DEPLOYMENT.md - Production deployment guide"
echo ""
echo "🎉 Happy coding!"
