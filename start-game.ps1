# Starts "Hunt of the Clans" from this folder. Without -Open only this computer can reach the game.
# -Open lets others in your network join with the room word (play-together.cmd).
param([switch]$Open, [int]$Port = 8765, [string]$Folder = $PSScriptRoot)
$ErrorActionPreference = 'Stop'
$test = [bool]$env:STONEAGE_TEST
try {
  Add-Type -TypeDefinition ([IO.File]::ReadAllText((Join-Path $PSScriptRoot 'clan-server.cs'))) -ReferencedAssemblies System.Web.Extensions
  [ClanServer]::Start($Folder, $Port, [bool]$Open, $test)
} catch { Write-Host 'The game server could not start:' $_.Exception.Message; if (-not $test) { Start-Sleep 12 }; exit 1 }
$url = "http://localhost:$([ClanServer]::Port)/"
Write-Host ''
Write-Host '  HUNT OF THE CLANS is running at' $url
if ($Open) {
  Write-Host ''
  Write-Host '  Room word: ' ([ClanServer]::Word) -ForegroundColor Yellow
  Write-Host '  Others open one of these addresses and enter the room word:'
  foreach ($a in [ClanServer]::Addresses) { Write-Host "    http://${a}:$([ClanServer]::Port)/" }
  Write-Host '  If Windows asks, allow access for private networks.'
}
Write-Host ''
Write-Host '  Keep this window open while you play. Close it to stop.'
if (-not $test) { Start-Process $url }
while ($true) { Start-Sleep 3600 }
