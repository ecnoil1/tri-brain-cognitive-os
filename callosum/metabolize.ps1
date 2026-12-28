param(
    [string]$BrainRoot = ""
)

$ErrorActionPreference = "Stop"
if ([string]::IsNullOrWhiteSpace($BrainRoot)) { $BrainRoot = Split-Path -Parent $PSScriptRoot }
$CortexRoot = Join-Path $BrainRoot "cortex-memory-foundry"
$NexusRoot = Join-Path $BrainRoot "prefrontal-nexus"
$CallosumDir = Join-Path $BrainRoot "callosum"
if (-not (Test-Path $CallosumDir)) { New-Item -ItemType Directory -Path $CallosumDir -Force | Out-Null }

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$NexusMathCs = Join-Path $NexusRoot "scripts\NexusMath.cs"
if (-not ("NexusFoundry.NexusMath" -as [type])) {
    Add-Type -TypeDefinition ([System.IO.File]::ReadAllText($NexusMathCs, [System.Text.Encoding]::UTF8)) -ReferencedAssemblies "System.Web.Extensions"
}

$SemPath = Join-Path $CortexRoot "memory\semantic.jsonl"
$AllSem = New-Object System.Collections.Generic.List[object]
if (Test-Path $SemPath) {
    foreach ($line in [System.IO.File]::ReadLines($SemPath, [System.Text.Encoding]::UTF8)) {
        if ([string]::IsNullOrWhiteSpace($line)) { continue }
        $o = [NexusFoundry.NexusMath]::ParseJsonObject($line)
        if ($o) { $AllSem.Add($o) }
    }
}

$NowUtc = (Get-Date).ToUniversalTime()
$Evaluated = New-Object System.Collections.Generic.List[object]
$CategoryClusters = @{}

$HotCount = 0
$WarmCount = 0
$ColdCount = 0
$ArchivedSuperseded = 0

foreach ($m in $AllSem) {
    $isSup = ($m.ContainsKey("valid_until") -and $m["valid_until"] -ne $null -and $m["valid_until"].ToString() -ne "")
    if ($isSup) {
        $ArchivedSuperseded++
        continue
    }

    $id = $m["id"].ToString()
    $imp = if ($m.ContainsKey("importance") -and $m["importance"] -ne $null) { [double]$m["importance"] } else { 3.0 }
    $cat = if ($m.ContainsKey("category") -and $m["category"]) { $m["category"].ToString() } else { "general" }

    # Age in days since valid_from
    $ageDays = 0.0
    if ($m.ContainsKey("valid_from") -and $m["valid_from"]) {
        try {
            $vf = [DateTime]::Parse($m["valid_from"].ToString()).ToUniversalTime()
            $ageDays = [Math]::Max(0.0, ($NowUtc - $vf).TotalDays)
        } catch { $ageDays = 0.0 }
    }

    # Compute structural graph degree (tags + wiki link + prism link + supersede evolution chain)
    $degree = 1
    if ($m.ContainsKey("tags") -and $m["tags"]) { $degree += @($m["tags"]).Count }
    if ($m.ContainsKey("wiki_slug") -and $m["wiki_slug"]) { $degree += 2 }
    if ($m.ContainsKey("prism_atom_id") -and $m["prism_atom_id"]) { $degree += 3 }
    if ($m.ContainsKey("supersedes") -and $m["supersedes"]) { $degree += 2 }

    # Synaptic Vitality Formula: V(m,t) = exp(-age / (14 * imp)) * (1 + 0.35 * ln(1 + degree)) * value_weight
    $stabilityDays = [Math]::Max(7.0, 14.0 * $imp)
    $decay = [Math]::Exp(-$ageDays / $stabilityDays)
    $graphSupport = 1.0 + 0.35 * [Math]::Log(1.0 + $degree)
    $valueWeight = if ($imp -ge 5) { 1.25 } elseif ($imp -ge 4) { 1.1 } else { 0.95 }
    $vitality = [Math]::Round($decay * $graphSupport * $valueWeight, 4)

    $tier = if ($vitality -ge 1.65) { "hot" } elseif ($vitality -ge 1.15) { "warm" } else { "cold" }
    if ($tier -eq "hot") { $HotCount++ } elseif ($tier -eq "warm") { $WarmCount++ } else { $ColdCount++ }

    $Evaluated.Add([ordered]@{
        id           = $id
        topic        = $m["topic"]
        category     = $cat
        importance   = $imp
        age_days     = [Math]::Round($ageDays, 2)
        graph_degree = $degree
        vitality     = $vitality
        tier         = $tier
    })

    if (-not $CategoryClusters.ContainsKey($cat)) {
        $CategoryClusters[$cat] = New-Object System.Collections.Generic.List[string]
    }
    $CategoryClusters[$cat].Add($id)
}

# Detect Schema Abstraction candidates (clusters with >= 2 active memories in same domain/category)
$SchemaCandidates = New-Object System.Collections.Generic.List[object]
foreach ($ck in $CategoryClusters.Keys) {
    $ids = $CategoryClusters[$ck]
    if ($ids.Count -ge 2) {
        $SchemaCandidates.Add([ordered]@{
            category    = $ck
            member_ids  = @($ids)
            count       = $ids.Count
            recommended = if ($ids.Count -ge 3) { "ready_for_schema_compression" } else { "monitoring_cluster" }
        })
    }
}

$Report = [ordered]@{
    computed_at         = $NowUtc.ToString("yyyy-MM-ddTHH:mm:ssZ")
    active_total        = $Evaluated.Count
    superseded_archived = $ArchivedSuperseded
    tiers               = [ordered]@{
        hot  = $HotCount
        warm = $WarmCount
        cold = $ColdCount
    }
    schema_candidates   = @($SchemaCandidates.ToArray())
    memories            = @($Evaluated.ToArray() | Sort-Object -Descending { [double]$_["vitality"] })
}

$OutPath = Join-Path $CallosumDir "metabolism-report.json"
[System.IO.File]::WriteAllText($OutPath, ($Report | ConvertTo-Json -Depth 8), $Utf8NoBom)

Write-Host "[OK] Synaptic Metabolism complete: Hot=$HotCount | Warm=$WarmCount | Cold=$ColdCount | Superseded=$ArchivedSuperseded | SchemaClusters=$($SchemaCandidates.Count)" -ForegroundColor Cyan
