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
    $compose = @('compose', '-f', 'deploy/docker-compose.yml')
    $config = docker @compose config --format json | ConvertFrom-Json
    if ($LASTEXITCODE -ne 0 -or !$config.name) { throw "Invalid Docker Compose configuration." }
    $image = if ($config.services.app.image) { $config.services.app.image } else { "$($config.name)-app" }
    $localImage = docker image ls --quiet $image
    if ($LASTEXITCODE -ne 0) { throw "Cannot inspect local Docker images." }

    $localJar = $false
    if ($localImage -and ($env:JAVA_HOME -or (Get-Command java -ErrorAction SilentlyContinue))) {
        Write-Host "==> Building fresh JAR with the local Gradle cache..."
        & .\gradlew.bat --offline localBootJar
        if ($LASTEXITCODE -eq 0 -and (Test-Path -LiteralPath 'build/local/app.jar' -PathType Leaf)) {
            $compose += @('-f', 'deploy/docker-compose.local-jar.yml')
            docker @compose config --quiet
            if ($LASTEXITCODE -ne 0) { throw "Invalid local JAR configuration." }
            $localJar = $true
            Write-Host "==> Using local runtime image $image with build/local/app.jar"
        }
    }
    if (!$localJar) {
        Write-Host "==> Local runtime or offline build unavailable. Building with Docker..."
        docker @compose build app
        if ($LASTEXITCODE -ne 0) { throw "Backend build failed; existing containers were left in place." }
    }

    if ($ReplaceContainers) {
        Write-Host "==> Removing previous app and db containers (keeping PostgreSQL data)..."
        docker @compose rm --stop --force app db
        if ($LASTEXITCODE -ne 0) { throw "Could not remove previous app and db containers." }
    }
    docker @compose up -d --no-build db app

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
