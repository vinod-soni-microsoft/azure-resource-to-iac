#!/usr/bin/env pwsh
# Health check script - tests if the application is running correctly

Write-Host "🏥 Azure Bicep Generator - Health Check" -ForegroundColor Cyan
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host ""

$apiUrl = "http://localhost:8080"
$webUrl = "http://localhost:5173"

# Check API health
Write-Host "1️⃣  Checking API health..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$apiUrl/api/healthz" -TimeoutSec 5
    if ($response.status -eq "healthy") {
        Write-Host "   ✅ API is healthy" -ForegroundColor Green
        Write-Host "   Service: $($response.service)" -ForegroundColor Gray
        Write-Host "   Version: $($response.version)" -ForegroundColor Gray
    } else {
        Write-Host "   ⚠️  API responded but status is: $($response.status)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "   ❌ API is not responding at $apiUrl" -ForegroundColor Red
    Write-Host "   Make sure the API is running: npm run dev -w api" -ForegroundColor Gray
}

Write-Host ""

# Check Web health
Write-Host "2️⃣  Checking Web frontend..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri $webUrl -TimeoutSec 5 -UseBasicParsing
    if ($response.StatusCode -eq 200) {
        Write-Host "   ✅ Web frontend is serving" -ForegroundColor Green
        Write-Host "   URL: $webUrl" -ForegroundColor Gray
    } else {
        Write-Host "   ⚠️  Web responded with status: $($response.StatusCode)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "   ❌ Web frontend is not responding at $webUrl" -ForegroundColor Red
    Write-Host "   Make sure the Web app is running: npm run dev -w web" -ForegroundColor Gray
}

Write-Host ""

# Check if both are running
if (Test-Path "api/.env.local" -and Test-Path "web/.env.local") {
    Write-Host "3️⃣  Checking configuration..." -ForegroundColor Yellow
    Write-Host "   ✅ Configuration files exist" -ForegroundColor Green
    
    # Check if environment variables look configured
    $apiEnv = Get-Content "api/.env.local" -Raw
    if ($apiEnv -match "00000000-0000-0000") {
        Write-Host "   ⚠️  API configuration contains placeholder values" -ForegroundColor Yellow
        Write-Host "   Edit api/.env.local with your Azure credentials" -ForegroundColor Gray
    } else {
        Write-Host "   ✅ API appears to be configured" -ForegroundColor Green
    }
    
    $webEnv = Get-Content "web/.env.local" -Raw
    if ($webEnv -match "00000000-0000-0000") {
        Write-Host "   ⚠️  Web configuration contains placeholder values" -ForegroundColor Yellow
        Write-Host "   Edit web/.env.local with your client ID" -ForegroundColor Gray
    } else {
        Write-Host "   ✅ Web appears to be configured" -ForegroundColor Green
    }
} else {
    Write-Host "3️⃣  Checking configuration..." -ForegroundColor Yellow
    Write-Host "   ❌ Configuration files missing" -ForegroundColor Red
    Write-Host "   Run: ./setup.ps1" -ForegroundColor Gray
}

Write-Host ""
Write-Host "=" * 39 -ForegroundColor Cyan
Write-Host ""
Write-Host "💡 Troubleshooting:" -ForegroundColor Cyan
Write-Host ""
Write-Host "If services are not running:" -ForegroundColor White
Write-Host "  npm run dev          # Start both API and Web" -ForegroundColor Gray
Write-Host "  npm run dev -w api   # Start API only" -ForegroundColor Gray
Write-Host "  npm run dev -w web   # Start Web only" -ForegroundColor Gray
Write-Host ""
Write-Host "If configuration issues:" -ForegroundColor White
Write-Host "  ./verify.ps1         # Verify configuration" -ForegroundColor Gray
Write-Host "  ./setup.ps1          # Re-run setup" -ForegroundColor Gray
Write-Host ""
Write-Host "For detailed logs:" -ForegroundColor White
Write-Host "  Check the terminal where you ran 'npm run dev'" -ForegroundColor Gray
Write-Host ""
