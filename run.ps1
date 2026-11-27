# Surli Studio PowerShell Launcher
$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ScriptDir

Write-Host "Starting Surli AI Studio..." -ForegroundColor Cyan
python run.py $args
