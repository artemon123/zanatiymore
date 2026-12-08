# Удаление kind-кластера (Windows / PowerShell).
param(
    [string]$Cluster = "zanatiymore"
)

$ErrorActionPreference = "Stop"

Write-Host "==> Deleting kind cluster $Cluster ..."
kind delete cluster --name $Cluster
if ($LASTEXITCODE -ne 0) { throw "kind delete cluster failed" }
