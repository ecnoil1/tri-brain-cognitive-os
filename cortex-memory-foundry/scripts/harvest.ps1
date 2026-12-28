param(
    [string]$BrainDir = "",
    [string]$InboxDir = "",
    [switch]$ForceRebuild
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($BrainDir)) {
    $BrainDir = Join-Path $env:USERPROFILE ".gemini\antigravity\brain"
}
if ([string]::IsNullOrWhiteSpace($InboxDir)) {
    $InboxDir = Join-Path $RepoRoot "inbox"
}
$LedgerDir = Join-Path $RepoRoot "ledger"
if (-not (Test-Path $LedgerDir)) {
    New-Item -ItemType Directory -Path $LedgerDir -Force | Out-Null
}

# Load embedded .NET C# Core Engine
if (-not ("CortexFoundry.CortexCore" -as [type])) {
    $CsCode = [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot "CortexCore.cs"), [System.Text.Encoding]::UTF8)
    Add-Type -TypeDefinition $CsCode -ReferencedAssemblies "System.Web.Extensions"
}

$SessionsPath = Join-Path $LedgerDir "sessions.jsonl"
$TurnsPath = Join-Path $LedgerDir "turns.jsonl"
$WatermarksPath = Join-Path $LedgerDir "watermarks.json"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

# Load existing sessions, turns, and watermarks
$SessionMap = @{}
if ((-not $ForceRebuild) -and (Test-Path $SessionsPath)) {
    foreach ($line in [System.IO.File]::ReadLines($SessionsPath, [System.Text.Encoding]::UTF8)) {
        if ([string]::IsNullOrWhiteSpace($line)) { continue }
        $obj = [CortexFoundry.CortexCore]::ParseJsonObject($line)
        if ($obj -and $obj.ContainsKey("conv_id")) {
            $SessionMap[$obj["conv_id"].ToString()] = $obj
        }
    }
}

$TurnMap = [ordered]@{}
if ((-not $ForceRebuild) -and (Test-Path $TurnsPath)) {
    foreach ($line in [System.IO.File]::ReadLines($TurnsPath, [System.Text.Encoding]::UTF8)) {
        if ([string]::IsNullOrWhiteSpace($line)) { continue }
        $obj = [CortexFoundry.CortexCore]::ParseJsonObject($line)
        if ($obj -and $obj.ContainsKey("turn_id")) {
            $TurnMap[$obj["turn_id"].ToString()] = $obj
        }
    }
}

$Watermarks = @{}
if ((-not $ForceRebuild) -and (Test-Path $WatermarksPath)) {
    $wmRaw = [System.IO.File]::ReadAllText($WatermarksPath, [System.Text.Encoding]::UTF8)
    $parsedWm = [CortexFoundry.CortexCore]::ParseJsonObject($wmRaw)
    if ($parsedWm) {
        foreach ($k in $parsedWm.Keys) { $Watermarks[$k] = $parsedWm[$k] }
    }
}

$HarvestedSessions = 0
$HarvestedTurns = 0

# ============================================================================
# SOURCE 1: ANTIGRAVITY NATIVE BRAIN TRANSCRIPTS
# ============================================================================
if (Test-Path $BrainDir) {
    $ConvDirs = Get-ChildItem -Directory $BrainDir
    foreach ($dir in $ConvDirs) {
        $ConvId = $dir.Name
        $LogsDir = Join-Path $dir.FullName ".system_generated\logs"
        $FullLog = Join-Path $LogsDir "transcript_full.jsonl"
        $CompactLog = Join-Path $LogsDir "transcript.jsonl"
        $TargetLog = if (Test-Path $FullLog) { $FullLog } elseif (Test-Path $CompactLog) { $CompactLog } else { "" }

        if ([string]::IsNullOrEmpty($TargetLog)) { continue }

        $FileInfo = Get-Item $TargetLog
        $Signature = "$($FileInfo.Length)-$($FileInfo.LastWriteTimeUtc.Ticks)"
        if ((-not $ForceRebuild) -and $Watermarks.ContainsKey($ConvId) -and ($Watermarks[$ConvId] -eq $Signature)) {
            continue
        }

        $StartedAt = ""
        $UpdatedAt = ""
        $TotalInTokens = 0L
        $TotalOutTokens = 0L
        $TotalSteps = 0
        $ModelsSet = New-Object System.Collections.Generic.HashSet[string]
        $TurnsForConv = New-Object System.Collections.Generic.List[object]

        $CurTurnIdx = 0
        $CurUserPrompt = ""
        $CurTurnTime = ""
        $CurStepStart = 0
        $CurStepEnd = 0
        $CurThinking = ""
        $CurResponses = New-Object System.Collections.Generic.List[string]
        $CurTools = New-Object System.Collections.Generic.List[string]
        $CurModel = ""
        $InActiveTurn = $false

        foreach ($line in [System.IO.File]::ReadLines($TargetLog, [System.Text.Encoding]::UTF8)) {
            if ([string]::IsNullOrWhiteSpace($line)) { continue }
            $step = $null
            try { $step = [CortexFoundry.CortexCore]::ParseJsonObject($line) } catch { continue }
            if (-not $step) { continue }

            $TotalSteps++
            $stepIdx = if ($step.ContainsKey("step_index")) { [int]$step["step_index"] } else { $TotalSteps - 1 }
            $createdAt = if ($step.ContainsKey("created_at") -and $step["created_at"]) { $step["created_at"].ToString() } else { "" }
            if ([string]::IsNullOrEmpty($StartedAt) -and $createdAt) { $StartedAt = $createdAt }
            if ($createdAt) { $UpdatedAt = $createdAt }

            $type = if ($step.ContainsKey("type") -and $step["type"]) { $step["type"].ToString() } else { "" }

            if ($type -eq "USER_INPUT") {
                # Flush previous turn if open
                if ($InActiveTurn -and (-not [string]::IsNullOrWhiteSpace($CurUserPrompt))) {
                    $turnId = ("{0}-turn-{1:D2}" -f $ConvId.Substring(0, [Math]::Min(8, $ConvId.Length)), $CurTurnIdx)
                    $finalResp = ($CurResponses -join "`n`n").Trim()
                    $turnObj = [ordered]@{
                        turn_id            = $turnId
                        conv_id            = $ConvId
                        source_platform    = "antigravity"
                        turn_index         = $CurTurnIdx
                        timestamp          = $CurTurnTime
                        user_prompt        = $CurUserPrompt
                        thinking_summary   = $CurThinking
                        tools_invoked      = @($CurTools)
                        assistant_response = $finalResp
                        model              = $CurModel
                        step_span          = @($CurStepStart, $CurStepEnd)
                    }
                    $TurnsForConv.Add($turnObj)
                }

                $CurTurnIdx++
                $rawContent = if ($step.ContainsKey("content") -and $step["content"]) { $step["content"].ToString() } else { "" }
                $CurUserPrompt = [CortexFoundry.CortexCore]::ExtractUserRequest($rawContent)
                $CurTurnTime = $createdAt
                $CurStepStart = $stepIdx
                $CurStepEnd = $stepIdx
                $CurThinking = ""
                $CurResponses = New-Object System.Collections.Generic.List[string]
                $CurTools = New-Object System.Collections.Generic.List[string]
                $CurModel = ""
                $InActiveTurn = $true
            }
            elseif ($type -eq "PLANNER_RESPONSE") {
                $CurStepEnd = $stepIdx
                if ($step.ContainsKey("model") -and $step["model"]) {
                    $mName = $step["model"].ToString()
                    $CurModel = $mName
                    [void]$ModelsSet.Add($mName)
                }
                if ($step.ContainsKey("input_tokens") -and $step["input_tokens"] -ne $null) {
                    $TotalInTokens += [long]$step["input_tokens"]
                }
                if ($step.ContainsKey("output_tokens") -and $step["output_tokens"] -ne $null) {
                    $TotalOutTokens += [long]$step["output_tokens"]
                }
                if ([string]::IsNullOrEmpty($CurThinking) -and $step.ContainsKey("thinking") -and $step["thinking"]) {
                    $th = $step["thinking"].ToString().Trim()
                    if ($th.Length -gt 360) { $th = $th.Substring(0, 360) + "..." }
                    $CurThinking = $th
                }
                if ($step.ContainsKey("tool_calls") -and $step["tool_calls"]) {
                    foreach ($tc in $step["tool_calls"]) {
                        if ($tc -ne $null -and $tc.ContainsKey("name") -and $tc["name"]) {
                            $tName = $tc["name"].ToString()
                            if (-not $CurTools.Contains($tName)) { $CurTools.Add($tName) }
                        }
                    }
                }
                if ($step.ContainsKey("content") -and $step["content"]) {
                    $respTxt = $step["content"].ToString().Trim()
                    if (-not [string]::IsNullOrWhiteSpace($respTxt)) {
                        $CurResponses.Add($respTxt)
                    }
                }
            }
            else {
                $CurStepEnd = $stepIdx
            }
        }

        # Flush final turn
        if ($InActiveTurn -and (-not [string]::IsNullOrWhiteSpace($CurUserPrompt))) {
            $turnId = ("{0}-turn-{1:D2}" -f $ConvId.Substring(0, [Math]::Min(8, $ConvId.Length)), $CurTurnIdx)
            $finalResp = ($CurResponses -join "`n`n").Trim()
            $turnObj = [ordered]@{
                turn_id            = $turnId
                conv_id            = $ConvId
                source_platform    = "antigravity"
                turn_index         = $CurTurnIdx
                timestamp          = $CurTurnTime
                user_prompt        = $CurUserPrompt
                thinking_summary   = $CurThinking
                tools_invoked      = @($CurTools)
                assistant_response = $finalResp
                model              = $CurModel
                step_span          = @($CurStepStart, $CurStepEnd)
            }
            $TurnsForConv.Add($turnObj)
        }

        # Collect user-facing artifacts generated in brain/<conv-id>
        $Artifacts = @(
            Get-ChildItem -File $dir.FullName -ErrorAction SilentlyContinue |
            Select-Object -ExpandProperty Name
        )

        $DerivedTitle = $ConvId
        if ($TurnsForConv.Count -gt 0) {
            $firstPrompt = $TurnsForConv[0].user_prompt -replace "[\r\n]+", " "
            $DerivedTitle = if ($firstPrompt.Length -gt 42) { $firstPrompt.Substring(0, 42) + "..." } else { $firstPrompt }
        }

        $AnsweredCount = @($TurnsForConv | Where-Object { -not [string]::IsNullOrWhiteSpace($_.assistant_response) }).Count

        $SessionObj = [ordered]@{
            conv_id              = $ConvId
            source_platform      = "antigravity"
            conv_uri             = "conversation://$ConvId"
            title                = $DerivedTitle
            started_at           = $StartedAt
            updated_at           = $UpdatedAt
            user_turn_count      = $TurnsForConv.Count
            assistant_turn_count = $AnsweredCount
            total_steps          = $TotalSteps
            models_used          = @($ModelsSet)
            total_input_tokens   = $TotalInTokens
            total_output_tokens  = $TotalOutTokens
            artifacts_generated  = $Artifacts
            content_hash         = [CortexFoundry.CortexCore]::ComputeSha256($Signature)
        }

        $SessionMap[$ConvId] = $SessionObj
        foreach ($t in $TurnsForConv) {
            $TurnMap[$t.turn_id] = $t
            $HarvestedTurns++
        }
        $Watermarks[$ConvId] = $Signature
        $HarvestedSessions++
    }
}

# ============================================================================
# SOURCE 2: EXTERNAL INBOX IMPORTER (ChatGPT / Claude / JSONL / Markdown)
# ============================================================================
if (Test-Path $InboxDir) {
    $InboxFiles = Get-ChildItem -File $InboxDir | Where-Object { $_.Name -ne "README.md" }
    foreach ($f in $InboxFiles) {
        $WmKey = "inbox::" + $f.Name
        $Sig = "$($f.Length)-$($f.LastWriteTimeUtc.Ticks)"
        if ((-not $ForceRebuild) -and $Watermarks.ContainsKey($WmKey) -and ($Watermarks[$WmKey] -eq $Sig)) {
            continue
        }

        $Ext = $f.Extension.ToLowerInvariant()
        $Raw = [System.IO.File]::ReadAllText($f.FullName, [System.Text.Encoding]::UTF8)

        if ($Ext -eq ".md") {
            $SlugId = "ext-md-" + ([CortexFoundry.CortexCore]::ComputeSha256($f.Name).Substring(7, 10))
            $TurnId = "$SlugId-turn-01"
            $TitleLine = ($Raw -split "[\r\n]+" | Where-Object { $_.Trim() -ne "" } | Select-Object -First 1) -replace "^#+\s*", ""
            $IsoNow = $f.LastWriteTimeUtc.ToString("yyyy-MM-ddTHH:mm:ssZ")

            $TurnMap[$TurnId] = [ordered]@{
                turn_id            = $TurnId
                conv_id            = $SlugId
                source_platform    = "markdown-inbox"
                turn_index         = 1
                timestamp          = $IsoNow
                user_prompt        = $TitleLine
                thinking_summary   = ""
                tools_invoked      = @()
                assistant_response = $Raw.Trim()
                model              = "human-note"
                step_span          = @(0, 1)
            }
            $SessionMap[$SlugId] = [ordered]@{
                conv_id              = $SlugId
                source_platform      = "markdown-inbox"
                conv_uri             = "file:///" + ($f.FullName -replace "\\", "/")
                title                = $TitleLine
                started_at           = $IsoNow
                updated_at           = $IsoNow
                user_turn_count      = 1
                assistant_turn_count = 1
                total_steps          = 1
                models_used          = @("human-note")
                total_input_tokens   = 0
                total_output_tokens  = 0
                artifacts_generated  = @($f.Name)
                content_hash         = [CortexFoundry.CortexCore]::ComputeSha256($Raw)
            }
            $Watermarks[$WmKey] = $Sig
            $HarvestedSessions++
            $HarvestedTurns++
        }
        elseif ($Ext -eq ".jsonl") {
            $lineNo = 0
            foreach ($jLine in ($Raw -split "[\r\n]+")) {
                if ([string]::IsNullOrWhiteSpace($jLine)) { continue }
                $lineNo++
                $item = [CortexFoundry.CortexCore]::ParseJsonObject($jLine)
                if (-not $item) { continue }
                $Cid = if ($item.ContainsKey("id")) { $item["id"].ToString() } else { "ext-jsonl-$($f.BaseName)-$lineNo" }
                $Title = if ($item.ContainsKey("title")) { $item["title"].ToString() } else { "$($f.BaseName) #$lineNo" }
                $IsoTime = $f.LastWriteTimeUtc.ToString("yyyy-MM-ddTHH:mm:ssZ")

                $tCount = 0
                if ($item.ContainsKey("messages") -and $item["messages"]) {
                    $pendingUser = ""
                    foreach ($msg in $item["messages"]) {
                        $role = $msg["role"].ToString()
                        $txt = $msg["content"].ToString()
                        if ($role -eq "user" -or $role -eq "human") {
                            $pendingUser = $txt
                        } elseif (($role -eq "assistant" -or $role -eq "gpt") -and $pendingUser) {
                            $tCount++
                            $tid = "$Cid-turn-$("{0:D2}" -f $tCount)"
                            $TurnMap[$tid] = [ordered]@{
                                turn_id            = $tid
                                conv_id            = $Cid
                                source_platform    = "external-jsonl"
                                turn_index         = $tCount
                                timestamp          = $IsoTime
                                user_prompt        = $pendingUser
                                thinking_summary   = ""
                                tools_invoked      = @()
                                assistant_response = $txt
                                model              = "external-llm"
                                step_span          = @(0, 1)
                            }
                            $HarvestedTurns++
                            $pendingUser = ""
                        }
                    }
                }
                $SessionMap[$Cid] = [ordered]@{
                    conv_id              = $Cid
                    source_platform      = "external-jsonl"
                    conv_uri             = "file:///" + ($f.FullName -replace "\\", "/")
                    title                = $Title
                    started_at           = $IsoTime
                    updated_at           = $IsoTime
                    user_turn_count      = $tCount
                    assistant_turn_count = $tCount
                    total_steps          = $tCount * 2
                    models_used          = @("external-llm")
                    total_input_tokens   = 0
                    total_output_tokens  = 0
                    artifacts_generated  = @()
                    content_hash         = [CortexFoundry.CortexCore]::ComputeSha256($jLine)
                }
                $HarvestedSessions++
            }
            $Watermarks[$WmKey] = $Sig
        }
        elseif ($Ext -eq ".json") {
            $parsedAny = [CortexFoundry.CortexCore]::ParseJsonAny($Raw)
            $convItems = if ($parsedAny -is [System.Collections.IEnumerable] -and -not ($parsedAny -is [System.Collections.IDictionary])) { $parsedAny } else { @($parsedAny) }
            $cIdx = 0
            foreach ($conv in $convItems) {
                if (-not $conv) { continue }
                $cIdx++
                $Cid = if ($conv.ContainsKey("uuid")) { "claude-" + $conv["uuid"].ToString().Substring(0, 8) }
                       elseif ($conv.ContainsKey("id")) { "ext-" + $conv["id"].ToString() }
                       else { "ext-json-$($f.BaseName)-$cIdx" }
                $Title = if ($conv.ContainsKey("title") -and $conv["title"]) { $conv["title"].ToString() }
                         elseif ($conv.ContainsKey("name") -and $conv["name"]) { $conv["name"].ToString() }
                         else { "$($f.BaseName) #$cIdx" }
                $IsoTime = $f.LastWriteTimeUtc.ToString("yyyy-MM-ddTHH:mm:ssZ")
                $tCount = 0

                # Claude chat_messages format
                if ($conv.ContainsKey("chat_messages") -and $conv["chat_messages"]) {
                    $pendingUser = ""
                    foreach ($cm in $conv["chat_messages"]) {
                        $sender = if ($cm.ContainsKey("sender")) { $cm["sender"].ToString() } else { "" }
                        $txt = if ($cm.ContainsKey("text") -and $cm["text"]) { $cm["text"].ToString() } else { "" }
                        if ($sender -eq "human") { $pendingUser = $txt }
                        elseif ($sender -eq "assistant" -and $pendingUser) {
                            $tCount++
                            $tid = "$Cid-turn-$("{0:D2}" -f $tCount)"
                            $TurnMap[$tid] = [ordered]@{
                                turn_id = $tid; conv_id = $Cid; source_platform = "claude-export"
                                turn_index = $tCount; timestamp = $IsoTime; user_prompt = $pendingUser
                                thinking_summary = ""; tools_invoked = @(); assistant_response = $txt
                                model = "claude"; step_span = @(0, 1)
                            }
                            $HarvestedTurns++
                            $pendingUser = ""
                        }
                    }
                }
                # ChatGPT mapping tree format
                elseif ($conv.ContainsKey("mapping") -and $conv["mapping"]) {
                    $mapping = $conv["mapping"]
                    $pendingUser = ""
                    foreach ($nodeKey in $mapping.Keys) {
                        $node = $mapping[$nodeKey]
                        if (-not ($node -and $node.ContainsKey("message") -and $node["message"])) { continue }
                        $msg = $node["message"]
                        $author = if ($msg.ContainsKey("author") -and $msg["author"]) { $msg["author"]["role"].ToString() } else { "" }
                        $parts = if ($msg.ContainsKey("content") -and $msg["content"] -and $msg["content"].ContainsKey("parts")) { $msg["content"]["parts"] } else { @() }
                        $txt = ($parts | Where-Object { $_ -is [string] }) -join "`n"
                        if ([string]::IsNullOrWhiteSpace($txt)) { continue }
                        if ($author -eq "user") { $pendingUser = $txt }
                        elseif ($author -eq "assistant" -and $pendingUser) {
                            $tCount++
                            $tid = "$Cid-turn-$("{0:D2}" -f $tCount)"
                            $TurnMap[$tid] = [ordered]@{
                                turn_id = $tid; conv_id = $Cid; source_platform = "chatgpt-export"
                                turn_index = $tCount; timestamp = $IsoTime; user_prompt = $pendingUser
                                thinking_summary = ""; tools_invoked = @(); assistant_response = $txt
                                model = "chatgpt"; step_span = @(0, 1)
                            }
                            $HarvestedTurns++
                            $pendingUser = ""
                        }
                    }
                }

                if ($tCount -gt 0) {
                    $SessionMap[$Cid] = [ordered]@{
                        conv_id = $Cid; source_platform = "json-inbox"
                        conv_uri = "file:///" + ($f.FullName -replace "\\", "/")
                        title = $Title; started_at = $IsoTime; updated_at = $IsoTime
                        user_turn_count = $tCount; assistant_turn_count = $tCount; total_steps = $tCount * 2
                        models_used = @("external-json"); total_input_tokens = 0; total_output_tokens = 0
                        artifacts_generated = @(); content_hash = [CortexFoundry.CortexCore]::ComputeSha256($Title + $tCount)
                    }
                    $HarvestedSessions++
                }
            }
            $Watermarks[$WmKey] = $Sig
        }
    }
}

# Persist immutable sorted JSONL ledgers
$SessionLines = New-Object System.Collections.Generic.List[string]
foreach ($k in ($SessionMap.Keys | Sort-Object)) {
    $SessionLines.Add(($SessionMap[$k] | ConvertTo-Json -Compress -Depth 12))
}
[System.IO.File]::WriteAllLines($SessionsPath, $SessionLines, $Utf8NoBom)

$TurnLines = New-Object System.Collections.Generic.List[string]
foreach ($k in $TurnMap.Keys) {
    $TurnLines.Add(($TurnMap[$k] | ConvertTo-Json -Compress -Depth 12))
}
[System.IO.File]::WriteAllLines($TurnsPath, $TurnLines, $Utf8NoBom)

[System.IO.File]::WriteAllText($WatermarksPath, ($Watermarks | ConvertTo-Json -Compress -Depth 6), $Utf8NoBom)

Write-Host "[OK] CORTEX Harvester completed: Updated=$HarvestedSessions session(s), $HarvestedTurns turn(s) | Total Ledger: $($SessionMap.Count) session(s), $($TurnMap.Count) turn(s)." -ForegroundColor Cyan
