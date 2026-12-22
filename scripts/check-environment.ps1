<#
RouteNinja — Environment Check Script
Purpose: Verify prerequisites are installed and configured for the no-Docker local setup.
Windows PowerShell script. Run: .\scripts\check-environment.ps1
#>

Write-Output "=== RouteNinja Environment Check ==="
Write-Output ""

# Check Node.js
Write-Output "Checking Node.js..."
$nodeVersion = (node --version).Trim()
Write-Output "  Node.js version: $nodeVersion"

if ([version]$nodeVersion -ge [version]'18.0.0') {
    Write-Output "  ✓ Node.js 18+ detected"
} else {
    Write-Output "  ✗ Node.js 18+ required. Found: $nodeVersion"
}

# Check npm
Write-Output "Checking npm..."
$npmVersion = (npm --version).Trim()
Write-Output "  npm version: $npmVersion"

# Check Python
Write-Output "Checking Python..."
python -c "import sys; print(f'  Python version: {sys.version}')" 2>&1 || Write-Output "  ! Python not found or error"

# Check PostgreSQL
Write-Output "Checking PostgreSQL..."
$pgStatus = pg_isready -h localhost -p 5432 2>&1
Write-Output "  PostgreSQL status: $pgStatus"

if ($LASTEXITCODE -eq 0) {
    Write-Output "  ✓ PostgreSQL is running on localhost:5432"
} else {
    Write-Output "  ✗ PostgreSQL is not running on localhost:5432"
    Write-Output "  ! Please start PostgreSQL service"
}

# Check Git
Write-Output "Checking Git..."
$gitStatus = git status 2>&1
Write-Output "  Git status: $gitStatus"

# Check .env file
Write-Output "Checking .env..."
if (Test-Path ".env") {
    Write-Output "  .env file exists"
    Get-Content .env | ForEach-Object {
        if (-not $_.StartsWith('#') -and $_ -notlike '*=') { }
        else { Write-Output "  ⚠ Environment variable: $(split-path -path $_ -leaf)" }
    }
} else {
    Write-Output "  .env file not found (expected for new project)"
    Write-Output "  ! Copy .env.example and configure"
}

Write-Output ""
Write-Output "=== Environment Check Complete ==="