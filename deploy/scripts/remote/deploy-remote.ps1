# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Деплой Zanatiymore на удалённую ВМ через SSH + Docker Compose (Windows / PowerShell).
#
# Что делает:
#   1. Собирает Docker-образ локально.
#   2. Сохраняет образ в tar и передаёт на ВМ (scp).
#   3. Загружает образ на ВМ (docker load).
#   4. Загружает docker-compose.remote.yml и генерирует .env (секреты).
#   5. Запускает контейнеры на ВМ (docker compose up -d).
#
# Требования на ВМ: установлены Docker + Docker Compose v2, доступ по SSH.
#
# Пример:
#   .\deploy-remote.ps1 -VmHost "deployer@203.0.113.10" -SshKey "$env:USERPROFILE\.ssh\id_rsa"

param(
    [Parameter(Mandatory = $true)]
    [string]$VmHost,                                  # например user@1.2.3.4

    [string]$SshKey = "",                             # путь к SSH-ключу (пусто = ключ по умолчанию)

    [string]$RemoteDir = "zanatiymore",               # папка на ВМ (относительно $HOME)

    [string]$Image = "zanatiymore:1.0-SNAPSHOT",      # имя/тег образа

    [int]$AppPort = 8080,                             # порт приложения на ВМ

    [switch]$SkipBuild,                               # не пересобирать образ локально
    [switch]$RecreateEnv                              # пересоздать .env (сбросит пароль БД/JWT)
)

$ErrorActionPreference = "Stop"

$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path

function New-RandomString([int]$Length = 48) {
    $chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'.ToCharArray()
    $bytes = New-Object byte[] $Length
    [System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
    $sb = New-Object System.Text.StringBuilder
    for ($i = 0; $i -lt $Length; $i++) {
        [void]$sb.Append($chars[$bytes[$i] % $chars.Length])
    }
    $sb.ToString()
}

function Ssh-Exec([string]$Command) {
    $args = @()
    if ($SshKey) { $args += '-i'; $args += $SshKey }
    $args += $VmHost
    $args += $Command
    Write-Host "    [ssh] $Command"
    & ssh @args
    if ($LASTEXITCODE -ne 0) { throw "ssh command failed: $Command" }
}

function Ssh-Exists([string]$Path) {
    $args = @()
    if ($SshKey) { $args += '-i'; $args += $SshKey }
    $args += $VmHost
    $args += "test -f $Path"
    & ssh @args *> $null
    return ($LASTEXITCODE -eq 0)
}

function Scp-Copy([string]$Src, [string]$Dst) {
    $args = @()
    if ($SshKey) { $args += '-i'; $args += $SshKey }
    $args += $Src
    $args += "${VmHost}:$Dst"
    Write-Host "    [scp] $Src -> $Dst"
    & scp @args
    if ($LASTEXITCODE -ne 0) { throw "scp failed: $Src -> $Dst" }
}

# ---------- 1. Сборка образа ----------
if (-not $SkipBuild) {
    Write-Host "==> Building image $Image ..."
    Push-Location $root
    try {
        docker build -t $Image -f deploy/Dockerfile .
        if ($LASTEXITCODE -ne 0) { throw "docker build failed" }
    }
    finally {
        Pop-Location
    }
}

# ---------- 2. Сохранение образа в tar ----------
$tar = Join-Path $env:TEMP "zanatiymore-image.tar"
Write-Host "==> Saving image to $tar ..."
docker save -o $tar $Image
if ($LASTEXITCODE -ne 0) { throw "docker save failed" }

# ---------- 3. Передача образа на ВМ ----------
Write-Host "==> Uploading image to VM ..."
Scp-Copy $tar "/tmp/zanatiymore-image.tar"

# ---------- 4. Загрузка образа на ВМ ----------
Write-Host "==> Loading image on VM ..."
Ssh-Exec "docker load -i /tmp/zanatiymore-image.tar"
Ssh-Exec "rm -f /tmp/zanatiymore-image.tar"

# ---------- 5. Подготовка каталога на ВМ ----------
Write-Host "==> Preparing remote directory $RemoteDir ..."
Ssh-Exec "mkdir -p $RemoteDir"

# ---------- 6. Загрузка compose-файла ----------
Write-Host "==> Uploading docker-compose.remote.yml ..."
Scp-Copy (Join-Path $root "deploy\docker-compose.remote.yml") "$RemoteDir/docker-compose.remote.yml"

# ---------- 7. Генерация .env (если нужно) ----------
if ($RecreateEnv -or -not (Ssh-Exists "$RemoteDir/.env")) {
    Write-Host "==> Generating .env ..."
    $envContent = @"
POSTGRES_DB=zanatiymore
POSTGRES_USER=zanatiymore
POSTGRES_PASSWORD=$(New-RandomString 24)
JWT_SECRET=$(New-RandomString 48)
CORS_ORIGINS=*
APP_IMAGE=$Image
APP_PORT=$AppPort
"@
    $envTemp = Join-Path $env:TEMP "zanatiymore.env"
    Set-Content -Path $envTemp -Value $envContent -Encoding ascii
    Scp-Copy $envTemp "$RemoteDir/.env"
    Remove-Item $envTemp -Force
}
else {
    Write-Host "==> .env already exists on VM (keeping it). Use -RecreateEnv to regenerate."
}

# ---------- 8. Запуск на ВМ ----------
Write-Host "==> Starting containers on VM ..."
Ssh-Exec "cd $RemoteDir && docker compose --env-file .env -f docker-compose.remote.yml up -d"

# ---------- 9. Статус ----------
Write-Host "==> Checking status ..."
Ssh-Exec "cd $RemoteDir && docker compose -f docker-compose.remote.yml ps"

Remove-Item $tar -Force -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "==> Deployed!"
Write-Host "    API:      http://${VmHost}:${AppPort}/api/v1"
Write-Host "    Swagger:  http://${VmHost}:${AppPort}/swagger-ui.html"
Write-Host ""
Write-Host "    Secrets (DB password / JWT) are stored in $RemoteDir/.env on the VM."
Write-Host "    Logs: ssh ${VmHost} 'cd $RemoteDir && docker compose -f docker-compose.remote.yml logs -f app'"
