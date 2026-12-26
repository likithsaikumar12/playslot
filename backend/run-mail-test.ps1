[CmdletBinding()]
param([switch]$PromptDatabasePassword)
$ErrorActionPreference = 'Stop'

$backup = @{}
foreach ($name in @('MAIL_MODE','MAIL_USERNAME','MAIL_FROM','MAIL_PASSWORD','MAIL_TEST_TO','MAIL_HOST','MAIL_PORT')) {
    $backup[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
}

try {
    $sender = (Read-Host 'Your Gmail SMTP sender email').Trim()
    $recipient = (Read-Host 'Your real test inbox (all notifications will be redirected here)').Trim()
    if ($sender -notmatch '^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$' -or $recipient -notmatch '^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$') {
        throw 'Enter one valid sender and one valid test recipient email.'
    }
    $secret = Read-Host 'Gmail app password (not your normal Gmail or database password)' -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
    try {
        $appPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) -replace '\s',''
        if ([string]::IsNullOrWhiteSpace($appPassword)) { throw 'An SMTP app password is required.' }
        $env:MAIL_PASSWORD = $appPassword
    } finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
        $secret.Dispose()
        $appPassword = $null
    }

    $env:MAIL_MODE = 'TEST'
    $env:MAIL_USERNAME = $sender
    $env:MAIL_FROM = $sender
    $env:MAIL_TEST_TO = $recipient
    $env:MAIL_HOST = 'smtp.gmail.com'
    $env:MAIL_PORT = '587'

    $launcher = Join-Path $PSScriptRoot 'run-backend.ps1'
    if (!(Test-Path -LiteralPath $launcher)) { throw 'Missing Phase 16E run-backend.ps1' }
    Write-Host 'Starting in TEST mode. No emails will be sent to registered account addresses.'
    & $launcher -PromptDatabasePassword:$PromptDatabasePassword
} finally {
    foreach ($name in $backup.Keys) {
        [Environment]::SetEnvironmentVariable($name, $backup[$name], 'Process')
    }
}
