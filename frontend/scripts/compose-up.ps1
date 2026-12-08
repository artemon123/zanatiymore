# Запуск фронтенда через Docker Compose (Windows / PowerShell).
# Бэкенд должен быть поднят отдельно и доступен по BACKEND_URL.
$ErrorActionPreference = "Stop"

$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

Push-Location $root
try {
    Write-Host "==> Starting frontend (nginx) via docker compose..."
    docker compose up -d --build
    if ($LASTEXITCODE -ne 0) { throw "docker compose up failed" }

    $port = if ($env:FRONTEND_PORT) { $env:FRONTEND_PORT } else { "8081" }
    Write-Host ""
    Write-Host "==> Done:"
    Write-Host "    Frontend: http://localhost:$port"
    Write-Host "    (API proxied to $env:BACKEND_URL)"
    Write-Host ""
    Write-Host "    Logs: docker compose logs -f frontend"
}
finally {
    Pop-Location
}
