# Локальный запуск dev-сервера Vite (Windows / PowerShell).
$ErrorActionPreference = "Stop"

$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

Push-Location $root
try {
    if (-not (Test-Path "node_modules")) {
        Write-Host "==> Installing dependencies..."
        npm install
        if ($LASTEXITCODE -ne 0) { throw "npm install failed" }
    }

    Write-Host "==> Starting Vite dev server at http://localhost:5173"
    Write-Host "    (API proxied to $env:VITE_DEV_PROXY_TARGET)"
    npm run dev
    if ($LASTEXITCODE -ne 0) { throw "npm run dev failed" }
}
finally {
    Pop-Location
}
