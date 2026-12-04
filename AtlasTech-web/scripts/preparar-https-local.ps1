param([Parameter(Mandatory=$true)][string]$Ip)
$ErrorActionPreference = 'Stop'
$endereco = [System.Net.IPAddress]::Parse($Ip)
if ($endereco.AddressFamily -ne [System.Net.Sockets.AddressFamily]::InterNetwork) { throw 'Informe o IPv4 do computador no Wi-Fi.' }
$projeto = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$pasta = Join-Path $projeto '.certificados.local'
if (Test-Path -LiteralPath (Join-Path $pasta 'servidor.key')) { throw 'Já existe um certificado local. Preserve os arquivos e use dev:mobile; se o IP mudou, gere uma nova configuração em uma pasta revisada.' }
New-Item -ItemType Directory -Path $pasta -Force | Out-Null
$inicio = [DateTimeOffset]::UtcNow.AddMinutes(-5)
$raizChave = [System.Security.Cryptography.RSA]::Create(3072)
$servidorChave = [System.Security.Cryptography.RSA]::Create(2048)
try {
    $raizPedido = [System.Security.Cryptography.X509Certificates.CertificateRequest]::new('CN=SENAI Teste Local - 30 dias', $raizChave, [System.Security.Cryptography.HashAlgorithmName]::SHA256, [System.Security.Cryptography.RSASignaturePadding]::Pkcs1)
    $raizPedido.CertificateExtensions.Add([System.Security.Cryptography.X509Certificates.X509BasicConstraintsExtension]::new($true,$false,0,$true))
    $raizPedido.CertificateExtensions.Add([System.Security.Cryptography.X509Certificates.X509KeyUsageExtension]::new([System.Security.Cryptography.X509Certificates.X509KeyUsageFlags]::KeyCertSign -bor [System.Security.Cryptography.X509Certificates.X509KeyUsageFlags]::CrlSign,$true))
    $raiz = $raizPedido.CreateSelfSigned($inicio,[DateTimeOffset]::UtcNow.AddDays(30))
    $pedido = [System.Security.Cryptography.X509Certificates.CertificateRequest]::new("CN=$Ip", $servidorChave, [System.Security.Cryptography.HashAlgorithmName]::SHA256, [System.Security.Cryptography.RSASignaturePadding]::Pkcs1)
    $pedido.CertificateExtensions.Add([System.Security.Cryptography.X509Certificates.X509BasicConstraintsExtension]::new($false,$false,0,$true))
    $usos = [System.Security.Cryptography.OidCollection]::new()
    $usos.Add([System.Security.Cryptography.Oid]::new('1.3.6.1.5.5.7.3.1')) | Out-Null
    $pedido.CertificateExtensions.Add([System.Security.Cryptography.X509Certificates.X509EnhancedKeyUsageExtension]::new($usos,$true))
    $san = [System.Security.Cryptography.X509Certificates.SubjectAlternativeNameBuilder]::new()
    $san.AddIpAddress($endereco)
    $san.AddIpAddress([System.Net.IPAddress]::Loopback)
    $san.AddDnsName('localhost')
    $pedido.CertificateExtensions.Add($san.Build())
    $serial = [System.Security.Cryptography.RandomNumberGenerator]::GetBytes(16)
    $certificado = $pedido.Create($raiz,$inicio,[DateTimeOffset]::UtcNow.AddDays(14),$serial)
    [System.IO.File]::WriteAllText((Join-Path $pasta 'servidor.pem'), $certificado.ExportCertificatePem()+"`n"+$raiz.ExportCertificatePem())
    [System.IO.File]::WriteAllText((Join-Path $pasta 'servidor.key'), $servidorChave.ExportRSAPrivateKeyPem())
    [System.IO.File]::WriteAllText((Join-Path $pasta 'raiz.pem'), $raiz.ExportCertificatePem())
    [System.IO.File]::WriteAllBytes((Join-Path $pasta 'SENAI-Teste-Local.cer'), $raiz.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Cert))
    [System.IO.File]::WriteAllText((Join-Path $projeto '.env.mobile.local'), "MOBILE_HOST=$Ip`nMOBILE_HTTPS_CERT=.certificados.local/servidor.pem`nMOBILE_HTTPS_KEY=.certificados.local/servidor.key`n")
    Write-Output "HTTPS preparado para https://${Ip}:5174. A chave da autoridade certificadora não foi salva."
} finally {
    $raizChave.Dispose()
    $servidorChave.Dispose()
}
