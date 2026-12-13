# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Сборка Docker-образа приложения (Windows / PowerShell).
param(
    [string]$Image = "zanatiymore:1.0-SNAPSHOT"
)

$ErrorActionPreference = "Stop"

# Корень проекта: deploy/scripts/windows -> ../../.. 
$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path

Push-Location $root
try {
    Write-Host "==> Building Docker image: $Image"
    docker build -t $Image -f deploy/Dockerfile .
    if ($LASTEXITCODE -ne 0) { throw "docker build failed" }
    Write-Host "==> Done: $Image"
}
finally {
    Pop-Location
}
