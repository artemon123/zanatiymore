# Run the frontend (nginx) via Docker Compose.
# Backend must be running (run-backend.ps1) and reachable via BACKEND_URL.
$ErrorActionPreference = "Stop"

$root = $PSScriptRoot
$frontendPort = if ($env:FRONTEND_PORT) { $env:FRONTEND_PORT } else { "8081" }
$backendUrl = if ($env:BACKEND_URL) { $env:BACKEND_URL } else { "http://host.docker.internal:8080" }
$env:FRONTEND_PORT = $frontendPort
$env:BACKEND_URL = $backendUrl

if (-not $env:VITE_YANDEX_MAPS_API_KEY) {
    Write-Warning "VITE_YANDEX_MAPS_API_KEY is not set - the map will not work. Get a key at developer.tech.yandex.ru and set the variable before running."
}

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
