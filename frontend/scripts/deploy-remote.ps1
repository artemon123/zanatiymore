# Деплой фронтенда на удалённую ВМ через SSH + Docker (Windows / PowerShell).
#
# Пример:
#   .\scripts\deploy-remote.ps1 -VmHost "deployer@203.0.113.10" -SshKey "$env:USERPROFILE\.ssh\id_rsa" -BackendUrl "http://127.0.0.1:8080"

param(
    [Parameter(Mandatory = $true)]
    [string]$VmHost,

    [string]$SshKey = "",

    [string]$Image = "zanatiymore-frontend:0.1.0",

    [string]$ContainerName = "zanatiymore-frontend",

    [int]$FrontendPort = 8081,

    [string]$BackendUrl = "http://127.0.0.1:8080",

    [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"

$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

function Ssh-Exec([string]$Command) {
    $args = @()
    if ($SshKey) { $args += '-i'; $args += $SshKey }
    $args += $VmHost
    $args += $Command
    Write-Host "    [ssh] $Command"
    & ssh @args
    if ($LASTEXITCODE -ne 0) { throw "ssh command failed: $Command" }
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

if (-not $SkipBuild) {
    Write-Host "==> Building image $Image ..."
    Push-Location $root
    try {
        docker build -t $Image .
        if ($LASTEXITCODE -ne 0) { throw "docker build failed" }
    }
    finally {
        Pop-Location
    }
}

$tar = Join-Path $env:TEMP "zanatiymore-frontend.tar"
Write-Host "==> Saving image..."
docker save -o $tar $Image
if ($LASTEXITCODE -ne 0) { throw "docker save failed" }

Write-Host "==> Uploading image to VM..."
Scp-Copy $tar "/tmp/zanatiymore-frontend.tar"

Write-Host "==> Loading and starting container on VM..."
Ssh-Exec "docker load -i /tmp/zanatiymore-frontend.tar && rm -f /tmp/zanatiymore-frontend.tar"
Ssh-Exec "docker rm -f $ContainerName 2>/dev/null || true"
Ssh-Exec "docker run -d --name $ContainerName --restart unless-stopped -p ${FrontendPort}:80 -e BACKEND_URL=$BackendUrl $Image"

Remove-Item $tar -Force -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "==> Deployed!"
Write-Host "    Frontend: http://${VmHost}:${FrontendPort}"
Write-Host "    (API proxied to $BackendUrl)"
Write-Host "    Logs: ssh ${VmHost} 'docker logs -f $ContainerName'"
