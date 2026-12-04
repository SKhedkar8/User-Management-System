$ErrorActionPreference = "Stop"

$workspaceRoot = Split-Path $PSScriptRoot -Parent
$env:Path = "C:\Program Files\nodejs;$env:Path"
$env:HTTPS_PFX_PATH = Join-Path $workspaceRoot ".local-https\localhost.p12"
$passwordPath = Join-Path $workspaceRoot ".local-https\localhost.password.dpapi"
$env:VITE_API_BASE_URL = "https://localhost:8443"

if (-not (Test-Path $env:HTTPS_PFX_PATH) -or -not (Test-Path $passwordPath)) {
    throw "Local HTTPS certificate not found. Run the 'Setup local HTTPS certificate' task first."
}

$securePassword = ConvertTo-SecureString (Get-Content $passwordPath -Raw)

$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
$exitCode = 0
try {
    $env:HTTPS_PFX_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    & "C:\Program Files\nodejs\npm.cmd" run dev
    $exitCode = $LASTEXITCODE
}
finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    Remove-Item Env:HTTPS_PFX_PASSWORD -ErrorAction SilentlyContinue
}

if ($exitCode -ne 0) {
    exit $exitCode
}
