param(
    [string]$BrainRoot = "",
    [string]$TargetPluginDir = ""
)

$ErrorActionPreference = "Stop"
if ([string]::IsNullOrWhiteSpace($BrainRoot)) {
    $BrainRoot = $PSScriptRoot
}
$BrainRoot = (Resolve-Path $BrainRoot).Path

if ([string]::IsNullOrWhiteSpace($TargetPluginDir)) {
    $TargetPluginDir = Join-Path $env:USERPROFILE ".gemini\config\plugins\tri-brain-os"
}

$TemplateDir = Join-Path $BrainRoot "plugin\tri-brain-os"
if (-not (Test-Path $TemplateDir)) {
    throw "Plugin template directory not found at: $TemplateDir"
}

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
if (-not (Test-Path $TargetPluginDir)) {
    New-Item -ItemType Directory -Path $TargetPluginDir -Force | Out-Null
}

$Files = Get-ChildItem -Path $TemplateDir -Recurse -File
foreach ($f in $Files) {
    $rel = $f.FullName.Substring($TemplateDir.Length).TrimStart('\', '/')
    $dest = Join-Path $TargetPluginDir $rel
    $destParent = Split-Path -Parent $dest
    if (-not (Test-Path $destParent)) {
        New-Item -ItemType Directory -Path $destParent -Force | Out-Null
    }
    $text = [System.IO.File]::ReadAllText($f.FullName, [System.Text.Encoding]::UTF8)
    $rendered = $text.Replace("__BRAIN_ROOT__", $BrainRoot)
    [System.IO.File]::WriteAllText($dest, $rendered, $Utf8NoBom)
}

Write-Host "[OK] Installed global Antigravity plugin 'tri-brain-os' to: $TargetPluginDir" -ForegroundColor Green
Write-Host "[OK] Bound all 5 global brain skills & AGENTS.md to local root: $BrainRoot" -ForegroundColor Cyan
Write-Host "Running whole-brain sync to verify installation..." -ForegroundColor Yellow

& powershell -ExecutionPolicy Bypass -File (Join-Path $BrainRoot "callosum\sync-organism.ps1") -BrainRoot $BrainRoot -TriggerReason "plugin_install"
& powershell -ExecutionPolicy Bypass -File (Join-Path $BrainRoot "callosum\verify-organism.ps1") -BrainRoot $BrainRoot -RequireGlobalPlugin
