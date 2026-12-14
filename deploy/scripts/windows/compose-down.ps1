# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Остановка локального окружения (Windows / PowerShell).
# Параметр -ResetVolume удаляет тома PostgreSQL, фотографий и ключей MinIO.
param(
    [switch]$ResetVolume
)

$ErrorActionPreference = "Stop"

$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path

Push-Location $root
try {
    if ($ResetVolume) {
        Write-Host "==> Removing containers, database, photos and MinIO keys..."
        docker compose -f deploy/docker-compose.yml down -v
    }
    else {
        Write-Host "==> Stopping containers and keeping database and photos..."
        docker compose -f deploy/docker-compose.yml down
    }
    if ($LASTEXITCODE -ne 0) { throw "docker compose down failed" }
}
finally {
    Pop-Location
}
