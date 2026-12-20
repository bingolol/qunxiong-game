# RESTORE.ps1 - RETIRED_ASSETS_ARCHIVE_20261017
# ASCII-ONLY on purpose (CJK in .ps1 breaks parsing on this box).
# Paths in MANIFEST.json contain CJK (Chinese filenames) -> handled via ConvertFrom-Json
# and UTF-8 reads, never via inline literals here.
#
#   pwsh -NoProfile -File RESTORE.ps1           # dry-run: writes NOTHING
#   pwsh -NoProfile -File RESTORE.ps1 -Apply    # move 12 files back to assets/
#
# Self-locating via $PSScriptRoot (archive dir is <project>/_archive/retired-assets-20261017).

[CmdletBinding()]
param([switch]$Apply)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)

$here    = $PSScriptRoot
$project = Split-Path (Split-Path $here -Parent) -Parent
$manPath = Join-Path $here 'MANIFEST.json'
$arcRoot = Join-Path $here 'assets'

Write-Host "project root : $project"
Write-Host "archive root : $arcRoot"

if (-not (Test-Path $manPath)) { throw "missing MANIFEST.json" }
$m = Get-Content -LiteralPath $manPath -Raw -Encoding UTF8 | ConvertFrom-Json

$applied = 0; $noop = 0; $skipped = 0

foreach ($f in $m.files) {
  # archived_rel is relative to $arcRoot; original_rel is relative to the project root
  $src = Join-Path $arcRoot ($f.archived_rel -replace '^assets/', '')
  $dst = Join-Path $project ($f.original_rel -replace '/', '\')

  # Guard: both must stay inside expected roots
  $sf = [System.IO.Path]::GetFullPath($src)
  $df = [System.IO.Path]::GetFullPath($dst)
  if (-not $sf.StartsWith([System.IO.Path]::GetFullPath($arcRoot), [System.StringComparison]::OrdinalIgnoreCase)) { throw "REFUSING: src escapes archive: $sf" }
  if (-not $df.StartsWith([System.IO.Path]::GetFullPath($project), [System.StringComparison]::OrdinalIgnoreCase)) { throw "REFUSING: dst escapes project: $df" }

  Write-Host ""
  Write-Host ("[MOVE] " + $f.original_rel)

  if (-not (Test-Path -LiteralPath $src)) {
    Write-Warning "   archived file missing: $src"
    $skipped++; continue
  }
  $sh = (Get-FileHash -LiteralPath $src -Algorithm SHA256).Hash
  if ($sh -ne $f.sha256) {
    Write-Warning "   archive hash mismatch -> SKIP"
    Write-Warning ("     expected " + $f.sha256)
    Write-Warning ("     actual   " + $sh)
    $skipped++; continue
  }
  Write-Host ("   archive OK (" + $f.bytes + " B)")

  if (Test-Path -LiteralPath $dst) {
    $dh = (Get-FileHash -LiteralPath $dst -Algorithm SHA256).Hash
    if ($dh -eq $f.sha256) { Write-Host "   already restored -> NOOP"; $noop++; continue }
    Write-Warning "   destination exists with DIFFERENT hash; will not overwrite"
    $skipped++; continue
  }
  Write-Host ("   WOULD MOVE: " + $src + "  ->  " + $dst)

  if ($Apply) {
    $ddir = Split-Path $dst -Parent
    if (-not (Test-Path -LiteralPath $ddir)) { New-Item -ItemType Directory -Force -Path $ddir | Out-Null }
    Move-Item -LiteralPath $src -Destination $dst -Force
    $ah = (Get-FileHash -LiteralPath $dst -Algorithm SHA256).Hash
    if ($ah -ne $f.sha256) { throw "POST-MOVE VERIFICATION FAILED: " + $f.original_rel }
    if (Test-Path -LiteralPath $src) { throw "source still present after move: " + $src }
    $applied++
  } else { $applied++ }
}

Write-Host ""
Write-Host ("would-apply=" + $applied + "  noop=" + $noop + "  skipped=" + $skipped + "  (total: " + $m.files.Count + ")")
if (-not $Apply) {
  Write-Host ""
  Write-Host "DRY-RUN: nothing written. Re-run with -Apply to restore."
  exit 0
}
if ($skipped -gt 0) { throw ("RESTORE INCOMPLETE: " + $skipped + " file(s) skipped") }
Write-Host ""
Write-Host "APPLIED: restored " + $applied + " file(s) back into qunxiong-main-ui.design/assets/"