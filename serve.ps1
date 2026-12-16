param(
  [int]$Port = 8080,
  [switch]$Open
)

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Listener = $null
$BoundPort = $Port

for ($attempt = 0; $attempt -lt 10; $attempt++) {
  $Candidate = $Port + $attempt
  try {
    $TestListener = New-Object System.Net.HttpListener
    $Prefix = "http://localhost:$Candidate/"
    $TestListener.Prefixes.Add($Prefix)
    $TestListener.Start()
    $Listener = $TestListener
    $BoundPort = $Candidate
    break
  } catch {
    if ($TestListener) { $TestListener.Close() }
  }
}

if (-not $Listener) {
  Write-Error "Could not bind to ports $Port..$($Port + 9)."
  exit 1
}

$Url = "http://localhost:$BoundPort/"
Write-Host "Meteolab serving $Root at $Url (Ctrl+C to stop)"
if ($Open) { Start-Process $Url }

$MimeTypes = @{
  ".html"        = "text/html; charset=utf-8"
  ".css"         = "text/css; charset=utf-8"
  ".js"          = "application/javascript; charset=utf-8"
  ".json"        = "application/json; charset=utf-8"
  ".webmanifest" = "application/manifest+json; charset=utf-8"
  ".svg"         = "image/svg+xml"
  ".png"         = "image/png"
  ".ico"         = "image/x-icon"
}

try {
  while ($Listener.IsListening) {
    $Context = $Listener.GetContext()
    $ReqPath = $Context.Request.Url.AbsolutePath.TrimStart('/')
    if ([string]::IsNullOrWhiteSpace($ReqPath)) { $ReqPath = "index.html" }

    $SafePath = $ReqPath -replace '/', [IO.Path]::DirectorySeparatorChar
    $FullPath = [IO.Path]::GetFullPath((Join-Path $Root $SafePath))

    if (-not $FullPath.StartsWith($Root, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $FullPath -PathType Leaf)) {
      $Context.Response.StatusCode = 404
      $Bytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
      $Context.Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
      $Context.Response.Close()
      continue
    }

    $Ext = [IO.Path]::GetExtension($FullPath).ToLowerInvariant()
    $ContentType = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { "application/octet-stream" }
    $Bytes = [IO.File]::ReadAllBytes($FullPath)
    $Context.Response.Headers.Add("Cache-Control", "no-cache")
    $Context.Response.ContentType = $ContentType
    $Context.Response.ContentLength64 = $Bytes.Length
    $Context.Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
    $Context.Response.Close()
  }
}
finally {
  $Listener.Stop()
  $Listener.Close()
}
