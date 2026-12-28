param(
    [string]$BrainRoot = "",
    [switch]$RequireGlobalPlugin
)

$ErrorActionPreference = "Stop"
if ([string]::IsNullOrWhiteSpace($BrainRoot)) { $BrainRoot = Split-Path -Parent $PSScriptRoot }

Write-Host "================ [TRI-BRAIN ORGANISM HEALTH CHECK] ================" -ForegroundColor Cyan

Write-Host "`n[1/4] Verifying Visual Cortex (PRISM)..." -ForegroundColor Yellow
& powershell -ExecutionPolicy Bypass -File (Join-Path $BrainRoot "prism-knowledge-engine\scripts\verify-atom.ps1") -All
if ($LASTEXITCODE -ne 0) { exit 1 }

Write-Host "`n[2/4] Verifying Hippocampus & Memory Cortex (CORTEX)..." -ForegroundColor Yellow
& powershell -ExecutionPolicy Bypass -File (Join-Path $BrainRoot "cortex-memory-foundry\scripts\verify-foundry.ps1")
if ($LASTEXITCODE -ne 0) { exit 1 }

Write-Host "`n[3/4] Verifying Prefrontal Executive & DMN (PREFRONTAL-NEXUS)..." -ForegroundColor Yellow
& powershell -ExecutionPolicy Bypass -File (Join-Path $BrainRoot "prefrontal-nexus\scripts\verify-nexus.ps1")
if ($LASTEXITCODE -ne 0) { exit 1 }

Write-Host "`n[4/4] Verifying Thalamus, Corpus Callosum & Global AI Plugin..." -ForegroundColor Yellow
$Checks = @(
    (Join-Path $BrainRoot "GEMINI.md"),
    (Join-Path $BrainRoot ".agents\skills.json"),
    (Join-Path $BrainRoot "brain-hub.html"),
    (Join-Path $BrainRoot "thalamus\brain-boot.ps1"),
    (Join-Path $BrainRoot "callosum\working-memory.json"),
    (Join-Path $BrainRoot "callosum\metabolism-report.json"),
    (Join-Path $BrainRoot "callosum\brain-bus.json"),
    (Join-Path $BrainRoot "callosum\brain-bus.js")
)

$GlobalPluginJson = Join-Path $env:USERPROFILE ".gemini\config\plugins\tri-brain-os\plugin.json"
$GlobalPluginRules = Join-Path $env:USERPROFILE ".gemini\config\plugins\tri-brain-os\rules\AGENTS.md"

$Missing = @()
foreach ($p in $Checks) {
    if (Test-Path $p) {
        Write-Host ("[PASS] {0}" -f $p) -ForegroundColor Green
    } else {
        Write-Host ("[FAIL] Missing: {0}" -f $p) -ForegroundColor Red
        $Missing += $p
    }
}

if ((Test-Path $GlobalPluginJson) -and (Test-Path $GlobalPluginRules)) {
    Write-Host "[PASS] Global Antigravity plugin 'tri-brain-os' installed." -ForegroundColor Green
} elseif ($RequireGlobalPlugin) {
    Write-Host "[FAIL] Global plugin 'tri-brain-os' not installed (run install-plugin.bat)." -ForegroundColor Red
    $Missing += $GlobalPluginJson
} else {
    Write-Host "[INFO] Global plugin 'tri-brain-os' not installed yet (optional: run install-plugin.bat)." -ForegroundColor Yellow
}

if ($Missing.Count -gt 0) { exit 1 }

Write-Host "`n[HEALTHY] All 3 Brains + Thalamus + Corpus Callosum verified 100%!" -ForegroundColor Cyan
exit 0
