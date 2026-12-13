# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Локальный запуск через Docker Compose (Windows / PowerShell): app + PostgreSQL.
$ErrorActionPreference = "Stop"

$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path

Push-Location $root
try {
    Write-Host "==> Starting app + db via docker compose..."
    docker compose -f deploy/docker-compose.yml up -d --build
    if ($LASTEXITCODE -ne 0) { throw "docker compose up failed" }

    Write-Host ""
    Write-Host "==> Done:"
    Write-Host "    API:      http://localhost:8080/api/v1"
    Write-Host "    Swagger:  http://localhost:8080/swagger-ui.html"
    Write-Host "    Health:   http://localhost:8080/actuator/health"
    Write-Host ""
    Write-Host "    Logs:     docker compose -f deploy/docker-compose.yml logs -f app"
}
finally {
    Pop-Location
}
