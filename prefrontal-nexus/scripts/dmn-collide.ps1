param(
    [int]$TopN = 6,
    [string]$CortexRoot = "",
    [string]$PrismRoot = "",
    [switch]$AsJson
)

$ErrorActionPreference = "Stop"
$ParentBrainRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
if ([string]::IsNullOrWhiteSpace($CortexRoot)) { $CortexRoot = Join-Path $ParentBrainRoot "cortex-memory-foundry" }
if ([string]::IsNullOrWhiteSpace($PrismRoot)) { $PrismRoot = Join-Path $ParentBrainRoot "prism-knowledge-engine" }

if (-not ("NexusFoundry.NexusMath" -as [type])) {
    $CsCode = [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot "NexusMath.cs"), [System.Text.Encoding]::UTF8)
    Add-Type -TypeDefinition $CsCode -ReferencedAssemblies "System.Web.Extensions"
}

$Concepts = New-Object "System.Collections.Generic.List[System.Collections.Generic.Dictionary[string,object]]"

# 1. Load active semantic memories from CORTEX
$SemPath = Join-Path $CortexRoot "memory\semantic.jsonl"
if (Test-Path $SemPath) {
    foreach ($line in [System.IO.File]::ReadLines($SemPath, [System.Text.Encoding]::UTF8)) {
        if ([string]::IsNullOrWhiteSpace($line)) { continue }
        $obj = [NexusFoundry.NexusMath]::ParseJsonObject($line)
        if ($obj -and (-not ($obj.ContainsKey("valid_until") -and $obj["valid_until"]))) {
            $d = New-Object "System.Collections.Generic.Dictionary[string,object]"
            $d["id"] = $obj["id"].ToString()
            $d["title"] = $obj["topic"].ToString()
            $d["summary"] = $obj["claim"].ToString()
            $d["domain"] = if ($obj.ContainsKey("category")) { $obj["category"].ToString() } else { "cortex" }
            $Concepts.Add($d)
        }
    }
}

# 2. Load PRISM Cognitive Atoms
$AtomsDir = Join-Path $PrismRoot "atoms"
if (Test-Path $AtomsDir) {
    foreach ($f in (Get-ChildItem -Path $AtomsDir -Filter "*.js" | Where-Object { $_.Name -ne "registry.js" })) {
        $raw = [System.IO.File]::ReadAllText($f.FullName, [System.Text.Encoding]::UTF8)
        $idM = [regex]::Match($raw, "\bid\s*:\s*['""]([a-z0-9\-]+)['""]")
        $tiM = [regex]::Match($raw, "\btitle\s*:\s*['""]([^'""]+)['""]")
        $dmM = [regex]::Match($raw, "\bdomain\s*:\s*['""]([^'""]+)['""]")
        $esM = [regex]::Match($raw, "\bessence\s*:\s*['""]([^'""]+)['""]")
        if ($idM.Success) {
            $d = New-Object "System.Collections.Generic.Dictionary[string,object]"
            $d["id"] = "prism:" + $idM.Groups[1].Value
            $d["title"] = if ($tiM.Success) { $tiM.Groups[1].Value } else { $idM.Groups[1].Value }
            $d["summary"] = if ($esM.Success) { $esM.Groups[1].Value } else { "" }
            $d["domain"] = if ($dmM.Success) { $dmM.Groups[1].Value } else { "prism" }
            $Concepts.Add($d)
        }
    }
}

$Pairs = [NexusFoundry.NexusMath]::MineDmnCollisionPairs($Concepts, $TopN)

if ($AsJson) {
    Write-Output ($Pairs | ConvertTo-Json -Depth 8)
    exit 0
}

Write-Host "=== PREFRONTAL-NEXUS DMN Remote-Analogy Collision Miner (Pool=$($Concepts.Count) concepts -> Top $($Pairs.Count) Distant Pairs) ===" -ForegroundColor Cyan
$rank = 0
foreach ($p in $Pairs) {
    $rank++
    Write-Host ("`n#{0} [Lexical Distance = {1}] Bridge: {2}" -f $rank, $p["lexical_distance"], $p["suggested_bridge"]) -ForegroundColor Yellow
    Write-Host ("   Concept A ({0}): {1}" -f $p["concept_a_domain"], $p["concept_a_title"]) -ForegroundColor Green
    Write-Host ("   Concept B ({0}): {1}" -f $p["concept_b_domain"], $p["concept_b_title"]) -ForegroundColor Cyan
}
