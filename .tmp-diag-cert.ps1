$ErrorActionPreference = 'SilentlyContinue'
$npmExe = "C:\Users\Administrator\AppData\Roaming\npm\node_modules\opencode-ai\bin\opencode.exe"

"===== 1. reproduce: opencode models ====="
$xdg = "$env:TEMP\oc-xdg7"
Remove-Item $xdg -Recurse -Force
New-Item -ItemType Directory -Path "$xdg\data", "$xdg\cache" -Force | Out-Null
$env:XDG_DATA_HOME  = "$xdg\data"
$env:XDG_CACHE_HOME = "$xdg\cache"
$out = "$env:TEMP\oc-m7.txt"
$err = "$env:TEMP\oc-m7.err"
$p = Start-Process -FilePath $npmExe -ArgumentList "models" -RedirectStandardOutput $out -RedirectStandardError $err -PassThru -NoNewWindow -Wait
"exit: $($p.ExitCode)"
"-- stdout (first 8 lines) --"
Get-Content $out -TotalCount 8
"-- stderr (first 12 lines) --"
Get-Content $err -TotalCount 12
Remove-Item env:XDG_DATA_HOME
Remove-Item env:XDG_CACHE_HOME

"===== 2. TLS cert chain to api.opencode.ai ====="
curl.exe -sv --max-time 15 https://api.opencode.ai/ -o NUL 2>&1 | Select-String -Pattern "subject|issuer|SSL|TLS|certificate|error|HTTP/" | Select-Object -First 15

"===== 3. opencode log tail ====="
$log = "$env:USERPROFILE\.local\share\opencode\log\opencode.log"
if (Test-Path $log) { Get-Content $log -Tail 25 }
