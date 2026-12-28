param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("AddPrediction", "ResolvePrediction", "AddHypothesis", "AddAudit")]
    [string]$Action,

    [string]$TargetId = "",
    [string]$Domain = "general",
    [string]$Claim = "",
    [double]$Prob = 0.75,
    [string]$Deadline = "",
    [string]$Falsification = "",
    [int]$Outcome = -1,
    [string]$PostMortem = "",
    [string]$ConceptA = "",
    [string]$ConceptB = "",
    [string]$BridgeArchetype = "A6",
    [double]$Novelty = 8.0,
    [double]$Rigor = 8.0,
    [double]$Falsifiability = 8.0,
    [string]$SourceConvId = ""
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$LedgerDir = Join-Path $RepoRoot "ledger"
$CortexRoot = Join-Path (Split-Path -Parent $RepoRoot) "cortex-memory-foundry"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$NowIso = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")

if (-not (Test-Path $LedgerDir)) { New-Item -ItemType Directory -Path $LedgerDir -Force | Out-Null }

if (-not ("NexusFoundry.NexusMath" -as [type])) {
    $CsCode = [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot "NexusMath.cs"), [System.Text.Encoding]::UTF8)
    Add-Type -TypeDefinition $CsCode -ReferencedAssemblies "System.Web.Extensions"
}

function Read-Jsonl([string]$Path) {
    $list = New-Object System.Collections.Generic.List[object]
    if (Test-Path $Path) {
        foreach ($line in [System.IO.File]::ReadLines($Path, [System.Text.Encoding]::UTF8)) {
            if ([string]::IsNullOrWhiteSpace($line)) { continue }
            $obj = [NexusFoundry.NexusMath]::ParseJsonObject($line)
            if ($obj) { $list.Add($obj) }
        }
    }
    return $list
}

function Write-Jsonl([string]$Path, $List) {
    $lines = New-Object System.Collections.Generic.List[string]
    foreach ($item in $List) {
        $lines.Add(($item | ConvertTo-Json -Compress -Depth 12))
    }
    [System.IO.File]::WriteAllLines($Path, $lines, $Utf8NoBom)
}

if ($Action -eq "AddPrediction") {
    $PredPath = Join-Path $LedgerDir "predictions.jsonl"
    $List = Read-Jsonl $PredPath
    $NewId = ("pred-{0:D4}" -f ($List.Count + 1))
    $pClamped = [NexusFoundry.NexusMath]::Clamp($Prob, 0.01, 0.99)

    $List.Add([ordered]@{
        id                   = $NewId
        domain               = $Domain
        claim                = $Claim
        probability          = $pClamped
        created_at           = $NowIso
        deadline             = $Deadline
        falsification_signal = $Falsification
        status               = "open"
        outcome              = $null
        resolved_at          = $null
        brier_score          = $null
        surprise_bits        = $null
        post_mortem          = ""
        exported_to_dpo      = $false
        source_conv_id       = $SourceConvId
    })
    Write-Jsonl $PredPath $List
    Write-Host "[OK] Logged open falsifiable prediction '$NewId' (p=$pClamped)." -ForegroundColor Cyan
}
elseif ($Action -eq "ResolvePrediction") {
    if ($Outcome -ne 0 -and $Outcome -ne 1) { throw "ResolvePrediction requires -Outcome 0 or 1" }
    $PredPath = Join-Path $LedgerDir "predictions.jsonl"
    $List = Read-Jsonl $PredPath
    $target = $null
    foreach ($item in $List) {
        if ($item["id"] -eq $TargetId) { $target = $item; break }
    }
    if (-not $target) { throw "Prediction '$TargetId' not found." }

    $pVal = [double]$target["probability"]
    $bs = [NexusFoundry.NexusMath]::ComputeBrier($pVal, $Outcome)
    $surp = [NexusFoundry.NexusMath]::ComputeSurpriseBits($pVal, $Outcome)

    $target["status"] = "resolved"
    $target["outcome"] = $Outcome
    $target["resolved_at"] = $NowIso
    $target["brier_score"] = $bs
    $target["surprise_bits"] = $surp
    $target["post_mortem"] = $PostMortem

    # Tri-Brain Automatic Feedback Loop: High-Surprise Miss (>= 2.0 bits) -> Auto-Export to CORTEX DPO!
    $DpoPath = Join-Path $CortexRoot "datasets\dpo_preferences.jsonl"
    if ($surp -ge 2.0 -and (-not $target["exported_to_dpo"]) -and (Test-Path $DpoPath)) {
        $dpoLines = Read-Jsonl $DpoPath
        $newDpoId = ("dpo-{0:D4}" -f ($dpoLines.Count + 1))
        $dpoLines.Add([ordered]@{
            id               = $newDpoId
            domain           = $target["domain"]
            design_principle = "High-Surprise Prediction Calibration Correction ($TargetId)"
            source_uri       = "nexus://predictions/$TargetId"
            prompt           = "Evaluate the judgment: $($target['claim'])"
            rejected         = "Assigned overconfident probability p=$pVal without weighting falsification signal: $($target['falsification_signal'])"
            chosen           = "Calibrated reassessment after reality outcome=$Outcome (Surprise=$surp bits): $PostMortem"
            critique         = "Brier=$bs, Surprise=$surp bits. High-surprise miss automatically exported from PREFRONTAL-NEXUS to CORTEX DPO."
        })
        Write-Jsonl $DpoPath $dpoLines
        $target["exported_to_dpo"] = $true
        Write-Host "[TRI-BRAIN LOOP] High-surprise miss ($surp bits) automatically exported to CORTEX DPO as '$newDpoId'!" -ForegroundColor Yellow
    }

    Write-Jsonl $PredPath $List
    Write-Host "[OK] Resolved '$TargetId': Outcome=$Outcome | Brier=$bs | Surprise=$surp bits." -ForegroundColor Green
}
elseif ($Action -eq "AddHypothesis") {
    $HypPath = Join-Path $LedgerDir "hypotheses.jsonl"
    $List = Read-Jsonl $HypPath
    $NewId = ("hyp-{0:D4}" -f ($List.Count + 1))
    $score = [NexusFoundry.NexusMath]::ComputeDmnCompositeScore($Novelty, $Rigor, $Falsifiability)

    $List.Add([ordered]@{
        id                  = $NewId
        concept_a           = $ConceptA
        concept_b           = $ConceptB
        bridge_archetype    = $BridgeArchetype
        hypothesis          = $Claim
        falsification_test  = $Falsification
        novelty             = $Novelty
        rigor               = $Rigor
        falsifiability      = $Falsifiability
        dmn_composite_score = $score
        status              = if ($score -ge 7.5) { "incubating_high_signal" } else { "filtered_low_signal" }
        created_at          = $NowIso
    })
    Write-Jsonl $HypPath $List
    Write-Host "[OK] Logged DMN Hypothesis '$NewId' (Geometric Quality Score = $score / 10)." -ForegroundColor Cyan
}
elseif ($Action -eq "AddAudit") {
    $AudPath = Join-Path $LedgerDir "audits.jsonl"
    $List = Read-Jsonl $AudPath
    $NewId = ("aud-{0:D4}" -f ($List.Count + 1))
    $List.Add([ordered]@{
        id                 = $NewId
        target_decision    = $Claim
        domain             = $Domain
        created_at         = $NowIso
        fragile_assumptions = @($Falsification)
        kill_criteria_30d  = $PostMortem
        source_conv_id     = $SourceConvId
    })
    Write-Jsonl $AudPath $List
    Write-Host "[OK] Logged Metacognitive Audit '$NewId'." -ForegroundColor Green
}
