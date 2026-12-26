[CmdletBinding()]
param(
    [switch]$AdoptExistingDatabase,
    [switch]$SetupAdmin,
    [switch]$PromptDatabasePassword
)

$ErrorActionPreference = 'Stop'

function Read-PlainSecret([string]$Prompt) {
    $secure = Read-Host $Prompt -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try {
        return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
    } finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
        $secure.Dispose()
    }
}

# Keep secrets out of project source and Git. The user's local key survives restarts.
if ([string]::IsNullOrWhiteSpace($env:JWT_SECRET)) {
    $base = [Environment]::GetFolderPath('LocalApplicationData')
    if ([string]::IsNullOrWhiteSpace($base)) { throw 'Set JWT_SECRET or configure a local user data directory.' }
    $privateDir = Join-Path $base 'PlaySlot'
    $keyPath = Join-Path $privateDir 'jwt.secret'
    if (!(Test-Path -LiteralPath $keyPath)) {
        New-Item -Path $privateDir -ItemType Directory -Force | Out-Null
        $bytes = New-Object byte[] 64
        $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
        $key = [Convert]::ToBase64String($bytes)
        [IO.File]::WriteAllText($keyPath, $key)
    }
    $env:JWT_SECRET = [IO.File]::ReadAllText($keyPath).Trim()
}
if ([string]::IsNullOrWhiteSpace($env:MOCK_PAYMENT_ENABLED)) {
    $env:MOCK_PAYMENT_ENABLED = 'true'
}

if (!(Get-Command java -ErrorAction SilentlyContinue)) {
    throw 'Java 21 is required. Install a JDK and set JAVA_HOME/PATH.'
}

$priorAdopt = $env:PLAY_SLOT_ADOPT_EXISTING
$priorDbPassword = $env:DB_PASSWORD
$priorAdminPassword = $env:ADMIN_PASSWORD
try {
    $env:PLAY_SLOT_ADOPT_EXISTING = 'false'

    if ($AdoptExistingDatabase) {
        Write-Host 'ONE-TIME ADOPTION: back up the existing database first.'
        if ($env:DB_URL) { Write-Host 'A custom DB_URL is set; verify that it targets your intended PlaySlot database.' }
        else { Write-Host 'Target: localhost:3306/playslot' }
        $confirmation = Read-Host 'Type ADOPT to confirm you backed up the existing database'
        if ($confirmation -cne 'ADOPT') { throw 'Adoption cancelled.' }
        $env:PLAY_SLOT_ADOPT_EXISTING = 'true'
    }

    if ($PromptDatabasePassword) {
        $env:DB_PASSWORD = Read-PlainSecret 'MariaDB password'
    }

    if ($SetupAdmin) {
        $env:ADMIN_NAME = Read-Host 'Admin full name'
        $env:ADMIN_EMAIL = Read-Host 'Admin email'
        $env:ADMIN_PHONE = Read-Host 'Admin mobile number'
        if ([string]::IsNullOrWhiteSpace($env:ADMIN_NAME) -or $env:ADMIN_EMAIL -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]+$' -or $env:ADMIN_PHONE -notmatch '^[6-9][0-9]{9}$') {
            throw 'Enter a valid name, email and 10-digit Indian mobile number.'
        }
        $env:ADMIN_PASSWORD = Read-PlainSecret 'Admin password (at least 8 characters)'
        if ($env:ADMIN_PASSWORD.Length -lt 8 -or [Text.Encoding]::UTF8.GetByteCount($env:ADMIN_PASSWORD) -gt 72 -or [string]::IsNullOrWhiteSpace($env:ADMIN_PASSWORD)) {
            throw 'Admin password must contain at least 8 characters and no more than 72 UTF-8 bytes.'
        }
    }

    Push-Location $PSScriptRoot
    try {
        Write-Host 'Starting PlaySlot. Flyway will apply required database migrations.'
        if (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'mvnw.cmd')) {
            & (Join-Path $PSScriptRoot 'mvnw.cmd') spring-boot:run
        } elseif (Get-Command mvn -ErrorAction SilentlyContinue) {
            & mvn spring-boot:run
        } else {
            throw 'Maven wrapper or installed Maven is required.'
        }
        if ($LASTEXITCODE -ne 0) { throw "Backend command exited with code $LASTEXITCODE." }
    } finally {
        Pop-Location
    }
} finally {
    # Do not leave the one-time adoption flag or prompted passwords in the caller's terminal.
    $env:PLAY_SLOT_ADOPT_EXISTING = $priorAdopt
    if ($PromptDatabasePassword) { $env:DB_PASSWORD = $priorDbPassword }
    if ($SetupAdmin) { $env:ADMIN_PASSWORD = $priorAdminPassword }
}
