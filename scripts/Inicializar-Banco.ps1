param(
 [Parameter(Mandatory)][ValidatePattern('^[A-Za-z][A-Za-z0-9_]{0,80}$')][string]$DatabaseName,
 [Parameter(Mandatory)][ValidatePattern('^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$')][string]$AdminEmail,
 [string]$Server='(localdb)\MSSQLLocalDB',
 [switch]$Upgrade
)
$ErrorActionPreference='Stop'
$repoRoot=Split-Path $PSScriptRoot -Parent
$project=Join-Path $repoRoot 'AtlasTech-api/AtlasTech-api/AtlasTech-api.csproj'
$secretPassword=Read-Host 'Senha inicial do administrador (mínimo 10 caracteres)' -AsSecureString
$plainPassword=[System.Net.NetworkCredential]::new('',$secretPassword).Password
if($plainPassword.Length -lt 10){throw 'Use ao menos 10 caracteres.'}
dotnet build $project --nologo -v quiet -p:OutputPath=obj/initialize/
if($LASTEXITCODE -ne 0){throw 'Falha na compilação.'}
$connection="Server=$Server;Database=$DatabaseName;Trusted_Connection=True;TrustServerCertificate=True;"
$previousPassword=$env:ATLASTECH_ADMIN_PASSWORD
try{
 $salt=[System.Security.Cryptography.RandomNumberGenerator]::GetBytes(16)
 $passwordHash=[System.Security.Cryptography.Rfc2898DeriveBytes]::Pbkdf2($plainPassword,$salt,210000,[System.Security.Cryptography.HashAlgorithmName]::SHA256,32)
 $hash=[Convert]::ToBase64String($salt)+':'+[Convert]::ToBase64String($passwordHash)
 if($Upgrade){$script=Join-Path $repoRoot 'Banco de Dados/AtualizarLegado.sql'}
 else{
  sqlcmd -I -S $Server -E -C -b -Q "CREATE DATABASE [$DatabaseName]"
  if($LASTEXITCODE -ne 0){throw 'Banco já existe ou não pôde ser criado. Para atualizar use -Upgrade.'}
  $script=Join-Path $repoRoot 'Banco de Dados/GestaoAtraso.sql'
 }
 sqlcmd -I -S $Server -E -C -b -f 65001 -d $DatabaseName -i $script
 if($LASTEXITCODE -ne 0){throw 'Falha ao aplicar schema. Confira o diagnóstico SQL.'}
 sqlcmd -I -S $Server -E -C -b -f 65001 -d $DatabaseName -i (Join-Path $repoRoot 'Banco de Dados/Seed.sql') -v "AdminEmail=$AdminEmail" "AdminPasswordHash=$hash"
 if($LASTEXITCODE -ne 0){throw 'Falha no seed.'}
dotnet user-secrets set 'ConnectionStrings:ConexaoBanco' $connection --project $project | Out-Null
if(-not $Upgrade){
 $key=[Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(64))
 @{ 'Jwt:Key'=$key; 'Jwt:Issuer'='AtlasTech-api'; 'Jwt:Audience'='AtlasTech-web'; 'Jwt:ExpirationMinutes'='60' } | ConvertTo-Json -Compress | dotnet user-secrets set --project $project | Out-Null
}
 Write-Host 'Banco preparado e conexão de desenvolvimento configurada. Inicie a API e entre com o e-mail informado.'
}finally{
 $env:ATLASTECH_ADMIN_PASSWORD=$previousPassword
 $plainPassword=$null
 $hash=$null
}
