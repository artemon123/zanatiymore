# Локальный запуск фронтенда (nginx) через Docker Compose.
# Бэкенд должен быть поднят отдельно (run-backend.ps1) и доступен по BACKEND_URL.
$ErrorActionPreference = "Stop"

$root = $PSScriptRoot
$frontendPort = if ($env:FRONTEND_PORT) { $env:FRONTEND_PORT } else { "8081" }
$backendUrl = if ($env:BACKEND_URL) { $env:BACKEND_URL } else { "http://host.docker.internal:8080" }
$env:FRONTEND_PORT = $frontendPort
$env:BACKEND_URL = $backendUrl

Push-Location $root
try {
    Write-Host "==> Starting frontend (nginx) via docker compose..."
    docker compose -f frontend/docker-compose.yml up -d --build
    if ($LASTEXITCODE -ne 0) { throw "docker compose up failed" }

    Write-Host ""
    Write-Host "==> Frontend ready:"
    Write-Host "    Frontend: http://localhost:$frontendPort"
    Write-Host "    (API proxied to $backendUrl)"
    Write-Host ""
    Write-Host "    Logs: docker compose -f frontend/docker-compose.yml logs -f frontend"
}
finally {
    Pop-Location
}
