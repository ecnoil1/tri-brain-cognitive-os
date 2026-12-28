param(
    [string]$Query = "",
    [int]$TopK = 6,
    [switch]$IncludeSuperseded,
    [switch]$IncludeRawTurns,
    [ValidateSet("Text", "Json")]
    [string]$Format = "Text"
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$MemoryDir = Join-Path $RepoRoot "memory"
$LedgerDir = Join-Path $RepoRoot "ledger"

if (-not ("CortexFoundry.CortexCore" -as [type])) {
    $CsCode = [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot "CortexCore.cs"), [System.Text.Encoding]::UTF8)
    Add-Type -TypeDefinition $CsCode -ReferencedAssemblies "System.Web.Extensions"
}

function Load-JsonlDocs([string]$Path, [string]$MemLayer) {
    $docs = New-Object "System.Collections.Generic.List[System.Collections.Generic.Dictionary[string,object]]"
    if (-not (Test-Path $Path)) { return $docs }
    foreach ($line in [System.IO.File]::ReadLines($Path, [System.Text.Encoding]::UTF8)) {
        if ([string]::IsNullOrWhiteSpace($line)) { continue }
        $obj = [CortexFoundry.CortexCore]::ParseJsonObject($line)
        if ($obj) {
            $obj["_layer"] = $MemLayer
            $docs.Add($obj)
        }
    }
    return $docs
}

$AllSemantic = Load-JsonlDocs (Join-Path $MemoryDir "semantic.jsonl") "semantic"
$SemanticById = @{}
foreach ($s in $AllSemantic) {
    if ($s.ContainsKey("id")) { $SemanticById[$s["id"].ToString()] = $s }
}

$CandidatePool = New-Object "System.Collections.Generic.List[System.Collections.Generic.Dictionary[string,object]]"
foreach ($s in $AllSemantic) {
    $isSuperseded = ($s.ContainsKey("valid_until") -and $s["valid_until"] -ne $null -and $s["valid_until"].ToString() -ne "")
    if ($IncludeSuperseded -or (-not $isSuperseded)) {
        $CandidatePool.Add($s)
    }
}

foreach ($ep in (Load-JsonlDocs (Join-Path $MemoryDir "episodic.jsonl") "episodic")) {
    $CandidatePool.Add($ep)
}
foreach ($pr in (Load-JsonlDocs (Join-Path $MemoryDir "procedural.jsonl") "procedural")) {
    $CandidatePool.Add($pr)
}
if ($IncludeRawTurns) {
    foreach ($tr in (Load-JsonlDocs (Join-Path $LedgerDir "turns.jsonl") "raw_turn")) {
        $CandidatePool.Add($tr)
    }
}

$Hits = [CortexFoundry.CortexCore]::SearchDocuments($Query, $CandidatePool, $TopK)

# Attach bi-temporal lineage trace to semantic hits
$Enriched = New-Object System.Collections.Generic.List[object]
foreach ($h in $Hits) {
    $lineage = @()
    if ($h["_layer"] -eq "semantic" -and $h.ContainsKey("supersedes") -and $h["supersedes"]) {
        $prevId = $h["supersedes"].ToString()
        $guard = 0
        while ($prevId -and $SemanticById.ContainsKey($prevId) -and $guard -lt 8) {
            $prevObj = $SemanticById[$prevId]
            $lineage += ("[{0} Superseded] {1}" -f $prevId, $prevObj["claim"])
            $prevId = if ($prevObj.ContainsKey("supersedes") -and $prevObj["supersedes"]) { $prevObj["supersedes"].ToString() } else { "" }
            $guard++
        }
    }
    $h["_lineage"] = $lineage
    $Enriched.Add($h)
}

if ($Format -eq "Json") {
    Write-Output ($Enriched | ConvertTo-Json -Depth 10)
    exit 0
}

Write-Host "=== CORTEX Hybrid Memory Retrieval (Query: '$Query' | Hits: $($Enriched.Count) / Pool: $($CandidatePool.Count)) ===" -ForegroundColor Cyan
foreach ($item in $Enriched) {
    $layer = $item["_layer"]
    $score = $item["_score"]
    $id = if ($item.ContainsKey("id")) { $item["id"] } elseif ($item.ContainsKey("turn_id")) { $item["turn_id"] } else { "?" }
    $status = if ($item.ContainsKey("valid_until") -and $item["valid_until"]) { "SUPERSEDED -> $($item['superseded_by'])" } else { "ACTIVE" }

    $heading = if ($item.ContainsKey("topic") -and $item["topic"]) { $item["topic"] }
               elseif ($item.ContainsKey("title") -and $item["title"]) { $item["title"] }
               else { $layer }
    $body = if ($item.ContainsKey("claim")) { $item["claim"] }
            elseif ($item.ContainsKey("summary")) { $item["summary"] }
            elseif ($item.ContainsKey("procedure")) { $item["procedure"] }
            elseif ($item.ContainsKey("user_prompt")) { "Q: $($item['user_prompt'])" }
            else { "" }

    Write-Host ("`n[{0}] ({1} | {2} | score={3}) {4}" -f $id, $layer, $status, $score, $heading) -ForegroundColor Green
    Write-Host "  $body"
    if ($item.ContainsKey("supersede_reason") -and $item["supersede_reason"]) {
        Write-Host "  [Evolution Reason]: $($item['supersede_reason'])" -ForegroundColor Yellow
    }
    foreach ($anc in $item["_lineage"]) {
        Write-Host "  <- $anc" -ForegroundColor DarkGray
    }
}
