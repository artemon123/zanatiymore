# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Build and run the frontend (Vite + React) locally.
# Backend must be running (run-backend.ps1) and reachable via BACKEND_URL.
# The built bundle is served by `vite preview`; port is set via FRONTEND_PORT (default 8081).
param([string]$YandexMapsApiKey = $env:VITE_YANDEX_MAPS_API_KEY)
$ErrorActionPreference = "Stop"

$root = $PSScriptRoot
$frontendDir = Join-Path $root "frontend\activity-finder-react"
$frontendPort = if ($env:FRONTEND_PORT) { $env:FRONTEND_PORT } else { "8081" }
$appPort = if ($env:APP_PORT) { $env:APP_PORT } else { "8080" }
$backendUrl = if ($env:BACKEND_URL) { $env:BACKEND_URL } else { "http://127.0.0.1:$appPort" }

# vite.config.ts reads this to proxy /api -> backend (dev and preview servers).
$env:VITE_API_PROXY_TARGET = $backendUrl

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "Node.js is required but not found. Install it from https://nodejs.org"
}
if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
    throw "npm is required but not found. Install Node.js from https://nodejs.org"
}

$previousKey = $env:VITE_YANDEX_MAPS_API_KEY
Push-Location $frontendDir
try {
    $env:VITE_YANDEX_MAPS_API_KEY = $null
    if ($YandexMapsApiKey -match '^\s*(github_pat_|gh[pousr]_)') {
        Write-Warning "Yandex Maps: GitHub token rejected. Checking local Vite settings."
    } elseif (-not [string]::IsNullOrWhiteSpace($YandexMapsApiKey)) {
        $env:VITE_YANDEX_MAPS_API_KEY = $YandexMapsApiKey.Trim()
    }
    if (-not (Test-Path "node_modules/.bin/vite.cmd")) {
        Write-Host "==> Installing frontend dependencies (npm install)..."
        npm.cmd install --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw "npm install failed" }
    }

    Write-Host "==> Building frontend (npm run build)..."
    npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw "npm run build failed" }

    Write-Host ""
    Write-Host "==> Starting frontend:"
    Write-Host "    Frontend: http://localhost:$frontendPort"
    Write-Host "    (API proxied to $backendUrl)"
    Write-Host "    Press Ctrl+C to stop."
    Write-Host ""

    npm.cmd run preview -- --host 127.0.0.1 --port $frontendPort --strictPort
    if ($LASTEXITCODE -ne 0) { throw "Vite preview failed. Check FRONTEND_PORT." }
}
finally {
    $env:VITE_YANDEX_MAPS_API_KEY = $previousKey
    Pop-Location
}
