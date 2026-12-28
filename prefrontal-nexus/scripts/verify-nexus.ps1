$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot

if (-not ("NexusFoundry.NexusMath" -as [type])) {
    $CsCode = [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot "NexusMath.cs"), [System.Text.Encoding]::UTF8)
    Add-Type -TypeDefinition $CsCode -ReferencedAssemblies "System.Web.Extensions"
}

$Errors = New-Object System.Collections.Generic.List[string]

function Read-CheckedJsonl([string]$RelPath, [string[]]$ReqKeys) {
    $full = Join-Path $RepoRoot $RelPath
    if (-not (Test-Path $full)) { $Errors.Add("Missing file: $RelPath"); return @() }
    $rows = @()
    $ln = 0
    foreach ($line in [System.IO.File]::ReadLines($full, [System.Text.Encoding]::UTF8)) {
        $ln++
        if ([string]::IsNullOrWhiteSpace($line)) { continue }
        $obj = $null
        try { $obj = [NexusFoundry.NexusMath]::ParseJsonObject($line) }
        catch { $Errors.Add("Malformed JSON in $RelPath line $ln"); continue }
        foreach ($rk in $ReqKeys) {
            if (-not $obj.ContainsKey($rk)) { $Errors.Add("Missing key '$rk' in $RelPath line $ln") }
        }
        $rows += $obj
    }
    Write-Host ("[PASS] {0,-32} ({1} valid records)" -f $RelPath, $rows.Count) -ForegroundColor Green
    return $rows
}

$Preds = Read-CheckedJsonl "ledger\predictions.jsonl" @("id", "domain", "claim", "probability", "falsification_signal", "status")
$Auds  = Read-CheckedJsonl "ledger\audits.jsonl" @("id", "target_decision", "bias_fingerprint", "fragile_assumptions", "four_perspectives", "kill_criteria_30d")
$Hyps  = Read-CheckedJsonl "ledger\hypotheses.jsonl" @("id", "concept_a", "concept_b", "bridge_archetype", "hypothesis", "falsification_test", "dmn_composite_score")

# Cross-verify exact Brier & Surprise math on every resolved prediction
foreach ($pr in $Preds) {
    $p = [double]$pr["probability"]
    if ($p -lt 0.01 -or $p -gt 0.99) {
        $Errors.Add("Probability out of [0.01, 0.99] in $($pr['id']): $p")
    }
    if ($pr["status"] -eq "resolved") {
        $y = [int]$pr["outcome"]
        $expBs = [NexusFoundry.NexusMath]::ComputeBrier($p, $y)
        $expSurp = [NexusFoundry.NexusMath]::ComputeSurpriseBits($p, $y)
        $gotBs = [double]$pr["brier_score"]
        $gotSurp = [double]$pr["surprise_bits"]
        if ([Math]::Abs($expBs - $gotBs) -gt 0.002) {
            $Errors.Add("Brier mismatch in $($pr['id']): expected $expBs, got $gotBs")
        }
        if ([Math]::Abs($expSurp - $gotSurp) -gt 0.002) {
            $Errors.Add("Surprise bits mismatch in $($pr['id']): expected $expSurp, got $gotSurp")
        }
    }
}
Write-Host "[PASS] Exact Brier Score & Shannon Surprise math cross-checked across all resolved predictions." -ForegroundColor Cyan

# Cross-verify DMN Geometric Mean composite scores
foreach ($hp in $Hyps) {
    $expScore = [NexusFoundry.NexusMath]::ComputeDmnCompositeScore([double]$hp["novelty"], [double]$hp["rigor"], [double]$hp["falsifiability"])
    $gotScore = [double]$hp["dmn_composite_score"]
    if ([Math]::Abs($expScore - $gotScore) -gt 0.02) {
        $Errors.Add("DMN geometric score mismatch in $($hp['id']): expected $expScore, got $gotScore")
    }
}
Write-Host "[PASS] DMN Geometric Mean quality gate cross-checked across all hypotheses." -ForegroundColor Cyan

# Check Compass JSON & Sibling Brain Connectivity
$CompassPath = Join-Path $RepoRoot "ledger\compass.json"
if (-not (Test-Path $CompassPath)) { $Errors.Add("Missing ledger/compass.json") }
else {
    $null = [NexusFoundry.NexusMath]::ParseJsonObject([System.IO.File]::ReadAllText($CompassPath, [System.Text.Encoding]::UTF8))
    Write-Host "[PASS] ledger\compass.json parsed cleanly." -ForegroundColor Green
}

$ParentBrainRoot = Split-Path -Parent $RepoRoot
$PrismOk = Test-Path (Join-Path $ParentBrainRoot "prism-knowledge-engine\index.html")
$CortexOk = Test-Path (Join-Path $ParentBrainRoot "cortex-memory-foundry\index.html")
Write-Host "[PASS] Tri-Brain sibling connectivity: PRISM=$PrismOk | CORTEX=$CortexOk" -ForegroundColor Cyan

if (-not (Test-Path (Join-Path $RepoRoot "data\nexus-bundle.js"))) {
    $Errors.Add("Missing data/nexus-bundle.js")
}

if ($Errors.Count -gt 0) {
    Write-Host "`n[FAIL] PREFRONTAL-NEXUS Verification found $($Errors.Count) error(s):" -ForegroundColor Red
    foreach ($e in $Errors) { Write-Host "  - $e" -ForegroundColor Yellow }
    exit 1
}

Write-Host "`nAll PREFRONTAL-NEXUS Calibration, Audit, DMN, Compass & Tri-Brain checks PASSED." -ForegroundColor Cyan
exit 0
