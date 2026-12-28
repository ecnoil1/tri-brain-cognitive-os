param(
    [string]$PrismRoot = ""
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($PrismRoot)) {
    $PrismRoot = Join-Path (Split-Path -Parent $RepoRoot) "prism-knowledge-engine"
}
$MemoryDir = Join-Path $RepoRoot "memory"
$ProfilePath = Join-Path $MemoryDir "profile.json"
$QueuePath = Join-Path $MemoryDir "prism_queue.jsonl"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

if (-not ("CortexFoundry.CortexCore" -as [type])) {
    $CsCode = [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot "CortexCore.cs"), [System.Text.Encoding]::UTF8)
    Add-Type -TypeDefinition $CsCode -ReferencedAssemblies "System.Web.Extensions"
}

if (-not (Test-Path $PrismRoot)) {
    Write-Host "[WARN] Sibling PRISM repository not found at $PrismRoot" -ForegroundColor Yellow
    exit 0
}

$AtomsDir = Join-Path $PrismRoot "atoms"
$DiscoveredAtoms = New-Object System.Collections.Generic.List[object]
$AtomIds = New-Object System.Collections.Generic.HashSet[string]

foreach ($f in (Get-ChildItem -Path $AtomsDir -Filter "*.js" | Where-Object { $_.Name -ne "registry.js" })) {
    $raw = [System.IO.File]::ReadAllText($f.FullName, [System.Text.Encoding]::UTF8)
    $idMatch = [regex]::Match($raw, "\bid\s*:\s*['""]([a-z0-9\-]+)['""]")
    $titleMatch = [regex]::Match($raw, "\btitle\s*:\s*['""]([^'""]+)['""]")
    $domMatch = [regex]::Match($raw, "\bdomainLabel\s*:\s*['""]([^'""]+)['""]")

    if ($idMatch.Success) {
        $aid = $idMatch.Groups[1].Value
        $atitle = if ($titleMatch.Success) { $titleMatch.Groups[1].Value } else { $aid }
        $adom = if ($domMatch.Success) { ($domMatch.Groups[1].Value -split " ")[0] } else { "A1" }
        [void]$AtomIds.Add($aid)
        $DiscoveredAtoms.Add([ordered]@{
            atom_id   = $aid
            archetype = $adom
            title     = $atitle
            rel_path  = "../prism-knowledge-engine/atoms/" + $f.Name
        })
    }
}

if (Test-Path $ProfilePath) {
    $prof = [System.IO.File]::ReadAllText($ProfilePath, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
    if ($prof) {
        $prof | Add-Member -NotePropertyName "anchored_mental_models" -NotePropertyValue ($DiscoveredAtoms.ToArray()) -Force
        $prof | Add-Member -NotePropertyName "updated_at" -NotePropertyValue ((Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")) -Force
        [System.IO.File]::WriteAllText($ProfilePath, ($prof | ConvertTo-Json -Depth 10), $Utf8NoBom)
    }
}

Write-Host "[OK] Twin-Engine Sync completed: Linked $($DiscoveredAtoms.Count) verified PRISM Cognitive Atom(s) into CORTEX profile.json." -ForegroundColor Cyan
