# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Run the backend, then serve the frontend in the foreground.
param([string]$YandexMapsApiKey = $env:VITE_YANDEX_MAPS_API_KEY)
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$appPort = if ($env:APP_PORT) { $env:APP_PORT } else { "8080" }
$frontendPort = if ($env:FRONTEND_PORT) { $env:FRONTEND_PORT } else { "8081" }
if ($appPort -eq $frontendPort) { throw "APP_PORT and FRONTEND_PORT must be different." }


if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) { throw "Install Node.js with npm first." }
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw "Install Docker Desktop first." }
docker info --format '{{.ServerVersion}}' | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Start Docker Desktop and try again." }

Write-Host "============================================================"
Write-Host "  Zanatiymore: starting backend, then frontend"
Write-Host "============================================================"
Write-Host ""

# Keep frontend credentials out of Gradle and Docker child processes.
$previousKey = $env:VITE_YANDEX_MAPS_API_KEY
try {
    $env:VITE_YANDEX_MAPS_API_KEY = $null
    & (Join-Path $root "run-backend.ps1") -ReplaceContainers
    & (Join-Path $root "run-frontend.ps1") -YandexMapsApiKey $YandexMapsApiKey
}
finally {
    $env:VITE_YANDEX_MAPS_API_KEY = $previousKey
}
