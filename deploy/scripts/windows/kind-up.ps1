# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Развёртывание в Kubernetes через kind (Windows / PowerShell).
param(
    [string]$Cluster = "zanatiymore",
    [string]$Image = "zanatiymore:1.0-SNAPSHOT"
)

$ErrorActionPreference = "Stop"

$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path

function Test-Command($name) {
    if (-not (Get-Command $name -ErrorAction SilentlyContinue)) {
        throw "$name is not installed"
    }
}

Test-Command kind
Test-Command kubectl
Test-Command docker

Push-Location $root
try {
    $clusters = kind get clusters 2>$null
    if ($clusters -match $Cluster) {
        Write-Host "==> Cluster $Cluster already exists"
    }
    else {
        Write-Host "==> Creating kind cluster $Cluster ..."
        kind create cluster --name $Cluster --config deploy/k8s/kind-config.yaml
        if ($LASTEXITCODE -ne 0) { throw "kind create cluster failed" }
    }

    Write-Host "==> Building image $Image ..."
    docker build -t $Image -f deploy/Dockerfile .
    if ($LASTEXITCODE -ne 0) { throw "docker build failed" }

    Write-Host "==> Loading image into kind..."
    kind load docker-image $Image --name $Cluster
    if ($LASTEXITCODE -ne 0) { throw "kind load failed" }

    Write-Host "==> Applying manifests..."
    kubectl apply -f deploy/k8s/namespace.yaml
    kubectl apply -f deploy/k8s/configmap.yaml
    kubectl apply -f deploy/k8s/secret.yaml
    kubectl apply -f deploy/k8s/postgres.yaml
    kubectl apply -f deploy/k8s/app.yaml
    if ($LASTEXITCODE -ne 0) { throw "kubectl apply failed" }

    Write-Host "==> Waiting for rollout..."
    kubectl -n zanatiymore rollout status deployment/zanatiymore-app --timeout=240s
    if ($LASTEXITCODE -ne 0) { throw "rollout failed" }

    Write-Host ""
    Write-Host "==> Done:"
    Write-Host "    API:      http://localhost:8080/api/v1"
    Write-Host "    Swagger:  http://localhost:8080/swagger-ui.html"
    Write-Host ""
    Write-Host "    Status:   kubectl -n zanatiymore get pods"
    Write-Host "    Logs:     kubectl -n zanatiymore logs -f deployment/zanatiymore-app"
}
finally {
    Pop-Location
}
