@echo off
setlocal
cd /d "%~dp0"
if "%1"=="--sync" (
    powershell -ExecutionPolicy Bypass -File "%~dp0callosum\sync-organism.ps1" -TriggerReason "launcher_sync"
)
start "" "%~dp0brain-hub.html"
