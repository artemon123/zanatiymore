# Сборка Docker-образа фронтенда (nginx) — Windows / PowerShell.
param(
    [string]$Image = "zanatiymore-frontend:0.1.0"
)

$ErrorActionPreference = "Stop"

$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

Push-Location $root
try {
    Write-Host "==> Building Docker image: $Image"
    docker build -t $Image .
    if ($LASTEXITCODE -ne 0) { throw "docker build failed" }
    Write-Host "==> Done: $Image"
}
finally {
    Pop-Location
}
