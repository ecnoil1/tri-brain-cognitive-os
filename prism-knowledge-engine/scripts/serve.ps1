param(
    [int]$Port = 8765,
    [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot

$MimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".svg"  = "image/svg+xml"
    ".png"  = "image/png"
    ".md"   = "text/markdown; charset=utf-8"
}

$Listener = New-Object System.Net.HttpListener
$Prefix = "http://localhost:$Port/"
$Listener.Prefixes.Add($Prefix)
$Listener.Start()

Write-Host "PRISM Knowledge Studio running at $Prefix" -ForegroundColor Cyan
Write-Host "Serving repository: $RepoRoot (Press Ctrl+C to stop)" -ForegroundColor Gray

if (-not $NoBrowser) {
    Start-Process $Prefix
}

try {
    while ($Listener.IsListening) {
        $Context = $Listener.GetContext()
        $ReqPath = $Context.Request.Url.LocalPath.TrimStart('/')
        if ([string]::IsNullOrWhiteSpace($ReqPath)) {
            $ReqPath = "index.html"
        }

        $FullPath = [System.IO.Path]::GetFullPath((Join-Path $RepoRoot $ReqPath))
        $Res = $Context.Response

        if ($FullPath.StartsWith($RepoRoot) -and (Test-Path $FullPath -PathType Leaf)) {
            $Ext = [System.IO.Path]::GetExtension($FullPath).ToLowerInvariant()
            $Res.ContentType = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { "application/octet-stream" }
            $Bytes = [System.IO.File]::ReadAllBytes($FullPath)
            $Res.ContentLength64 = $Bytes.Length
            $Res.StatusCode = 200
            $Res.OutputStream.Write($Bytes, 0, $Bytes.Length)
        } else {
            $Res.StatusCode = 404
        }
        $Res.OutputStream.Close()
    }
} finally {
    $Listener.Stop()
}
