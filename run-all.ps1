# Запуск бэкенда, затем фронтенда (по очереди).
$ErrorActionPreference = "Stop"

$root = $PSScriptRoot
$appPort = if ($env:APP_PORT) { $env:APP_PORT } else { "8080" }
$frontendPort = if ($env:FRONTEND_PORT) { $env:FRONTEND_PORT } else { "8081" }

Write-Host "============================================================"
Write-Host "  Zanatiymore: запуск бэкенда, затем фронтенда"
Write-Host "============================================================"
Write-Host ""

& (Join-Path $root "run-backend.ps1")
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

& (Join-Path $root "run-frontend.ps1")
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ""
Write-Host "==> Всё запущено:"
Write-Host "    Frontend: http://localhost:$frontendPort"
Write-Host "    API:      http://localhost:$appPort/api/v1"
Write-Host "    Swagger:  http://localhost:$appPort/swagger-ui.html"
