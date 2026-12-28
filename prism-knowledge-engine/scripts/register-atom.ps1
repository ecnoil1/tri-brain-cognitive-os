param(
    [Parameter(Mandatory = $true)]
    [string]$AtomPath,
    [string]$Archetype = "space-transform",
    [string]$Tags = ""
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$VerifyScript = Join-Path $PSScriptRoot "verify-atom.ps1"

& powershell -ExecutionPolicy Bypass -File $VerifyScript -AtomPath $AtomPath
if ($LASTEXITCODE -ne 0) {
    throw "Atom verification failed. Registration aborted."
}

$ResolvedAtom = (Resolve-Path $AtomPath).Path
$Content = [System.IO.File]::ReadAllText($ResolvedAtom, [System.Text.Encoding]::UTF8)

$IdMatch = [regex]::Match($Content, "\bid\s*:\s*['""]([a-z0-9\-]+)['""]")
if (-not $IdMatch.Success) {
    throw "Could not extract atom id from $AtomPath"
}
$AtomId = $IdMatch.Groups[1].Value
$FileName = Split-Path -Leaf $ResolvedAtom
$RelScriptPath = "atoms/$FileName"

# 1. Update atoms/registry.js if not already registered
$RegistryPath = Join-Path $RepoRoot "atoms\registry.js"
if (Test-Path $RegistryPath) {
    $RegText = [System.IO.File]::ReadAllText($RegistryPath, [System.Text.Encoding]::UTF8)
    if ($RegText -notmatch "id:\s*'$AtomId'") {
        $TagList = ($Tags -split "," | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne "" } | ForEach-Object { "'$_'" }) -join ", "
        $NewEntry = @"
    ,
    {
      id: '$AtomId',
      file: '$RelScriptPath',
      archetype: '$Archetype',
      tags: [$TagList]
    }
  ];
"@
        $RegText = $RegText -replace "\s*\];", "`r`n$NewEntry"
        [System.IO.File]::WriteAllText($RegistryPath, $RegText, (New-Object System.Text.UTF8Encoding($false)))
        Write-Host "[OK] Registered '$AtomId' into atoms/registry.js" -ForegroundColor Green
    } else {
        Write-Host "[INFO] '$AtomId' already exists in atoms/registry.js" -ForegroundColor Cyan
    }
}

# 2. Inject <script src="atoms/<file>.js"></script> into index.html if not present
$IndexPath = Join-Path $RepoRoot "index.html"
if (Test-Path $IndexPath) {
    $HtmlText = [System.IO.File]::ReadAllText($IndexPath, [System.Text.Encoding]::UTF8)
    if ($HtmlText -notmatch [regex]::Escape($RelScriptPath)) {
        $Marker = "<!-- PRISM_ATOM_SCRIPTS_END -->"
        $ScriptTag = "  <script src=""$RelScriptPath""></script>`r`n  $Marker"
        if ($HtmlText -match [regex]::Escape($Marker)) {
            $HtmlText = $HtmlText.Replace($Marker, $ScriptTag)
            [System.IO.File]::WriteAllText($IndexPath, $HtmlText, (New-Object System.Text.UTF8Encoding($false)))
            Write-Host "[OK] Mounted <script src=""$RelScriptPath""> into index.html" -ForegroundColor Green
        }
    } else {
        Write-Host "[INFO] '$RelScriptPath' already mounted in index.html" -ForegroundColor Cyan
    }
}

Write-Host "[DONE] Cognitive Atom '$AtomId' is now permanently archived in your local PRISM Knowledge Vault." -ForegroundColor Green
