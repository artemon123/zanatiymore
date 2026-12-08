# Продакшен-сборка статики в frontend/dist (Windows / PowerShell).
$ErrorActionPreference = "Stop"

$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

Push-Location $root
try {
    Write-Host "==> Installing dependencies (npm ci)..."
    npm ci
    if ($LASTEXITCODE -ne 0) { throw "npm ci failed" }

    Write-Host "==> Building production bundle..."
    npm run build
    if ($LASTEXITCODE -ne 0) { throw "npm run build failed" }

    Write-Host "==> Done: frontend/dist"
}
finally {
    Pop-Location
}
