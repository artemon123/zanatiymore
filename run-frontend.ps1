# Build and run the frontend (Vite + React) locally.
# Backend must be running (run-backend.ps1) and reachable via BACKEND_URL.
# The built bundle is served by `vite preview`; port is set via FRONTEND_PORT (default 8081).
$ErrorActionPreference = "Stop"

$root = $PSScriptRoot
$frontendDir = Join-Path $root "frontend\activity-finder-react"
$frontendPort = if ($env:FRONTEND_PORT) { $env:FRONTEND_PORT } else { "8081" }
$backendUrl = if ($env:BACKEND_URL) { $env:BACKEND_URL } else { "http://localhost:8080" }

# vite.config.ts reads this to proxy /api -> backend (dev and preview servers).
$env:VITE_API_PROXY_TARGET = $backendUrl

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "Node.js is required but not found. Install it from https://nodejs.org"
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    throw "npm is required but not found. Install Node.js from https://nodejs.org"
}

Push-Location $frontendDir
try {
    if (-not (Test-Path "node_modules")) {
        Write-Host "==> Installing frontend dependencies (npm install)..."
        npm install --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw "npm install failed" }
    }

    Write-Host "==> Building frontend (npm run build)..."
    npm run build
    if ($LASTEXITCODE -ne 0) { throw "npm run build failed" }

    Write-Host ""
    Write-Host "==> Frontend ready:"
    Write-Host "    Frontend: http://localhost:$frontendPort"
    Write-Host "    (API proxied to $backendUrl)"
    Write-Host "    Press Ctrl+C to stop."
    Write-Host ""

    npm run preview -- --host --port $frontendPort --strictPort
}
finally {
    Pop-Location
}
