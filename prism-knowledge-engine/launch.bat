@echo off
setlocal
cd /d "%~dp0"
if "%1"=="--serve" (
    powershell -ExecutionPolicy Bypass -File "%~dp0scripts\serve.ps1"
) else (
    start "" "%~dp0index.html"
)
