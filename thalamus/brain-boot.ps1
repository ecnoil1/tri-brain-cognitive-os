param(
    [string]$BrainRoot = "",
    [ValidateSet("Prompt", "Json")]
    [string]$Format = "Prompt",
    [int]$MaxHotMemories = 6
)

$ErrorActionPreference = "Stop"
if ([string]::IsNullOrWhiteSpace($BrainRoot)) { $BrainRoot = Split-Path -Parent $PSScriptRoot }
$PrismRoot = Join-Path $BrainRoot "prism-knowledge-engine"
$CortexRoot = Join-Path $BrainRoot "cortex-memory-foundry"
$NexusRoot = Join-Path $BrainRoot "prefrontal-nexus"
$CallosumDir = Join-Path $BrainRoot "callosum"
if (-not (Test-Path $CallosumDir)) { New-Item -ItemType Directory -Path $CallosumDir -Force | Out-Null }

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

# Ensure C# JSON helper loaded
$NexusMathCs = Join-Path $NexusRoot "scripts\NexusMath.cs"
if (-not ("NexusFoundry.NexusMath" -as [type]) -and (Test-Path $NexusMathCs)) {
    Add-Type -TypeDefinition ([System.IO.File]::ReadAllText($NexusMathCs, [System.Text.Encoding]::UTF8)) -ReferencedAssemblies "System.Web.Extensions"
}

function Read-JsonlObjs([string]$Path) {
    $list = New-Object System.Collections.Generic.List[object]
    if (Test-Path $Path) {
        foreach ($line in [System.IO.File]::ReadLines($Path, [System.Text.Encoding]::UTF8)) {
            if ([string]::IsNullOrWhiteSpace($line)) { continue }
            $o = [NexusFoundry.NexusMath]::ParseJsonObject($line)
            if ($o) { $list.Add($o) }
        }
    }
    return $list
}

# 1. Load CORTEX Profile, Active Semantic Memories & Procedural Habits
$ProfilePath = Join-Path $CortexRoot "memory\profile.json"
$Profile = if (Test-Path $ProfilePath) { [System.IO.File]::ReadAllText($ProfilePath, [System.Text.Encoding]::UTF8) | ConvertFrom-Json } else { $null }

$AllSemantic = Read-JsonlObjs (Join-Path $CortexRoot "memory\semantic.jsonl")
$ActiveSemantic = @($AllSemantic | Where-Object { -not ($_.ContainsKey("valid_until") -and $_["valid_until"]) })
$Procedural = Read-JsonlObjs (Join-Path $CortexRoot "memory\procedural.jsonl")
$PrismQueue = Read-JsonlObjs (Join-Path $CortexRoot "memory\prism_queue.jsonl")

# Merge Synaptic Vitality scores if metabolism-report.json exists
$VitalityMap = @{}
$MetabPath = Join-Path $CallosumDir "metabolism-report.json"
if (Test-Path $MetabPath) {
    $metab = [System.IO.File]::ReadAllText($MetabPath, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
    foreach ($m in @($metab.memories)) {
        $VitalityMap[$m.id] = $m
    }
}

$RankedActive = @($ActiveSemantic | Sort-Object -Descending {
    $id = $_["id"].ToString()
    if ($VitalityMap.ContainsKey($id)) { [double]$VitalityMap[$id].vitality }
    elseif ($_.ContainsKey("importance")) { [double]$_["importance"] }
    else { 3.0 }
} | Select-Object -First $MaxHotMemories)

# 2. Load NEXUS Calibration Verdict, Open Predictions, High-Signal Hypotheses & Value Compass
$PredsList = New-Object "System.Collections.Generic.List[System.Collections.Generic.Dictionary[string,object]]"
foreach ($pr in (Read-JsonlObjs (Join-Path $NexusRoot "ledger\predictions.jsonl"))) { $PredsList.Add($pr) }
$CalReport = [NexusFoundry.NexusMath]::ComputeCalibrationReport($PredsList)
$OpenPreds = @($PredsList | Where-Object { $_["status"] -eq "open" })
$Hyps = Read-JsonlObjs (Join-Path $NexusRoot "ledger\hypotheses.jsonl")
$CompassPath = Join-Path $NexusRoot "ledger\compass.json"
$Compass = if (Test-Path $CompassPath) { [System.IO.File]::ReadAllText($CompassPath, [System.Text.Encoding]::UTF8) | ConvertFrom-Json } else { $null }

# 3. Load PRISM Anchored Visual Atoms
$AtomsDir = Join-Path $PrismRoot "atoms"
$PrismAtoms = @()
if (Test-Path $AtomsDir) {
    foreach ($f in (Get-ChildItem -Path $AtomsDir -Filter "*.js" | Where-Object { $_.Name -ne "registry.js" })) {
        $raw = [System.IO.File]::ReadAllText($f.FullName, [System.Text.Encoding]::UTF8)
        $idM = [regex]::Match($raw, "\bid\s*:\s*['""]([a-z0-9\-]+)['""]")
        $tM  = [regex]::Match($raw, "\btitle\s*:\s*['""]([^'""]+)['""]")
        if ($idM.Success) {
            $PrismAtoms += [ordered]@{
                id    = $idM.Groups[1].Value
                title = if ($tM.Success) { $tM.Groups[1].Value } else { $idM.Groups[1].Value }
            }
        }
    }
}

$BootPacket = [ordered]@{
    booted_at            = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    owner                = if ($Profile) { $Profile.owner } else { "USER" }
    north_star           = if ($Compass) { $Compass.north_star_mission } else { "" }
    cognitive_style      = if ($Profile) { $Profile.cognitive_style } else { $null }
    calibration_summary  = [ordered]@{
        mean_brier       = $CalReport["mean_brier"]
        ece              = $CalReport["ece"]
        verdict          = $CalReport["calibration_verdict"]
        open_predictions = $OpenPreds.Count
    }
    hot_semantic_memories = @($RankedActive | ForEach-Object {
        $sid = $_["id"].ToString()
        $tier = if ($VitalityMap.ContainsKey($sid)) { $VitalityMap[$sid].tier } else { "hot" }
        [ordered]@{
            id    = $sid
            tier  = $tier
            topic = $_["topic"]
            claim = $_["claim"]
        }
    })
    procedural_habits    = @($Procedural | ForEach-Object {
        [ordered]@{ id = $_["id"]; title = $_["title"]; procedure = $_["procedure"] }
    })
    prism_mental_models  = $PrismAtoms
    open_predictions     = @($OpenPreds | ForEach-Object {
        [ordered]@{ id = $_["id"]; prob = $_["probability"]; deadline = $_["deadline"]; claim = $_["claim"] }
    })
    dmn_top_hypotheses   = @($Hyps | Select-Object -First 3 | ForEach-Object {
        [ordered]@{ id = $_["id"]; score = $_["dmn_composite_score"]; hypothesis = $_["hypothesis"] }
    })
    prism_queue_count    = $PrismQueue.Count
    anti_distraction     = if ($Compass) { @($Compass.anti_distraction_redlines) } else { @() }
}

$BootJsonPath = Join-Path $CallosumDir "working-memory.json"
[System.IO.File]::WriteAllText($BootJsonPath, ($BootPacket | ConvertTo-Json -Depth 10), $Utf8NoBom)

if ($Format -eq "Json") {
    Write-Output ($BootPacket | ConvertTo-Json -Depth 10)
    exit 0
}

Write-Host "================ [THALAMUS WORKING MEMORY BOOT PACKET] ================" -ForegroundColor Cyan
Write-Host ("Owner: {0} | Booted: {1}" -f $BootPacket.owner, $BootPacket.booted_at)
Write-Host ("North Star: {0}" -f $BootPacket.north_star) -ForegroundColor Yellow
Write-Host ("Calibration: Mean Brier={0} | ECE={1} | Verdict={2} | Open Forecasts={3}" -f $CalReport["mean_brier"], $CalReport["ece"], $CalReport["calibration_verdict"], $OpenPreds.Count) -ForegroundColor Green

Write-Host "`n[1] Anchored PRISM Visual Mental Models ($($PrismAtoms.Count)):" -ForegroundColor Cyan
foreach ($a in $PrismAtoms) { Write-Host ("  - {0}: {1}" -f $a.id, $a.title) }

Write-Host "`n[2] Top Hot Active Semantic Memories ($($BootPacket.hot_semantic_memories.Count)):" -ForegroundColor Cyan
foreach ($m in $BootPacket.hot_semantic_memories) { Write-Host ("  - [{0} | {1}] {2}: {3}" -f $m.id, $m.tier.ToUpper(), $m.topic, $m.claim) }

Write-Host "`n[3] Basal-Ganglia Procedural Rules ($($BootPacket.procedural_habits.Count)):" -ForegroundColor Cyan
foreach ($p in $BootPacket.procedural_habits) { Write-Host ("  - [{0}] {1}" -f $p.id, $p.title) }

Write-Host "`n[4] Active Anti-Distraction Redlines:" -ForegroundColor Magenta
foreach ($r in $BootPacket.anti_distraction) { Write-Host ("  * {0}" -f $r) }
Write-Host "=======================================================================" -ForegroundColor Cyan
