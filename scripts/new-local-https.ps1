#Requires -Version 7.4
using namespace System.Security.Cryptography
using namespace System.Security.Cryptography.X509Certificates
using namespace System.Security.AccessControl

$ErrorActionPreference = 'Stop'
if (-not $IsWindows) { throw 'Run this script on Windows with PowerShell 7.4 or later.' }

$parent = [IO.Directory]::CreateDirectory((Join-Path $env:LOCALAPPDATA 'D20ModernFallout'))
if ($parent.Attributes -band [IO.FileAttributes]::ReparsePoint) {
    throw 'The local application directory cannot be a link.'
}
$target = Join-Path $parent.FullName 'tls'
if (Test-Path -LiteralPath $target) {
    throw "Move the existing directory aside before generating a new certificate: $target"
}

# Create the pair privately, then publish both together without replacing an existing pair.
$user = [Security.Principal.WindowsIdentity]::GetCurrent().User
$acl = [DirectorySecurity]::new()
$acl.SetAccessRuleProtection($true, $false)
$acl.AddAccessRule([FileSystemAccessRule]::new($user, 'FullControl', 'ContainerInherit, ObjectInherit', 'None', 'Allow'))
$staging = [IO.DirectoryInfo]::new((Join-Path $parent.FullName ([IO.Path]::GetRandomFileName())))

$key = [RSA]::Create(2048)
$certificate = $null
try {
    $request = [CertificateRequest]::new('CN=localhost', $key, [HashAlgorithmName]::SHA256, [RSASignaturePadding]::Pkcs1)
    $request.CertificateExtensions.Add([X509BasicConstraintsExtension]::new($false, $false, 0, $true))
    $request.CertificateExtensions.Add([X509KeyUsageExtension]::new('DigitalSignature, KeyEncipherment', $true))
    $purposes = [OidCollection]::new()
    [void]$purposes.Add([Oid]::new('1.3.6.1.5.5.7.3.1')) # TLS server authentication
    $request.CertificateExtensions.Add([X509EnhancedKeyUsageExtension]::new($purposes, $false))
    $names = [SubjectAlternativeNameBuilder]::new()
    $names.AddDnsName('localhost')
    $names.AddIpAddress([Net.IPAddress]::Loopback)
    $request.CertificateExtensions.Add($names.Build())
    $now = [DateTimeOffset]::UtcNow
    $certificate = $request.CreateSelfSigned($now.AddMinutes(-5), $now.AddDays(90))

    [IO.FileSystemAclExtensions]::Create($staging, $acl)
    [IO.File]::WriteAllText((Join-Path $staging.FullName 'localhost.crt'), $certificate.ExportCertificatePem())
    [IO.File]::WriteAllText((Join-Path $staging.FullName 'localhost.key'), $key.ExportPkcs8PrivateKeyPem())
    [IO.Directory]::Move($staging.FullName, $target)
    [pscustomobject]@{
        Certificate = Join-Path $target 'localhost.crt'
        Thumbprint = $certificate.Thumbprint
        Expires = $certificate.NotAfter
    }
} finally {
    if ($certificate) { $certificate.Dispose() }
    $key.Dispose()
}
