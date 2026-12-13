# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Run the backend (PostgreSQL + Spring Boot) via Docker Compose.
# Host port is set via APP_PORT env var (default 8080).
param([switch]$ReplaceContainers)
$ErrorActionPreference = "Stop"

$root = $PSScriptRoot
$appPort = if ($env:APP_PORT) { $env:APP_PORT } else { "8080" }
$env:APP_PORT = $appPort

Push-Location $root
try {
    Write-Host "==> Starting backend (db + app) via docker compose..."
    if ($ReplaceContainers) {
        docker compose -f deploy/docker-compose.yml build app
        if ($LASTEXITCODE -ne 0) { throw "Backend build failed; existing containers were left in place." }

        Write-Host "==> Removing previous app and db containers (keeping PostgreSQL data)..."
        docker compose -f deploy/docker-compose.yml rm --stop --force app db
        if ($LASTEXITCODE -ne 0) { throw "Could not remove previous app and db containers." }
        docker compose -f deploy/docker-compose.yml up -d --no-build db app
    } else {
        docker compose -f deploy/docker-compose.yml up -d --build
    }
    if ($LASTEXITCODE -ne 0) { throw "docker compose up failed" }

    Write-Host "==> Waiting for backend health..."
    $healthy = $false
    for ($i = 0; $i -lt 60; $i++) {
        try {
            $resp = Invoke-WebRequest -Uri "http://localhost:$appPort/actuator/health" -UseBasicParsing -TimeoutSec 2
            if ($resp.StatusCode -eq 200) { $healthy = $true; break }
        } catch { }
        Start-Sleep -Seconds 2
    }
    if (-not $healthy) {
        throw "Backend did not become healthy. Check logs: docker compose -f deploy/docker-compose.yml logs -f app"
    }

    Write-Host ""
    Write-Host "==> Backend ready:"
    Write-Host "    API:     http://localhost:$appPort/api/v1"
    Write-Host "    Swagger: http://localhost:$appPort/swagger-ui.html"
    Write-Host "    Health:  http://localhost:$appPort/actuator/health"
}
finally {
    Pop-Location
}
