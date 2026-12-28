param(
    [string]$AtomPath = "",
    [switch]$All
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$AtomsDir = Join-Path $RepoRoot "atoms"

function Test-CognitiveAtomFile {
    param([string]$FilePath)

    if (-not (Test-Path $FilePath)) {
        Write-Host "[FAIL] File not found: $FilePath" -ForegroundColor Red
        return $false
    }

    $content = [System.IO.File]::ReadAllText((Resolve-Path $FilePath).Path, [System.Text.Encoding]::UTF8)
    $errors = @()

    $requiredPatterns = @(
        @{ Name = "registerAtom call"; Pattern = "window\.PRISM\.registerAtom\s*\(" },
        @{ Name = "id field";          Pattern = "\bid\s*:\s*['""][a-z0-9\-]+['""]" },
        @{ Name = "title field";       Pattern = "\btitle\s*:" },
        @{ Name = "domain field";      Pattern = "\bdomain\s*:" },
        @{ Name = "essence field";     Pattern = "\bessence\s*:" },
        @{ Name = "formula tokens";    Pattern = "\bformula\s*:\s*\[" },
        @{ Name = "termMixer array";   Pattern = "\btermMixer\s*:\s*\[" },
        @{ Name = "5-Act array";       Pattern = "\bacts\s*:\s*\[" },
        @{ Name = "challenge block";   Pattern = "\bchallenge\s*:\s*\{" },
        @{ Name = "getMetrics hook";   Pattern = "\bgetMetrics\s*\(" },
        @{ Name = "render hook";       Pattern = "\brender\s*\(" },
        @{ Name = "PRISM.Kernel use";  Pattern = "window\.PRISM\.Kernel" }
    )

    foreach ($req in $requiredPatterns) {
        if ($content -notmatch $req.Pattern) {
            $errors += "Missing required contract: $($req.Name)"
        }
    }

    # Verify at least 5 acts exist (count 'tag:' occurrences inside acts)
    $tagMatches = [regex]::Matches($content, "\btag\s*:\s*['""]")
    if ($tagMatches.Count -lt 5) {
        $errors += "Expected 5 pedagogical acts (found $($tagMatches.Count) act tags)"
    }

    # Basic delimiter sanity check (ignoring string literals roughly or ensuring non-empty IIFE)
    if ($content -notmatch "^\s*(\/\*[\s\S]*?\*\/\s*)?\(function\s*\(\)") {
        $errors += "Atom should be wrapped in a clean IIFE (function () { ... })() for file:// compatibility"
    }

    if ($errors.Count -gt 0) {
        Write-Host "[FAIL] $(Split-Path -Leaf $FilePath)" -ForegroundColor Red
        foreach ($e in $errors) {
            Write-Host "   - $e" -ForegroundColor Yellow
        }
        return $false
    }

    Write-Host "[PASS] $(Split-Path -Leaf $FilePath) (Acts=$($tagMatches.Count), Deterministic Kernel linked)" -ForegroundColor Green
    return $true
}

$targets = @()
if ($All -or [string]::IsNullOrWhiteSpace($AtomPath)) {
    $targets = Get-ChildItem -Path $AtomsDir -Filter "*.js" |
        Where-Object { $_.Name -ne "registry.js" } |
        Select-Object -ExpandProperty FullName
} else {
    $targets = @($AtomPath)
}

if ($targets.Count -eq 0) {
    Write-Host "[WARN] No atom files found to verify." -ForegroundColor Yellow
    exit 1
}

$allPassed = $true
foreach ($t in $targets) {
    if (-not (Test-CognitiveAtomFile -FilePath $t)) {
        $allPassed = $false
    }
}

if (-not $allPassed) {
    exit 1
}

Write-Host "All $($targets.Count) Cognitive Atom(s) passed PRISM structural & deterministic verification." -ForegroundColor Cyan
exit 0
