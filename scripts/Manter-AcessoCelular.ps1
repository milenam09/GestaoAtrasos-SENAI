$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$logs=Join-Path $env:LOCALAPPDATA 'SENAI-AcessoCelular'
New-Item -ItemType Directory -Path $logs -Force | Out-Null
$env:ASPNETCORE_ENVIRONMENT='Development'
$env:API_PROXY_TARGET='http://127.0.0.1:5155'
$apiDir=Join-Path $root 'AtlasTech-api\AtlasTech-api'
$dll=Join-Path $apiDir 'obj\github-check\AtlasTech-api.dll'
$tunnelExe=Join-Path $env:TEMP 'senai-cloudflared.exe'
if(!(Test-Path $dll) -or !(Test-Path $tunnelExe)){throw 'Compile a API e disponibilize senai-cloudflared.exe na pasta temporária antes de iniciar.'}
$processos=@()
try {
 $processos+=Start-Process -FilePath 'dotnet' -ArgumentList 'obj/github-check/AtlasTech-api.dll','--urls','http://127.0.0.1:5155' -WorkingDirectory $apiDir -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs 'api.log') -RedirectStandardError (Join-Path $logs 'api-erro.log') -PassThru
 $processos+=Start-Process -FilePath 'node' -ArgumentList 'node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','5188','--strictPort' -WorkingDirectory (Join-Path $root 'AtlasTech-web') -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs 'web.log') -RedirectStandardError (Join-Path $logs 'web-erro.log') -PassThru
 $pronto=$false
 for($i=0;$i -lt 30;$i++){
  try { $null=Invoke-WebRequest 'http://127.0.0.1:5188/login' -UseBasicParsing -TimeoutSec 2; $pronto=$true; break } catch { Start-Sleep -Seconds 1 }
 }
 if(!$pronto){throw 'O site não iniciou. Confira os logs.'}
 $processos+=Start-Process -FilePath $tunnelExe -ArgumentList 'tunnel','--url','http://127.0.0.1:5188','--http-host-header','localhost','--no-autoupdate' -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs 'tunnel.log') -RedirectStandardError (Join-Path $logs 'tunnel-erro.log') -PassThru
 $processos | Select-Object Id,ProcessName | ConvertTo-Json | Set-Content (Join-Path $logs 'processos.json')
 # O agendador mantém este processo e seus servidores independentes do chat.
 Wait-Process -Id $processos.Id
} finally {
 foreach($processo in $processos){if(!$processo.HasExited){Stop-Process -Id $processo.Id -ErrorAction SilentlyContinue}}
}
