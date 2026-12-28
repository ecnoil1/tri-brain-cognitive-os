@echo off
setlocal
cd /d "%~dp0"
if "%1"=="--sync" (
    powershell -ExecutionPolicy Bypass -File "%~dp0scripts\build-nexus-bundle.ps1"
    powershell -ExecutionPolicy Bypass -File "%~dp0scripts\verify-nexus.ps1"
)
start "" "%~dp0index.html"
