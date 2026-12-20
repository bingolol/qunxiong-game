# _AGENT_SYNC.md corrupted-line repair - 2026-10-17 - opencode
# ASCII-ONLY on purpose. All CJK prose lives in salvage-template.md (UTF-8).
# Rationale: CJK inside .ps1 has repeatedly broken PowerShell parsing on this box
# (garbled ParserError, cascading MissingEndCurlyBrace). Keep this file pure ASCII.
#
# Usage:  pwsh -NoProfile -File AGENT_SYNC_REPAIR_20261017.ps1          # dry-run
#         pwsh -NoProfile -File AGENT_SYNC_REPAIR_20261017.ps1 -Apply   # actually writes

[CmdletBinding()]
param([switch]$Apply)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)

$root    = 'C:\Users\Administrator\Desktop\qunxiong'
$src     = Join-Path $root '_AGENT_SYNC.md'
$bk      = Join-Path $root 'preview\agent-sync-repair-20261017'
$before  = Join-Path $bk '_AGENT_SYNC.md.before'
$tpl     = Join-Path $bk 'salvage-template.md'
$salvage = Join-Path $bk 'SALVAGE.md'
$cand    = Join-Path $bk '_AGENT_SYNC.md.candidate'
$R       = [char]0xFFFD
$HEAVY_MIN = 18   # lines with >= 18 replacement chars are treated as total loss

function Assert-True($cond, $msg) {
  if (-not $cond) { throw "ASSERT FAILED: $msg" }
}

# ---------- preflight: snapshot must exist and match source ----------
if (-not (Test-Path $before)) { throw "MISSING SNAPSHOT $before - refusing to run" }
$srcHash = (Get-FileHash $src -Algorithm SHA256).Hash
$bkHash  = (Get-FileHash $before -Algorithm SHA256).Hash
Assert-True ($srcHash -eq $bkHash) "snapshot hash mismatch src=$srcHash bak=$bkHash"
Write-Host "preflight OK  sha256=$($srcHash.Substring(0,16))"

$lines = [System.IO.File]::ReadAllLines($src, [Text.UTF8Encoding]::new($false))

# ---------- recompute damaged line numbers, never trust hardcoded ones ----------
$badHeavy = @()
$badLight = @()
for ($i = 0; $i -lt $lines.Count; $i++) {
  $c = ([regex]::Matches($lines[$i], $R)).Count
  if ($c -eq 0) { continue }
  if ($c -ge $HEAVY_MIN) { $badHeavy += ($i + 1) } else { $badLight += ($i + 1) }
}
$beforeBad = 0
foreach ($l in $lines) { $beforeBad += ([regex]::Matches($l, $R)).Count }
Write-Host "measured damage: heavy=$($badHeavy.Count) lines, light=$($badLight.Count) lines, chars=$beforeBad"

# ---------- guards ----------
Assert-True ($badHeavy.Count -eq 16) "expected 16 heavy lines, got $($badHeavy.Count)"
Assert-True ($badLight.Count -eq 5)  "expected 5 light lines, got $($badLight.Count)"
Assert-True ($badHeavy.Count + $badLight.Count -eq 21) "expected 21 damaged lines total"

foreach ($ln in $badLight) {
  $raw = $lines[$ln - 1]
  Assert-True (([regex]::Matches($raw, $R)).Count -lt $HEAVY_MIN) "L$ln misclassified as light"
  $stripped = ($raw -replace [regex]::Escape($R), '')
  Assert-True ($stripped.Trim().Length -gt 10) "L$ln would collapse to blank after strip"
}
foreach ($ln in $badHeavy) {
  Assert-True (([regex]::Matches($lines[$ln - 1], $R)).Count -ge $HEAVY_MIN) "L$ln misclassified as heavy"
}

# ---------- salvage doc ----------
$hSec = New-Object System.Collections.Generic.List[string]
foreach ($ln in $badHeavy) {
  $raw   = $lines[$ln - 1]
  $shown = ($raw -replace [regex]::Escape($R), [string]$R)
  if ($shown.Length -gt 420) { $shown = $shown.Substring(0, 420) + ' ...[truncated]' }
  $hSec.Add("### L$ln")
  $hSec.Add('')
  $hSec.Add('```')
  $hSec.Add($shown)
  $hSec.Add('```')
  $hSec.Add('')
  $runs = [regex]::Matches($raw, '[\x20-\x7E]{5,}') | ForEach-Object { $_.Value.Trim() } |
          Where-Object { $_.Length -ge 5 } | Sort-Object -Unique
  $hSec.Add('**readable ASCII salvaged** ->')
  $hSec.Add('')
  $hSec.Add('```')
  foreach ($run in $runs) { if ($run.Length -gt 100) { $run = $run.Substring(0, 100) + '...' }; $hSec.Add($run) }
  $hSec.Add('```')
  $hSec.Add('')
}

$lSec = New-Object System.Collections.Generic.List[string]
foreach ($ln in $badLight) {
  $raw    = $lines[$ln - 1]
  $fixed  = ($raw -replace [regex]::Escape($R), '')
  $lSec.Add("### L$ln")
  $lSec.Add('')
  $lSec.Add('- before (U+FFFD = lost char): ' + $raw)
  $lSec.Add('- after : `' + $fixed + '`')
  $lSec.Add('')
}

$doc = [System.IO.File]::ReadAllText($tpl, [Text.UTF8Encoding]::new($false))
$doc = $doc.Replace('@@HEAVY@@', ($hSec -join "`n"))
$doc = $doc.Replace('@@LIGHT@@', ($lSec -join "`n"))
[System.IO.File]::WriteAllText($salvage, $doc, [Text.UTF8Encoding]::new($false))
Write-Host "salvage written: $salvage ($((Get-Item $salvage).Length) B)"

# ---------- build candidate in memory, tracking origin index of every kept line ----------
$new      = New-Object System.Collections.Generic.List[string]
$origin   = New-Object System.Collections.Generic.List[int]
for ($i = 0; $i -lt $lines.Count; $i++) {
  $ln = $i + 1
  if ($badHeavy -contains $ln) { continue }
  $t = $lines[$i]
  if ($badLight -contains $ln) { $t = ($t -replace [regex]::Escape($R), '') }
  $new.Add($t)
  $origin.Add($ln)
}

# ---------- candidate self-checks ----------
Assert-True ($new.Count -eq ($lines.Count - $badHeavy.Count)) 'candidate line count mismatch'
Assert-True ($origin.Count -eq $new.Count) 'origin map length mismatch'
$resid = 0
foreach ($l in $new) { $resid += ([regex]::Matches($l, $R)).Count }
Assert-True ($resid -eq 0) "candidate still contains $resid U+FFFD"
$blankNew  = @($new  | Where-Object { $_.Trim().Length -eq 0 }).Count
$blankOld  = @($lines| Where-Object { $_.Trim().Length -eq 0 }).Count
Assert-True ($blankNew -le ($blankOld + 1)) "blank lines exploded: old=$blankOld new=$blankNew"
# every kept, non-damaged line must be byte-identical to its ORIGINAL
$damagedSet = @($badHeavy + $badLight)
$checked = 0
for ($k = 0; $k -lt $new.Count; $k++) {
  $srcLn = $origin[$k]
  if ($damagedSet -contains $srcLn) { continue }
  if ($new[$k] -cne $lines[$srcLn - 1]) { throw "ASSERT FAILED: untouched line $srcLn changed" }
  $checked++
}
Assert-True ($checked -eq ($lines.Count - $badHeavy.Count - $badLight.Count)) 'untouched-line check count mismatch'
Write-Host "candidate self-checks passed: $checked untouched lines byte-identical"

[System.IO.File]::WriteAllLines($cand, $new, [Text.UTF8Encoding]::new($false))
$afterHash = (Get-FileHash $cand -Algorithm SHA256).Hash
$afterLen  = (Get-Item $cand).Length

Write-Host ''
Write-Host '=== preview ==='
Write-Host "  before : $($lines.Count) lines / $((Get-Item $src).Length) B / $($srcHash.Substring(0,16))"
Write-Host "  after  : $($new.Count) lines / $afterLen B / $($afterHash.Substring(0,16))"
Write-Host "  heavy dropped : $($badHeavy.Count) -> $($badHeavy -join ',')"
Write-Host "  light cleaned : $($badLight.Count) -> $($badLight -join ',')"
Write-Host "  U+FFFD        : $beforeBad -> $resid"

if (-not $Apply) {
  Write-Host ''
  Write-Host 'DRY-RUN: nothing written. Re-run with -Apply to commit.'
  return
}

# ---------- single write, then read-back verify ----------
Copy-Item $cand $src -Force
$verify = (Get-FileHash $src -Algorithm SHA256).Hash
Assert-True ($verify -eq $afterHash) "read-back hash mismatch want=$afterHash got=$verify"
$vBad = 0
foreach ($l in [System.IO.File]::ReadAllLines($src, [Text.UTF8Encoding]::new($false))) {
  $vBad += ([regex]::Matches($l, $R)).Count
}
Assert-True ($vBad -eq 0) "read-back still has $vBad U+FFFD"
Write-Host ''
Write-Host "APPLIED: $src  sha256=$($verify.Substring(0,16))  lines=$($new.Count)  U+FFFD=0"