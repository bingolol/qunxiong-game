# RESTORE.ps1 - MODULE_SPLIT_TURNFLOW_20261017
# ASCII-ONLY on purpose (CJK in .ps1 breaks parsing on this box).
#
#   pwsh -NoProfile -File RESTORE.ps1           # dry-run: writes NOTHING
#   pwsh -NoProfile -File RESTORE.ps1 -Apply    # roll back the turnflow split
#
# Rollback = restore 3 overwritten files from snapshot + delete the 1 created file.
# Verifies sha256 against MANIFEST.json before copying; refuses on mismatch.

[CmdletBinding()]
param([switch]$Apply)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)

$here    = $PSScriptRoot
$project = Split-Path (Split-Path $here -Parent) -Parent
$design  = Join-Path $project 'qunxiong-main-ui.design'
$man     = Join-Path $here 'MANIFEST.json'

Write-Host "project root : $project"
Write-Host "design root  : $design"

if (-not (Test-Path $man)) { throw "missing MANIFEST.json" }
$m = Get-Content $man -Raw | ConvertFrom-Json

$applied = 0; $noop = 0; $skipped = 0

foreach ($f in $m.files) {
  # target_rel is relative to qunxiong-main-ui.design/, NOT to the project root.
  $target = Join-Path $design $f.target_rel
  # Guard: the resolved target must stay inside the design root.
  $full = [System.IO.Path]::GetFullPath($target)
  if (-not $full.StartsWith([System.IO.Path]::GetFullPath($design), [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "REFUSING: target escapes design root: $full"
  }
  if ($f.action -eq 'CREATE') {
    Write-Host ""
    Write-Host "[CREATE ] $($f.target_rel)"
    if (Test-Path $target) {
      $cur = (Get-FileHash $target -Algorithm SHA256).Hash
      if ($cur -eq $f.sha256) {
        Write-Host "   exists with expected hash -> WOULD DELETE"
      } else {
        Write-Warning "   file exists but hash differs from manifest; skipping delete (not ours)"
        $skipped++; continue
      }
    } else {
      Write-Host "   absent -> nothing to delete (already rolled back)"
      $noop++; continue
    }
    if ($Apply) { Remove-Item $target -Force; $applied++ } else { $applied++ }
    continue
  }

  $backup = Join-Path $here ('backup\' + ($f.backup_rel -replace '/', '\'))
  Write-Host ""
  Write-Host "[OVERWRITE] $($f.target_rel)"
  if (-not (Test-Path $backup)) { Write-Warning "   snapshot missing: $backup"; $skipped++; continue }
  $bh = (Get-FileHash $backup -Algorithm SHA256).Hash
  if ($bh -ne $f.sha256) {
    Write-Warning "   snapshot hash mismatch -> SKIP"
    Write-Warning "     expected $($f.sha256)"
    Write-Warning "     actual   $bh"
    $skipped++; continue
  }
  Write-Host "   snapshot OK ($($f.bytes) B)"
  if (Test-Path $target) {
    $cur = (Get-FileHash $target -Algorithm SHA256).Hash
    if ($cur -eq $f.sha256) { Write-Host "   target already equals manifest -> NOOP"; $noop++; continue }
  }
  Write-Host "   WOULD COPY: $backup -> $target"
  if ($Apply) {
    Copy-Item $backup $target -Force
    $after = (Get-FileHash $target -Algorithm SHA256).Hash
    if ($after -ne $f.sha256) { throw "POST-COPY VERIFICATION FAILED for $($f.target_rel)" }
    $applied++
  } else { $applied++ }
}

Write-Host ""
Write-Host "would-apply=$applied  noop=$noop  skipped=$skipped  (total files: $($m.files.Count))"
if (-not $Apply) {
  Write-Host ""
  Write-Host "DRY-RUN: nothing written. Re-run with -Apply to roll back."
  exit 0
}
if ($skipped -gt 0) { throw "ROLLBACK INCOMPLETE: $skipped file(s) skipped" }
Write-Host ""
Write-Host "APPLIED: rolled back MODULE_SPLIT_TURNFLOW_20261017"