# Остановка фронтенд-контейнера (Windows / PowerShell).
$ErrorActionPreference = "Stop"

$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

Push-Location $root
try {
    Write-Host "==> Stopping frontend container..."
    docker compose down
    if ($LASTEXITCODE -ne 0) { throw "docker compose down failed" }
}
finally {
    Pop-Location
}
