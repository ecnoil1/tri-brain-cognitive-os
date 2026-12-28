param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("AddSemantic", "Supersede", "AddEpisodic", "AddProcedural", "QueuePrism")]
    [string]$Action,

    [string]$TargetId = "",
    [string]$Topic = "",
    [string]$Claim = "",
    [string]$Category = "domain_insight",
    [int]$Importance = 4,
    [string]$Tags = "",
    [string]$Reason = "",
    [string]$SourceConvId = "",
    [string]$SourceTurnId = "",
    [string]$WikiSlug = "",
    [string]$PrismAtomId = "",
    [string]$Title = "",
    [string]$Summary = "",
    [string]$Procedure = ""
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$MemoryDir = Join-Path $RepoRoot "memory"
if (-not (Test-Path $MemoryDir)) {
    New-Item -ItemType Directory -Path $MemoryDir -Force | Out-Null
}

if (-not ("CortexFoundry.CortexCore" -as [type])) {
    $CsCode = [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot "CortexCore.cs"), [System.Text.Encoding]::UTF8)
    Add-Type -TypeDefinition $CsCode -ReferencedAssemblies "System.Web.Extensions"
}

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$NowIso = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
$TagArray = @($Tags -split "," | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne "" })

function Read-JsonlList([string]$Path) {
    $list = New-Object System.Collections.Generic.List[object]
    if (Test-Path $Path) {
        foreach ($line in [System.IO.File]::ReadLines($Path, [System.Text.Encoding]::UTF8)) {
            if ([string]::IsNullOrWhiteSpace($line)) { continue }
            $obj = [CortexFoundry.CortexCore]::ParseJsonObject($line)
            if ($obj) { $list.Add($obj) }
        }
    }
    return $list
}

function Write-JsonlList([string]$Path, $List) {
    $lines = New-Object System.Collections.Generic.List[string]
    foreach ($item in $List) {
        $lines.Add(($item | ConvertTo-Json -Compress -Depth 12))
    }
    [System.IO.File]::WriteAllLines($Path, $lines, $Utf8NoBom)
}

if ($Action -eq "AddSemantic" -or $Action -eq "Supersede") {
    $SemPath = Join-Path $MemoryDir "semantic.jsonl"
    $SemList = Read-JsonlList $SemPath
    $NewId = ("sem-{0:D4}" -f ($SemList.Count + 1))

    if ($Action -eq "Supersede") {
        if ([string]::IsNullOrWhiteSpace($TargetId)) {
            throw "Supersede requires -TargetId <existing-sem-id>"
        }
        $found = $false
        foreach ($item in $SemList) {
            if ($item["id"] -eq $TargetId) {
                $item["valid_until"] = $NowIso
                $item["superseded_by"] = $NewId
                if ([string]::IsNullOrWhiteSpace($Topic) -and $item.ContainsKey("topic")) {
                    $Topic = $item["topic"].ToString()
                }
                $found = $true
                break
            }
        }
        if (-not $found) {
            throw "Target semantic memory '$TargetId' not found in semantic.jsonl"
        }
    }

    $NewRecord = [ordered]@{
        id               = $NewId
        topic            = $Topic
        claim            = $Claim
        category         = $Category
        importance       = $Importance
        confidence       = 0.96
        tags             = $TagArray
        valid_from       = $NowIso
        valid_until      = $null
        supersedes       = if ($Action -eq "Supersede") { $TargetId } else { $null }
        superseded_by    = $null
        supersede_reason = if ($Action -eq "Supersede") { $Reason } else { $null }
        source_conv_id   = $SourceConvId
        source_turn_id   = $SourceTurnId
        wiki_slug        = $WikiSlug
        prism_atom_id    = $PrismAtomId
    }

    $SemList.Add($NewRecord)
    Write-JsonlList $SemPath $SemList
    Write-Host "[OK] Semantic memory '$NewId' committed ($Action)." -ForegroundColor Green
}
elseif ($Action -eq "AddEpisodic") {
    $EpPath = Join-Path $MemoryDir "episodic.jsonl"
    $EpList = Read-JsonlList $EpPath
    $NewId = ("ep-{0}-{1:D2}" -f (Get-Date).ToUniversalTime().ToString("yyyyMMdd"), ($EpList.Count + 1))
    $EpList.Add([ordered]@{
        id            = $NewId
        conv_id       = $SourceConvId
        conv_uri      = if ($SourceConvId) { "conversation://$SourceConvId" } else { "" }
        timestamp     = $NowIso
        title         = $Title
        summary       = $Summary
        key_decisions = @()
        breakthroughs = @()
        tags          = $TagArray
        prism_atoms   = if ($PrismAtomId) { @($PrismAtomId) } else { @() }
    })
    Write-JsonlList $EpPath $EpList
    Write-Host "[OK] Episodic memory '$NewId' recorded." -ForegroundColor Green
}
elseif ($Action -eq "AddProcedural") {
    $ProcPath = Join-Path $MemoryDir "procedural.jsonl"
    $ProcList = Read-JsonlList $ProcPath
    $NewId = ("proc-{0:D4}" -f ($ProcList.Count + 1))
    $ProcList.Add([ordered]@{
        id              = $NewId
        title           = $Title
        trigger_context = $Topic
        procedure       = $Procedure
        tags            = $TagArray
        evidence_count  = 1
        promoted_target = ""
        created_at      = $NowIso
    })
    Write-JsonlList $ProcPath $ProcList
    Write-Host "[OK] Procedural memory '$NewId' recorded." -ForegroundColor Green
}
elseif ($Action -eq "QueuePrism") {
    $QPath = Join-Path $MemoryDir "prism_queue.jsonl"
    $QList = Read-JsonlList $QPath
    $NewId = ("pq-{0:D3}" -f ($QList.Count + 1))
    $QList.Add([ordered]@{
        id             = $NewId
        concept        = $Title
        archetype_hint = $Category
        pain_point     = $Summary
        status         = "queued"
        source_conv_id = $SourceConvId
        created_at     = $NowIso
    })
    Write-JsonlList $QPath $QList
    Write-Host "[OK] Queued '$Title' ($NewId) for PRISM 5-Act Visual Compilation." -ForegroundColor Cyan
}
