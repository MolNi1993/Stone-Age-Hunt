# Small web server for this computer only: serves the game folder at http://localhost.
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path $PSScriptRoot).Path.TrimEnd('\') + '\'
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json'; '.webp' = 'image/webp'; '.avif' = 'image/avif'; '.jpg' = 'image/jpeg'; '.png' = 'image/png'; '.mp3' = 'audio/mpeg'; '.mp4' = 'video/mp4'; '.wasm' = 'application/wasm' }
$h = $null
foreach ($port in 8765..8785) {
  try { $h = New-Object System.Net.HttpListener; $h.Prefixes.Add("http://localhost:$port/"); $h.Start(); break } catch { $h = $null }
}
if (-not $h) { Write-Host 'No free port found between 8765 and 8785.'; if (-not $env:STONEAGE_TEST) { Start-Sleep 8 }; exit 1 }
$url = "http://localhost:$port/"
Write-Host ''
Write-Host '  HUNT OF THE CLANS is running at' $url
Write-Host '  Keep this window open while you play. Close it to stop.'
if (-not $env:STONEAGE_TEST) { Start-Process $url }
while ($h.IsListening) {
  $k = $h.GetContext(); $a = $k.Response
  try {
    $p = [Uri]::UnescapeDataString($k.Request.Url.AbsolutePath).TrimStart('/').Replace('/', '\')
    if ($p -eq '') { $p = 'index.html' }
    $d = [IO.Path]::GetFullPath([IO.Path]::Combine($root, $p))
    if ($d.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -and [IO.File]::Exists($d)) {
      $t = $types[[IO.Path]::GetExtension($d).ToLower()]; if (-not $t) { $t = 'application/octet-stream' }
      $b = [IO.File]::ReadAllBytes($d); $a.ContentType = $t; $a.Headers['Cache-Control'] = 'no-cache'; $a.ContentLength64 = $b.Length
      if ($k.Request.HttpMethod -ne 'HEAD') { $a.OutputStream.Write($b, 0, $b.Length) }
    } else { $a.StatusCode = 404 }
  } catch { } finally { try { $a.Close() } catch { } }
}
