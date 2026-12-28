@echo off
setlocal
cd /d "%~dp0"
if "%1"=="--sync" (
    powershell -ExecutionPolicy Bypass -File "%~dp0scripts\harvest.ps1"
    powershell -ExecutionPolicy Bypass -File "%~dp0scripts\sync-prism.ps1"
    powershell -ExecutionPolicy Bypass -File "%~dp0scripts\build-bundle.ps1"
)
start "" "%~dp0index.html"
