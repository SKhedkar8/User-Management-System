$ErrorActionPreference = "Stop"

$workspaceRoot = Split-Path $PSScriptRoot -Parent
$certificateDirectory = Join-Path $workspaceRoot ".local-https"
$pfxPath = Join-Path $certificateDirectory "localhost.p12"
$cerPath = Join-Path $certificateDirectory "localhost.cer"
$passwordPath = Join-Path $certificateDirectory "localhost.password.dpapi"
$friendlyName = "User Management System localhost and loopback HTTPS"

New-Item -ItemType Directory -Path $certificateDirectory -Force | Out-Null

$certificate = Get-ChildItem "Cert:\CurrentUser\My" |
    Where-Object {
        $_.FriendlyName -eq $friendlyName -and
        $_.HasPrivateKey -and
        $_.NotBefore -le (Get-Date) -and
        $_.NotAfter -gt (Get-Date)
    } |
    Sort-Object NotAfter -Descending |
    Select-Object -First 1

if (-not $certificate) {
    $certificate = New-SelfSignedCertificate `
        -Subject "CN=localhost" `
        -TextExtension @("2.5.29.17={text}DNS=localhost&IPAddress=127.0.0.1") `
        -CertStoreLocation "Cert:\CurrentUser\My" `
        -KeyAlgorithm RSA `
        -KeyLength 2048 `
        -HashAlgorithm SHA256 `
        -KeyExportPolicy Exportable `
        -NotAfter (Get-Date).AddYears(2) `
        -Type SSLServerAuthentication `
        -FriendlyName $friendlyName
}

Export-Certificate -Cert $certificate -FilePath $cerPath -Force | Out-Null

$trustedCertificate = Get-ChildItem "Cert:\CurrentUser\Root" |
    Where-Object { $_.Thumbprint -eq $certificate.Thumbprint }
if (-not $trustedCertificate) {
    Import-Certificate -FilePath $cerPath -CertStoreLocation "Cert:\CurrentUser\Root" | Out-Null
}

$randomBytes = New-Object byte[] 32
$randomGenerator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
try {
    $randomGenerator.GetBytes($randomBytes)
    $pfxPassword = [Convert]::ToBase64String($randomBytes)
}
finally {
    $randomGenerator.Dispose()
    [Array]::Clear($randomBytes, 0, $randomBytes.Length)
}

$securePfxPassword = ConvertTo-SecureString -String $pfxPassword -AsPlainText -Force
Export-PfxCertificate `
    -Cert $certificate `
    -FilePath $pfxPath `
    -Password $securePfxPassword `
    -ChainOption EndEntityCertOnly `
    -Force | Out-Null
$protectedPassword = ConvertFrom-SecureString -SecureString $securePfxPassword
[System.IO.File]::WriteAllText($passwordPath, $protectedPassword, [System.Text.Encoding]::ASCII)
$pfxPassword = $null

Write-Output "Local HTTPS certificate created and trusted for this Windows user."
Write-Output "Local HTTPS keystore and account-protected password are ready."
