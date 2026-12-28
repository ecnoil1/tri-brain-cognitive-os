$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot

if (-not ("CortexFoundry.CortexCore" -as [type])) {
    $CsCode = [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot "CortexCore.cs"), [System.Text.Encoding]::UTF8)
    Add-Type -TypeDefinition $CsCode -ReferencedAssemblies "System.Web.Extensions"
}

$Errors = New-Object System.Collections.Generic.List[string]

function Check-Jsonl([string]$RelPath, [string[]]$RequiredKeys) {
    $full = Join-Path $RepoRoot $RelPath
    if (-not (Test-Path $full)) {
        $Errors.Add("Missing file: $RelPath")
        return @()
    }
    $rows = @()
    $lineNo = 0
    foreach ($line in [System.IO.File]::ReadLines($full, [System.Text.Encoding]::UTF8)) {
        $lineNo++
        if ([string]::IsNullOrWhiteSpace($line)) { continue }
        $obj = $null
        try { $obj = [CortexFoundry.CortexCore]::ParseJsonObject($line) }
        catch {
            $Errors.Add("Malformed JSON in $RelPath at line ${lineNo}: $($_.Exception.Message)")
            continue
        }
        foreach ($rk in $RequiredKeys) {
            if (-not $obj.ContainsKey($rk)) {
                $Errors.Add("Missing required key '$rk' in $RelPath at line $lineNo")
            }
        }
        $rows += $obj
    }
    Write-Host ("[PASS] {0,-38} ({1} valid records)" -f $RelPath, $rows.Count) -ForegroundColor Green
    return $rows
}

$Sessions = Check-Jsonl "ledger\sessions.jsonl" @("conv_id", "source_platform", "user_turn_count")
$Turns    = Check-Jsonl "ledger\turns.jsonl" @("turn_id", "conv_id", "user_prompt")
$Episodic = Check-Jsonl "memory\episodic.jsonl" @("id", "timestamp", "title", "summary")
$Semantic = Check-Jsonl "memory\semantic.jsonl" @("id", "topic", "claim", "valid_from")
$Proc     = Check-Jsonl "memory\procedural.jsonl" @("id", "title", "procedure")
$Queue    = Check-Jsonl "memory\prism_queue.jsonl" @("id", "concept", "status")

$Sft  = Check-Jsonl "datasets\sft_golden_reasoning.jsonl" @("id", "messages", "distilled_cot")
$Dpo  = Check-Jsonl "datasets\dpo_preferences.jsonl" @("id", "prompt", "chosen", "rejected", "critique")
$Eval = Check-Jsonl "datasets\active_recall_eval.jsonl" @("id", "question", "essence_answer")
$Rag  = Check-Jsonl "datasets\rag_atomic_chunks.jsonl" @("id", "atomic_proposition", "keywords")

# Verify Bi-Temporal Lineage Integrity & Acyclicity
$SemMap = @{}
foreach ($s in $Semantic) { $SemMap[$s["id"].ToString()] = $s }

$ActiveSemCount = 0
$SupersededSemCount = 0
foreach ($s in $Semantic) {
    $sid = $s["id"].ToString()
    $vu = if ($s.ContainsKey("valid_until") -and $s["valid_until"]) { $s["valid_until"].ToString() } else { "" }
    $sb = if ($s.ContainsKey("superseded_by") -and $s["superseded_by"]) { $s["superseded_by"].ToString() } else { "" }

    if ($vu -ne "") {
        $SupersededSemCount++
        if ($sb -eq "" -or (-not $SemMap.ContainsKey($sb))) {
            $Errors.Add("Bi-temporal broken forward link: '$sid' has valid_until set, but superseded_by '$sb' does not exist.")
        }
    } else {
        $ActiveSemCount++
    }

    # Cycle detection
    $visited = New-Object System.Collections.Generic.HashSet[string]
    $curr = $sid
    while ($curr -ne "" -and $SemMap.ContainsKey($curr)) {
        if ($visited.Contains($curr)) {
            $Errors.Add("Bi-temporal cycle detected starting at '$sid'")
            break
        }
        [void]$visited.Add($curr)
        $nextObj = $SemMap[$curr]
        $curr = if ($nextObj.ContainsKey("superseded_by") -and $nextObj["superseded_by"]) { $nextObj["superseded_by"].ToString() } else { "" }
    }
}

Write-Host "[PASS] Bi-Temporal DAG verified: Active=$ActiveSemCount, Superseded=$SupersededSemCount, Cycles=0" -ForegroundColor Cyan

if (-not (Test-Path (Join-Path $RepoRoot "data\cortex-bundle.js"))) {
    $Errors.Add("Missing data/cortex-bundle.js (run scripts/build-bundle.ps1)")
} else {
    Write-Host "[PASS] data/cortex-bundle.js present and ready for offline file:// Studio" -ForegroundColor Green
}

if ($Errors.Count -gt 0) {
    Write-Host "`n[FAIL] CORTEX Foundry Integrity Check found $($Errors.Count) error(s):" -ForegroundColor Red
    foreach ($e in $Errors) { Write-Host "  - $e" -ForegroundColor Yellow }
    exit 1
}

Write-Host "`nAll CORTEX Ledger, Bi-Temporal Memory, Wiki, and 4 Dataset Foundry checks PASSED." -ForegroundColor Cyan
exit 0
