$ErrorActionPreference = "Stop"

if (-not $env:JAVA_HOME) {
    $env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-17.0.21.9-hotspot"
}
$env:Path = "$($env:JAVA_HOME)\bin;$env:Path"
Set-Location $PSScriptRoot

if (-not $env:DB_USERNAME) {
    $env:DB_USERNAME = "user_management_app"
}

$env:SPRING_PROFILES_ACTIVE = "local-https"
$workspaceRoot = Split-Path $PSScriptRoot -Parent
$keystorePath = Join-Path $workspaceRoot ".local-https\localhost.p12"
$keystorePasswordPath = Join-Path $workspaceRoot ".local-https\localhost.password.dpapi"

if (-not (Test-Path $keystorePath) -or -not (Test-Path $keystorePasswordPath)) {
    throw "Local HTTPS certificate not found. Run the 'Setup local HTTPS certificate' task first."
}

$secureKeystorePassword = ConvertTo-SecureString (Get-Content $keystorePasswordPath -Raw)
$securePassword = Read-Host "Enter the PostgreSQL password for $env:DB_USERNAME" -AsSecureString
if ($securePassword.Length -eq 0) {
    throw "A PostgreSQL password is required to start the backend."
}

$secureAdminPassword = Read-Host "Enter the initial administrator password" -AsSecureString
if ($secureAdminPassword.Length -eq 0) {
    throw "An administrator password is required to start the backend."
}

$keystorePasswordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureKeystorePassword)
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
$adminPasswordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureAdminPassword)
$exitCode = 0
try {
    $env:HTTPS_KEYSTORE_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($keystorePasswordPointer)
    $env:DB_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    $env:APP_ADMIN_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($adminPasswordPointer)
    & (Join-Path $PSScriptRoot "mvnw.cmd") spring-boot:run
    $exitCode = $LASTEXITCODE
}
finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($keystorePasswordPointer)
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($adminPasswordPointer)
    Remove-Item Env:HTTPS_KEYSTORE_PASSWORD -ErrorAction SilentlyContinue
    Remove-Item Env:DB_PASSWORD -ErrorAction SilentlyContinue
    Remove-Item Env:APP_ADMIN_PASSWORD -ErrorAction SilentlyContinue
}

if ($exitCode -ne 0) {
    exit $exitCode
}
