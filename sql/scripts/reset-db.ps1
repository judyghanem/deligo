# Rebuilds a DeliGo database from scratch: drop -> objects -> seed -> team helpers.
# Uses Windows authentication (-E). No server settings are changed.
# Usage: powershell -ExecutionPolicy Bypass -File sql\scripts\reset-db.ps1 [-Database name] [-Server ".\SQLEXPRESS"]
# The scripts say USE LocalDeliveryMarketplace_Team_00; for another -Database (e.g. the
# test database) temporary copies with that name are generated, so the dev data is untouched.
param(
  [string]$Server = ".\SQLEXPRESS",
  [string]$Database = "LocalDeliveryMarketplace_Team_00"
)
$ErrorActionPreference = "Stop"
$sqlDir = Split-Path -Parent $PSScriptRoot
$default = "LocalDeliveryMarketplace_Team_00"
$tmp = Join-Path ([IO.Path]::GetTempPath()) "deligo-sql-$Database"
New-Item -ItemType Directory -Force $tmp | Out-Null

function Invoke-SqlFile([string]$Path) {
  $file = $Path
  if ($Database -ne $default) {
    $file = Join-Path $tmp (Split-Path -Leaf $Path)
    $text = [IO.File]::ReadAllText($Path) -replace "\b$default\b", $Database
    [IO.File]::WriteAllText($file, $text, (New-Object System.Text.UTF8Encoding($false)))
  }
  Write-Host "-> $(Split-Path -Leaf $Path)"
  & sqlcmd -S $Server -E -C -b -I -f 65001 -i $file
  if ($LASTEXITCODE -ne 0) { throw "sqlcmd failed on $Path (exit $LASTEXITCODE)" }
}

Write-Host "Dropping $Database (if it exists) on $Server"
& sqlcmd -S $Server -E -C -b -Q "IF DB_ID('$Database') IS NOT NULL BEGIN ALTER DATABASE [$Database] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [$Database]; END"
if ($LASTEXITCODE -ne 0) { throw "Could not drop $Database" }

Invoke-SqlFile (Join-Path $sqlDir "setup\01_database_objects.sql")
Invoke-SqlFile (Join-Path $sqlDir "setup\02_seed_data.sql")
Invoke-SqlFile (Join-Path $sqlDir "Team_128.sql")
# Helpers being developed in parallel (merged into Team_128.sql before submission).
Get-ChildItem (Join-Path $sqlDir "pending") -Filter *.sql -ErrorAction SilentlyContinue | Sort-Object Name | ForEach-Object { Invoke-SqlFile $_.FullName }
Write-Host "Database $Database ready."
