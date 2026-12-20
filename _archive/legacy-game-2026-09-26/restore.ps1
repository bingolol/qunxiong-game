# 还原 legacy-game-2026-09-26 归档（把文件移回项目原位）
$ErrorActionPreference = 'Stop'
$arch = 'C:\Users\Administrator\Desktop\qunxiong\_archive\legacy-game-2026-09-26'
$root = 'C:\Users\Administrator\Desktop\qunxiong'
$items = @(
  @{ src = (Join-Path $arch 'game-shell.html'); dst = (Join-Path $root 'game-shell.html') },
  @{ src = (Join-Path $arch 'index.html'); dst = (Join-Path $root 'index.html') },
  @{ src = (Join-Path $arch 'map-demo.html'); dst = (Join-Path $root 'map-demo.html') },
  @{ src = (Join-Path $arch 'theme-picker.html'); dst = (Join-Path $root 'theme-picker.html') },
  @{ src = (Join-Path $arch 'css'); dst = (Join-Path $root 'css') },
  @{ src = (Join-Path $arch 'js'); dst = (Join-Path $root 'js') },
  @{ src = (Join-Path $arch 'design-previews'); dst = (Join-Path $root 'design-previews') },
  @{ src = (Join-Path $arch 'shots'); dst = (Join-Path $root 'shots') },
)
foreach ($i in $items) {
  if (-not (Test-Path -LiteralPath $i.src)) { Write-Host ('skip (missing): ' + $i.src); continue }
  if (Test-Path -LiteralPath $i.dst) { Write-Host ('skip (exists):  ' + $i.dst); continue }
  $parent = Split-Path -Parent $i.dst; if (-not (Test-Path -LiteralPath $parent)) { New-Item -ItemType Directory -Path $parent -Force | Out-Null }
  Move-Item -LiteralPath $i.src -Destination $i.dst
  Write-Host ('restored: ' + $i.dst)
}
Write-Host 'done'
