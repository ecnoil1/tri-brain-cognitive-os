param(
    [string]$BrainRoot = "",
    [string]$TriggerReason = "manual_whole_brain_sync"
)

$ErrorActionPreference = "Stop"
if ([string]::IsNullOrWhiteSpace($BrainRoot)) { $BrainRoot = Split-Path -Parent $PSScriptRoot }
$PrismRoot = Join-Path $BrainRoot "prism-knowledge-engine"
$CortexRoot = Join-Path $BrainRoot "cortex-memory-foundry"
$NexusRoot = Join-Path $BrainRoot "prefrontal-nexus"
$ThalamusDir = Join-Path $BrainRoot "thalamus"
$CallosumDir = Join-Path $BrainRoot "callosum"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

Write-Host "=== [CORPUS CALLOSUM] Initiating Whole-Brain Neural Reflex Sync ===" -ForegroundColor Cyan

# Step 1: Harvest raw local Antigravity brain + external inbox into CORTEX Ledger
& powershell -ExecutionPolicy Bypass -File (Join-Path $CortexRoot "scripts\harvest.ps1")
if ($LASTEXITCODE -ne 0) { throw "CORTEX harvest failed" }

# Step 2: Bidirectional PRISM <-> CORTEX cognitive anchor sync
& powershell -ExecutionPolicy Bypass -File (Join-Path $CortexRoot "scripts\sync-prism.ps1")
if ($LASTEXITCODE -ne 0) { throw "PRISM sync failed" }

# Step 3: Synaptic Vitality & Hot/Warm/Cold Tiering Metabolism
& powershell -ExecutionPolicy Bypass -File (Join-Path $CallosumDir "metabolize.ps1") -BrainRoot $BrainRoot
if ($LASTEXITCODE -ne 0) { throw "Synaptic metabolism failed" }

# Step 4: Rebuild CORTEX offline data mirror
& powershell -ExecutionPolicy Bypass -File (Join-Path $CortexRoot "scripts\build-bundle.ps1")
if ($LASTEXITCODE -ne 0) { throw "CORTEX bundle build failed" }

# Step 5: Rebuild NEXUS Brier/ECE Calibration + DMN Cross-Brain Collision mirror
& powershell -ExecutionPolicy Bypass -File (Join-Path $NexusRoot "scripts\build-nexus-bundle.ps1")
if ($LASTEXITCODE -ne 0) { throw "NEXUS bundle build failed" }

# Step 6: Boot fresh Thalamus Working Memory Packet
$null = & powershell -ExecutionPolicy Bypass -File (Join-Path $ThalamusDir "brain-boot.ps1") -BrainRoot $BrainRoot -Format Json
if ($LASTEXITCODE -ne 0) { throw "Thalamus boot packet build failed" }

# Step 7: Assemble unified Corpus Callosum Bus (brain-bus.json & brain-bus.js) + Event Log
$NowIso = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")

function Count-JsonlLines([string]$Path) {
    if (-not (Test-Path $Path)) { return 0 }
    $c = 0
    foreach ($l in [System.IO.File]::ReadLines($Path, [System.Text.Encoding]::UTF8)) {
        if (-not [string]::IsNullOrWhiteSpace($l)) { $c++ }
    }
    return $c
}

$MetabObj = [System.IO.File]::ReadAllText((Join-Path $CallosumDir "metabolism-report.json"), [System.Text.Encoding]::UTF8) | ConvertFrom-Json
$BootObj  = [System.IO.File]::ReadAllText((Join-Path $CallosumDir "working-memory.json"), [System.Text.Encoding]::UTF8) | ConvertFrom-Json

$PrismAtomCount = @(Get-ChildItem -Path (Join-Path $PrismRoot "atoms") -Filter "*.js" | Where-Object { $_.Name -ne "registry.js" }).Count
$WikiCount = @(Get-ChildItem -Path (Join-Path $CortexRoot "wiki\concepts") -Filter "*.md" -ErrorAction SilentlyContinue).Count

$SftCount  = Count-JsonlLines (Join-Path $CortexRoot "datasets\sft_golden_reasoning.jsonl")
$DpoCount  = Count-JsonlLines (Join-Path $CortexRoot "datasets\dpo_preferences.jsonl")
$EvalCount = Count-JsonlLines (Join-Path $CortexRoot "datasets\active_recall_eval.jsonl")
$RagCount  = Count-JsonlLines (Join-Path $CortexRoot "datasets\rag_atomic_chunks.jsonl")
$TurnCount = Count-JsonlLines (Join-Path $CortexRoot "ledger\turns.jsonl")
$SessCount = Count-JsonlLines (Join-Path $CortexRoot "ledger\sessions.jsonl")
$AudCount  = Count-JsonlLines (Join-Path $NexusRoot "ledger\audits.jsonl")
$HypCount  = Count-JsonlLines (Join-Path $NexusRoot "ledger\hypotheses.jsonl")
$PredCount = Count-JsonlLines (Join-Path $NexusRoot "ledger\predictions.jsonl")

$GlobalPluginDir = Join-Path $env:USERPROFILE ".gemini\config\plugins\tri-brain-os"
$GlobalPluginPath = Join-Path $GlobalPluginDir "plugin.json"
$GlobalPluginInstalled = Test-Path $GlobalPluginPath
$GlobalSkillDir = Join-Path $GlobalPluginDir "skills"
$GlobalSkillCount = if (Test-Path $GlobalSkillDir) {
    @(Get-ChildItem -Directory $GlobalSkillDir).Count
} else { 0 }

$EventPath = Join-Path $CallosumDir "events.jsonl"
$EventObj = [ordered]@{
    timestamp = $NowIso
    trigger   = $TriggerReason
    summary   = "Synced PRISM($PrismAtomCount atoms) <-> CORTEX($TurnCount turns, $($MetabObj.active_total) active mems, $($SftCount+$DpoCount+$EvalCount+$RagCount) samples) <-> NEXUS(Brier=$($BootObj.calibration_summary.mean_brier), $HypCount hyps)"
}
[System.IO.File]::AppendAllText($EventPath, (($EventObj | ConvertTo-Json -Compress) + "`r`n"), $Utf8NoBom)

$RecentEvents = @()
if (Test-Path $EventPath) {
    $allEv = @([System.IO.File]::ReadLines($EventPath, [System.Text.Encoding]::UTF8) | Where-Object { -not [string]::IsNullOrWhiteSpace($_) })
    $tail = $allEv | Select-Object -Last 8
    foreach ($line in $tail) {
        $RecentEvents += ($line | ConvertFrom-Json)
    }
}

$Bus = [ordered]@{
    synced_at      = $NowIso
    organism_state = "HOMEOSTASIS_ACTIVE"
    brains         = [ordered]@{
        prism = [ordered]@{
            atoms_count = $PrismAtomCount
            queue_count = $BootObj.prism_queue_count
            studio_uri  = "prism-knowledge-engine/index.html"
        }
        cortex = [ordered]@{
            sessions_count   = $SessCount
            turns_count      = $TurnCount
            active_memories  = $MetabObj.active_total
            superseded_count = $MetabObj.superseded_archived
            tiers            = $MetabObj.tiers
            wiki_concepts    = $WikiCount
            datasets_total   = ($SftCount + $DpoCount + $EvalCount + $RagCount)
            datasets_detail  = [ordered]@{ sft = $SftCount; dpo = $DpoCount; eval = $EvalCount; rag = $RagCount }
            studio_uri       = "cortex-memory-foundry/index.html"
        }
        nexus = [ordered]@{
            predictions_total = $PredCount
            mean_brier        = $BootObj.calibration_summary.mean_brier
            ece               = $BootObj.calibration_summary.ece
            verdict           = $BootObj.calibration_summary.verdict
            open_predictions  = $BootObj.calibration_summary.open_predictions
            audits_count      = $AudCount
            hypotheses_count  = $HypCount
            studio_uri        = "prefrontal-nexus/index.html"
        }
        basal_ganglia = [ordered]@{
            global_plugin_deployed = $GlobalPluginInstalled
            global_skills_count    = $GlobalSkillCount
            procedural_rules_count = @($BootObj.procedural_habits).Count
            plugin_dir             = "tri-brain-os"
        }
    }
    working_memory = $BootObj
    metabolism     = $MetabObj
    recent_events  = $RecentEvents
}

$BusJson = $Bus | ConvertTo-Json -Depth 12
[System.IO.File]::WriteAllText((Join-Path $CallosumDir "brain-bus.json"), $BusJson, $Utf8NoBom)

$BusJs = "window.TRI_BRAIN_BUS = " + $BusJson + ";`r`n"
[System.IO.File]::WriteAllText((Join-Path $CallosumDir "brain-bus.js"), $BusJs, $Utf8NoBom)

Write-Host "[OK] Whole-Brain Corpus Callosum sync complete! Bus written to callosum/brain-bus.json & brain-bus.js." -ForegroundColor Green
