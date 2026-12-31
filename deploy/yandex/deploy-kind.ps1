# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
param(
    [ValidateSet('all','resume','cluster','database','backend','frontend','ingress','app','status','inspect','diagnose','dadata')]
    [string]$Action = 'all',
    [string]$VmHost = 'nphne-a37tfxrb@153.51.168.78',
    [string]$SshKey,
    [string]$Domain = '',
    [string]$AcmeEmail = $env:ACME_EMAIL,
    [switch]$ReplaceSarafan,
    [switch]$ConfigureDaData,
    [switch]$SkipBuild,
    [switch]$PackageOnly
)
$ErrorActionPreference = 'Stop'
if ($ReplaceSarafan -and ($Action -ne 'all' -or $PackageOnly -or $VmHost -cne 'nphne-a37tfxrb@153.51.168.78')) {
    throw 'ReplaceSarafan is only available for a full deployment to the original VM.'
}
if ($VmHost -cnotmatch '^[a-z_][a-z0-9_-]*@[A-Za-z0-9][A-Za-z0-9.-]*$') { throw 'Invalid SSH destination' }
if ($Domain -and $Domain -cnotmatch '^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$') { throw 'Invalid domain' }
function Invoke-CheckedCommand([string]$Program, [string[]]$Parameters) {
    & $Program @Parameters
    if ($LASTEXITCODE -ne 0) { throw "$Program failed ($LASTEXITCODE)" }
}
function Invoke-DeploymentPreflight([string]$Command, [string]$ScriptPath = '') {
    # Windows PowerShell wraps redirected native stderr in ErrorRecord.
    $ErrorActionPreference = 'Continue'
    for ($attempt = 1; $attempt -le 3; $attempt++) {
        if ($ScriptPath) {
            $lines = Get-Content -LiteralPath $ScriptPath -Encoding UTF8 -ErrorAction Stop |
                & ssh @sshOptions -T $VmHost "tr -d '\r' | sudo -n bash -s" 2>&1
        } else {
            $lines = & ssh @sshOptions -n -T $VmHost $Command 2>&1
        }
        $code = $LASTEXITCODE
        if ($code -eq 0) { return $lines }
        $message = $lines -join [Environment]::NewLine
        if ($code -eq 42 -and !$ScriptPath) { throw 'Deployment already running. Use -Action diagnose. No archive uploaded.' }
        if ($code -ne 255 -or $attempt -eq 3 -or
            $message -notmatch 'timed out|connection reset|connection closed|banner exchange|kex_exchange_identification') {
            throw "SSH preflight failed ($code). Deployment was not started.`n$message"
        }
        Write-Warning "SSH connection interrupted (attempt $attempt/3). Retrying in 5 seconds."
        Start-Sleep -Seconds 5
    }
}
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$id = [guid]::NewGuid().ToString('N')
$stage = Join-Path $root "build/kind-$id"
$archive = "$stage.tgz"
$sshOptions = @('-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=30','-o','ServerAliveInterval=15')
if ($SshKey) { $sshOptions += @('-i', (Resolve-Path $SshKey).Path) }
function Invoke-DaDataRefresh {
    # Only the public helper goes in the remote command. The token goes through stdin.
    $helper = [IO.File]::ReadAllText("$PSScriptRoot/kind/configure-dadata.sh").Replace("`r`n","`n")
    $encoded = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($helper))
    Write-Host 'Проверяю настройку DaData на сервере...'
    $token | & ssh @sshOptions -T $VmHost "sudo -n bash -c 'source <(echo $encoded | base64 -d) refresh'"
    if ($LASTEXITCODE -ne 0) { throw 'DaData configuration or backend verification failed. Retry with -Action dadata.' }
    Write-Host 'Ключ DaData проверен в работающем контейнере.'
}
Push-Location $root
try {
    $projectVm = $VmHost -ceq 'nphne-a37tfxrb@153.51.168.78'
    $fullDeploy = !$PackageOnly -and $projectVm -and $Action -eq 'all'
    $token = $null
    if ($ConfigureDaData -or $Action -eq 'dadata' -or $fullDeploy) {
        if ($PackageOnly -or $Action -notin 'all','app','backend','dadata' -or !$projectVm) {
            throw 'DaData configuration requires all, app, backend or dadata on the project VM.'
        }
        $token = [Environment]::GetEnvironmentVariable('DADATA_API_KEY')
        if (!$token -and (Test-Path -LiteralPath 'deploy/.env')) {
            foreach ($line in [IO.File]::ReadAllLines((Join-Path $root 'deploy/.env'))) {
                if ($line.StartsWith('DADATA_API_KEY=')) { $token = $line.Substring(15).Trim() }
            }
        }
        if (!$token -and $fullDeploy -and !$ConfigureDaData) {
            Write-Warning 'Локальный ключ DaData отсутствует. Используется конфигурация ВМ.'
        } elseif (!$token -or $token -cnotmatch '^[a-fA-F0-9]{40}$') { throw 'Check DADATA_API_KEY in deploy/.env.' }
    }
    if (!$PackageOnly) {
        Write-Host "[$(Get-Date -Format HH:mm:ss)] Проверка SSH и готовности сервера..."
        if ($Action -eq 'dadata') {
            Invoke-DaDataRefresh
            return
        }
        if ($Action -eq 'diagnose') {
            Invoke-DeploymentPreflight -ScriptPath "$PSScriptRoot/kind/diagnose.sh"
            return
        }
        if ($Action -eq 'inspect') {
            Invoke-CheckedCommand ssh ($sshOptions + @('-n','-T',$VmHost, 'docker exec sarafan-control-plane kubectl --kubeconfig=/etc/kubernetes/admin.conf get nodes,ingressclass,ingress,svc,storageclass -A -o wide'))
            return
        }
        $check = 'sudo -n true && command -v bash tar flock >/dev/null || exit 1; if sudo -n test -f /var/lib/zanatiymore-kind/deploy.lock; then sudo -n flock -n -E 42 /var/lib/zanatiymore-kind/deploy.lock true || exit $?; fi; if ! sudo -n test -s /var/lib/zanatiymore-kind/acme-email && ! sudo -n grep -q . /var/lib/zanatiymore-kind/domain 2>/dev/null; then echo NEED_EMAIL; fi'
        $result = Invoke-DeploymentPreflight -Command $check
        if (!$ReplaceSarafan -and $Action -in 'all','cluster') {
            Invoke-DeploymentPreflight -ScriptPath "$PSScriptRoot/kind/check-ports.sh"
        }
        if (!$Domain -and !$AcmeEmail -and $result -contains 'NEED_EMAIL' -and $Action -in 'all','resume','app','frontend','ingress') {
            $AcmeEmail = Read-Host "Contact email for Let's Encrypt"
            if (!$AcmeEmail) { throw 'ACME email is required' }
        }
        if ($AcmeEmail -and $AcmeEmail -cnotmatch '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$') { throw 'Invalid ACME email' }
    }
    $steps = @()
    if ($Action -in 'backend','app','all','resume') { $steps += 'server' }
    if ($Action -in 'frontend','app','all','resume') { $steps += 'client' }
    $steps += 'archive'
    if (!$PackageOnly) {
        $steps += 'upload','deploy'
        if ($Action -in 'app','all','resume','ingress','status') { $steps += 'verify' }
    }
    function Write-DeploymentStage([string]$Name, [string]$Message) {
        $number = [array]::IndexOf($steps,$Name) + 1
        Write-Host "[$number/$($steps.Count)] [$(Get-Date -Format HH:mm:ss)] $Message"
    }
    New-Item -ItemType Directory -Path $stage | Out-Null
    Copy-Item deploy/yandex/kind/* -Destination $stage
    Copy-Item deploy/k8s/namespace.yaml,deploy/k8s/configmap.yaml,deploy/k8s/postgres.yaml -Destination $stage
    foreach ($script in Get-ChildItem -Path $stage -Filter '*.sh') {
        $content = [IO.File]::ReadAllText($script.FullName).Replace("`r`n","`n")
        [IO.File]::WriteAllText($script.FullName, $content, [Text.UTF8Encoding]::new($false))
    }
    if ($Action -in 'backend','app','all','resume') {
        Write-DeploymentStage server $(if ($SkipBuild) { 'Использую готовый JAR.' } else { 'Тесты и сборка сервера...' })
        if (!$SkipBuild) { Invoke-CheckedCommand .\gradlew.bat @('test','bootJar') }
        $jars = @(Get-ChildItem build/libs/*.jar -File)
        if ($jars.Count -ne 1) { throw 'Expected one bootJar in build/libs' }
        New-Item -ItemType Directory -Path "$stage/runtime" | Out-Null
        Copy-Item $jars[0].FullName "$stage/runtime/app.jar"
        Copy-Item deploy/yandex/Dockerfile $stage
        Write-Host 'Серверная часть подготовлена.'
    }
    if ($Action -in 'frontend','app','all','resume') {
        Write-DeploymentStage client $(if ($SkipBuild) { 'Использую готовую сборку клиента.' } else { 'Тесты и сборка клиента...' })
        Push-Location frontend/activity-finder-react
        try {
            if (!$SkipBuild) {
                if (!(Test-Path node_modules)) { Invoke-CheckedCommand npm.cmd @('ci') }
                Invoke-CheckedCommand node @('--test','tests/draft-view.test.mjs')
                Invoke-CheckedCommand npm.cmd @('run','build')
            }
            if (!(Test-Path dist/index.html)) { throw 'Frontend build missing' }
            Write-Host 'Копирую файлы клиента в каталог публикации...'
            Copy-Item dist "$stage/dist" -Recurse
        } finally { Pop-Location }
        Copy-Item deploy/yandex/Caddyfile $stage
    }
    Write-DeploymentStage archive 'Упаковка архива...'
    Invoke-CheckedCommand tar @('-czf',$archive,'-C',$stage,'.')
    Write-Host ('Архив готов ({0:N1} МБ).' -f ((Get-Item -LiteralPath $archive).Length / 1MB))
    if ($PackageOnly) { Write-Output $archive; return }
    $remote = "zanatiymore-kind-$id"
    Write-DeploymentStage upload 'Создаю каталог на сервере через SSH...'
    Invoke-CheckedCommand ssh ($sshOptions + @('-n','-T',$VmHost, "umask 077 && mkdir '$remote'"))
    Write-Host 'Загружаю архив на сервер через SCP...'
    Invoke-CheckedCommand scp ($sshOptions + @($archive,"${VmHost}:$remote/release.tgz"))
    Write-Host 'Архив загружен.'
    Write-DeploymentStage deploy "Выполняю команду на сервере ($Action)..."
    $siteHost = $VmHost.Split('@')[1]
    $command = "cd '$remote' && tar xzf release.tgz && bash launch.sh '$id' '$Action' '$Domain' '$siteHost' '$AcmeEmail'"
    if ($ConfigureDaData -and !$fullDeploy) {
        Write-Host 'Обновляю настройки DaData...'
        $token | & ssh @sshOptions -T $VmHost "cd '$remote' && tar xzf release.tgz ./configure-dadata.sh && sudo -n bash configure-dadata.sh"
        if ($LASTEXITCODE -ne 0) { throw 'Could not configure DaData. Application rollout stopped.' }
    }
    if ($ReplaceSarafan) { $command += ' replace-sarafan' }
    Write-Host "Deployment $id. Check progress in another terminal with -Action diagnose."
    & ssh @sshOptions -n -T $VmHost $command
    if ($LASTEXITCODE -eq 255) { throw 'SSH disconnected. Deployment may still be running. Use -Action diagnose before retrying.' }
    if ($LASTEXITCODE -ne 0) { throw "Deployment failed ($LASTEXITCODE). Use -Action diagnose." }
    if ($steps -contains 'verify') { Write-DeploymentStage verify 'Сервер подтвердил доступность страниц и API по HTTPS.' }
    if ($fullDeploy -and $token) { Invoke-DaDataRefresh }
    Write-Host "Готово. Команда $Action завершена успешно."
} finally {
    Pop-Location
    $expected = [IO.Path]::GetFullPath((Join-Path $root "build/kind-$id"))
    if ((Test-Path -LiteralPath $stage) -and (Resolve-Path -LiteralPath $stage).Path -eq $expected) {
        Remove-Item -LiteralPath $stage -Recurse -Force
    }
    if (!$PackageOnly -and (Test-Path -LiteralPath $archive)) { Remove-Item -LiteralPath $archive }
}
