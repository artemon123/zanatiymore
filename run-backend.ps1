# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Run the backend via Docker Compose. LOCAL_MEDIA accepts auto, file or minio.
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
    $mode = if ($env:LOCAL_MEDIA) { $env:LOCAL_MEDIA } else { 'auto' }
    if ($mode -notin @('auto','file','minio')) { throw 'LOCAL_MEDIA must be auto, file or minio.' }
    if ($mode -eq 'auto') {
        $mode = 'file'
        $oldVolume = "$($config.name)_minio-data"
        $volumes = docker volume ls --format '{{.Name}}'
        if ($LASTEXITCODE -ne 0) { throw 'Cannot check existing photo volumes.' }
        if ($volumes -contains $oldVolume) {
            # A failed pull can leave an empty volume. Never switch away from existing objects.
            docker compose -f deploy/docker-compose.yml pull --policy missing db
            if ($LASTEXITCODE -ne 0) { throw 'Cannot prepare PostgreSQL image for volume check.' }
            docker run --rm --pull=never --network none --read-only --mount "type=volume,source=$oldVolume,target=/previous,readonly" --entrypoint /bin/sh $config.services.db.image -ec 'files=$(ls -A /previous); test ${#files} -eq 0 || exit 42'
            if ($LASTEXITCODE -eq 42) { $mode = 'minio' }
            elseif ($LASTEXITCODE -ne 0) { throw 'Cannot inspect the existing MinIO volume.' }
        }
    }
    if ($mode -eq 'minio') {
        $compose += @('-f','deploy/docker-compose.minio.yml')
        $config = docker @compose config --format json | ConvertFrom-Json
        if ($LASTEXITCODE -ne 0 -or !$config.name) { throw 'Invalid MinIO Compose configuration.' }
    }
    Write-Host "==> Local photo storage: $mode"
    # Check all runtime images before Compose is allowed to replace a container.
    $dependencies = @('db','media-init')
    if ($mode -eq 'minio') { $dependencies += @('media-keys','minio') }
    docker @compose pull --policy missing @dependencies
    if ($LASTEXITCODE -ne 0) { throw "Failed to fetch $mode dependencies. Existing containers and volumes were left in place." }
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

    $up = @('up','-d','--no-build','--pull','never')
    if ($ReplaceContainers -or $localJar) { $up += '--force-recreate' }
    docker @compose @up app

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
