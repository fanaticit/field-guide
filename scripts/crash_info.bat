@echo off
rem Saves the latest Windows crash records for node.exe to crash_info.txt, so we can see which part
rem of the build crashed (exit 3221226505 = 0xC0000409, a native crash that prints no error).
cd /d C:\Unpack\field-guide
powershell -NoProfile -Command "Get-WinEvent -FilterHashtable @{LogName='Application'; ProviderName='Application Error','Windows Error Reporting'} -MaxEvents 300 -ErrorAction SilentlyContinue | Where-Object { $_.Message -match 'node.exe' } | Select-Object -First 6 | Format-List TimeCreated, ProviderName, Message | Out-File -Encoding utf8 crash_info.txt"
echo Node version: >> crash_info.txt
node -v >> crash_info.txt
echo Written to C:\Unpack\field-guide\crash_info.txt
pause
