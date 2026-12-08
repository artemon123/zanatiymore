# Локальный запуск бэкенда (PostgreSQL + Spring Boot) через Docker Compose.
# Порт на хосте задаётся переменной окружения APP_PORT (по умолчанию 8080).
$ErrorActionPreference = "Stop"

$root = $PSScriptRoot
$appPort = if ($env:APP_PORT) { $env:APP_PORT } else { "8080" }
$env:APP_PORT = $appPort

Push-Location $root
try {
    Write-Host "==> Starting backend (db + app) via docker compose..."
    docker compose -f deploy/docker-compose.yml up -d --build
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
        Write-Warning "Backend is not healthy yet (timeout 120s). Check logs: docker compose -f deploy/docker-compose.yml logs -f app"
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
