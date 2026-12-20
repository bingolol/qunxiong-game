# RESTORE.ps1 - _AGENT_SYNC.md - AGENT_SYNC_REPAIR_20261017
# ASCII-ONLY on purpose (CJK in .ps1 breaks parsing on this box).
#
#   pwsh -NoProfile -File RESTORE.ps1           # dry-run: writes NOTHING
#   pwsh -NoProfile -File RESTORE.ps1 -Apply    # overwrite _AGENT_SYNC.md from snapshot
#
# Self-locating via $PSScriptRoot. Works from any CWD.
# Verifies sha256 against MANIFEST.json before copying; skips + warns on mismatch.

[CmdletBinding()]
param([switch]$Apply)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)

$here    = $PSScriptRoot
$project = Split-Path (Split-Path $here -Parent) -Parent
$backup  = Join-Path $here '_AGENT_SYNC.md.before'
$target  = Join-Path $project '_AGENT_SYNC.md'
$man     = Join-Path $here 'MANIFEST.json'

Write-Host "project root : $project"
Write-Host "backup       : $backup"
Write-Host "target       : $target"

if (-not (Test-Path $man))     { throw "missing MANIFEST.json" }
if (-not (Test-Path $backup))  { throw "missing backup file" }

$m = Get-Content $man -Raw | ConvertFrom-Json
$entry = $m.files | Where-Object { $_.backup_rel -eq '_AGENT_SYNC.md.before' }
if (-not $entry) { throw "MANIFEST.json has no entry for _AGENT_SYNC.md.before" }

$want = $entry.sha256
$have = (Get-FileHash $backup -Algorithm SHA256).Hash
Write-Host ''
Write-Host "manifest sha256 : $want"
Write-Host "backup   sha256 : $have"

if ($want -ne $have) {
  Write-Warning "BACKUP HASH MISMATCH - will NOT copy. Restore aborted."
  Write-Warning "  expected $want"
  Write-Warning "  actual   $have"
  exit 1
}
Write-Host 'backup hash OK'

if (Test-Path $target) {
  $cur = (Get-FileHash $target -Algorithm SHA256).Hash
  Write-Host "current target  : $cur"
  if ($cur -eq $entry.sha256) { Write-Host '  (already equals the snapshot - nothing to do)' }
} else {
  Write-Host 'current target  : <missing>'
}

Write-Host ''
Write-Host 'WOULD DO:'
Write-Host "  OVERWRITE $target"
Write-Host "    from $backup"
Write-Host "    with $($entry.bytes) bytes, sha256 $($entry.sha256)"

if (-not $Apply) {
  Write-Host ''
  Write-Host 'DRY-RUN: nothing written. Re-run with -Apply to commit.'
  Write-Host "To verify afterwards:  sha256 of target should equal $($entry.sha256)"
  exit 0
}

Copy-Item $backup $target -Force
$after = (Get-FileHash $target -Algorithm SHA256).Hash
if ($after -ne $entry.sha256) {
  throw "POST-COPY VERIFICATION FAILED: expected $($entry.sha256) got $after"
}
Write-Host ''
Write-Host "APPLIED: restored $target"
Write-Host "  sha256=$after  bytes=$((Get-Item $target).Length)"