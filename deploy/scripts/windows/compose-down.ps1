# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Остановка локального окружения (Windows / PowerShell).
# Параметр -ResetVolume дополнительно удаляет том с данными БД.
param(
    [switch]$ResetVolume
)

$ErrorActionPreference = "Stop"

$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path

Push-Location $root
try {
    if ($ResetVolume) {
        Write-Host "==> Stopping containers AND removing DB volume..."
        docker compose -f deploy/docker-compose.yml down -v
    }
    else {
        Write-Host "==> Stopping containers (DB data kept)..."
        Write-Host "    (to fully reset DB run: .\compose-down.ps1 -ResetVolume)"
        docker compose -f deploy/docker-compose.yml down
    }
    if ($LASTEXITCODE -ne 0) { throw "docker compose down failed" }
}
finally {
    Pop-Location
}
