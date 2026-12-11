param(
 [string]$Server='(localdb)\MSSQLLocalDB',
 [ValidatePattern('^[A-Za-z][A-Za-z0-9_]{0,80}$')][string]$DatabaseName='GestaoAtraso'
)
$ErrorActionPreference='Stop'
$senha=Read-Host 'Senha das novas contas de exemplo (mínimo 10 caracteres)' -AsSecureString
$texto=[System.Net.NetworkCredential]::new('',$senha).Password
if($texto.Length -lt 10){throw 'Use ao menos 10 caracteres.'}
$anterior=$env:SenhaHash
try {
 $salt=[System.Security.Cryptography.RandomNumberGenerator]::GetBytes(16)
 $hash=[System.Security.Cryptography.Rfc2898DeriveBytes]::Pbkdf2($texto,$salt,210000,[System.Security.Cryptography.HashAlgorithmName]::SHA256,32)
 $env:SenhaHash=[Convert]::ToBase64String($salt)+':'+[Convert]::ToBase64String($hash)
 $arquivo=Join-Path (Split-Path $PSScriptRoot -Parent) 'Banco de Dados/DadosFicticios.sql'
 sqlcmd -I -S $Server -E -d $DatabaseName -b -f 65001 -i $arquivo
 if($LASTEXITCODE -ne 0){throw 'Falha ao inserir os dados fictícios.'}
 Write-Host 'Contas: aluno@exemplo.test, professor@exemplo.test e gestor@exemplo.test. Contas existentes mantêm suas senhas.'
} finally {
 $env:SenhaHash=$anterior
 $texto=$null
}
