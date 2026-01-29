#!/usr/bin/env pwsh
# Verification script for Azure Bicep Generator
# Checks if everything is configured correctly

Write-Host ""
Write-Host "🔍 Azure Bicep Generator - Configuration Verification" -ForegroundColor Cyan
Write-Host "======================================================" -ForegroundColor Cyan
Write-Host ""

$allGood = $true

# Check Node modules
Write-Host "1️⃣  Checking dependencies..." -ForegroundColor Yellow
if (Test-Path "node_modules") {
    Write-Host "   ✅ Root node_modules found" -ForegroundColor Green
} else {
    Write-Host "   ❌ Root node_modules not found. Run: npm install" -ForegroundColor Red
    $allGood = $false
}

if (Test-Path "api/node_modules") {
    Write-Host "   ✅ API node_modules found" -ForegroundColor Green
} else {
    Write-Host "   ❌ API node_modules not found" -ForegroundColor Red
    $allGood = $false
}

if (Test-Path "web/node_modules") {
    Write-Host "   ✅ Web node_modules found" -ForegroundColor Green
} else {
    Write-Host "   ❌ Web node_modules not found" -ForegroundColor Red
    $allGood = $false
}

# Check API configuration
Write-Host ""
Write-Host "2️⃣  Checking API configuration..." -ForegroundColor Yellow
if (Test-Path "api/.env.local") {
    Write-Host "   ✅ api/.env.local exists" -ForegroundColor Green
    
    $envContent = Get-Content "api/.env.local" -Raw
    
    $requiredVars = @(
        "AZURE_TENANT_ID",
        "AZURE_CLIENT_ID",
        "AZURE_CLIENT_SECRET",
        "ALLOWED_AUDIENCE",
        "AZURE_OPENAI_ENDPOINT",
        "AZURE_OPENAI_DEPLOYMENT"
    )
    
    foreach ($var in $requiredVars) {
        if ($envContent -match "$var=.+") {
            $value = ($envContent | Select-String -Pattern "$var=(.+)" | ForEach-Object { $_.Matches.Groups[1].Value }).Trim()
            if ($value -match "^(your-|00000000-0000|<)") {
                Write-Host "   ⚠️  $var needs to be configured" -ForegroundColor Yellow
                $allGood = $false
            } else {
                Write-Host "   ✅ $var is configured" -ForegroundColor Green
            }
        } else {
            Write-Host "   ❌ $var is missing" -ForegroundColor Red
            $allGood = $false
        }
    }
} else {
    Write-Host "   ❌ api/.env.local not found. Run: ./setup.ps1" -ForegroundColor Red
    $allGood = $false
}

# Check Web configuration
Write-Host ""
Write-Host "3️⃣  Checking Web configuration..." -ForegroundColor Yellow
if (Test-Path "web/.env.local") {
    Write-Host "   ✅ web/.env.local exists" -ForegroundColor Green
    
    $envContent = Get-Content "web/.env.local" -Raw
    
    $requiredVars = @(
        "VITE_AAD_CLIENT_ID",
        "VITE_AAD_TENANT_ID",
        "VITE_API_BASE_URL"
    )
    
    foreach ($var in $requiredVars) {
        if ($envContent -match "$var=.+") {
            $value = ($envContent | Select-String -Pattern "$var=(.+)" | ForEach-Object { $_.Matches.Groups[1].Value }).Trim()
            if ($value -match "^(your-|00000000-0000|<)") {
                Write-Host "   ⚠️  $var needs to be configured" -ForegroundColor Yellow
                $allGood = $false
            } else {
                Write-Host "   ✅ $var is configured" -ForegroundColor Green
            }
        } else {
            Write-Host "   ❌ $var is missing" -ForegroundColor Red
            $allGood = $false
        }
    }
} else {
    Write-Host "   ❌ web/.env.local not found. Run: ./setup.ps1" -ForegroundColor Red
    $allGood = $false
}

# Check if can build
Write-Host ""
Write-Host "4️⃣  Checking if project can build..." -ForegroundColor Yellow
try {
    Push-Location api
    Write-Host "   Building API..." -ForegroundColor Gray
    npm run build --silent 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ API builds successfully" -ForegroundColor Green
    } else {
        Write-Host "   ❌ API build failed" -ForegroundColor Red
        $allGood = $false
    }
} catch {
    Write-Host "   ❌ API build failed: $_" -ForegroundColor Red
    $allGood = $false
} finally {
    Pop-Location
}

try {
    Push-Location web
    Write-Host "   Building Web..." -ForegroundColor Gray
    npm run build --silent 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Web builds successfully" -ForegroundColor Green
    } else {
        Write-Host "   ❌ Web build failed" -ForegroundColor Red
        $allGood = $false
    }
} catch {
    Write-Host "   ❌ Web build failed: $_" -ForegroundColor Red
    $allGood = $false
} finally {
    Pop-Location
}

# Summary
Write-Host ""
Write-Host "=" * 54 -ForegroundColor Cyan
if ($allGood) {
    Write-Host "🎉 All checks passed! You're ready to go!" -ForegroundColor Green
    Write-Host ""
    Write-Host "To start the application:" -ForegroundColor Cyan
    Write-Host "  npm run dev" -ForegroundColor White
    Write-Host ""
    Write-Host "Then open: http://localhost:5173" -ForegroundColor Cyan
} else {
    Write-Host "⚠️  Some issues were found. Please fix them before running." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Common fixes:" -ForegroundColor Cyan
    Write-Host "1. Run: ./setup.ps1" -ForegroundColor White
    Write-Host "2. Edit api/.env.local with your Azure credentials" -ForegroundColor White
    Write-Host "3. Edit web/.env.local with your SPA client ID" -ForegroundColor White
    Write-Host "4. See QUICK_START.md for Azure AD setup" -ForegroundColor White
}
Write-Host ""
