# Test configuration
$API_URL = "http://localhost:3000"  # Keep the API URL consistent
$TEST_DATA_FILE = "scripts/test-data.json"

Write-Host "Starting E2E Test Suite"
Write-Host ""

# Function to print test results
function Print-Result {
    param (
        [int]$ExitCode,
        [string]$Message,
        [string]$Details
    )

    if ($ExitCode -eq 0) {
        Write-Host "✅ $Message"
    } else {
        Write-Host "❌ $Message"
        if ($Details) {
            Write-Host "   Details: $Details"
        }
        exit 1
    }
}

# Check Supabase Status
Write-Host "Checking Supabase status..."
$SUPABASE_STATUS = pnpm supabase status 2>&1
if ($SUPABASE_STATUS -match "running") {
    Print-Result 0 "Supabase is running"
} else {
    Print-Result 1 "Supabase is not running" "Run 'pnpm run supabase:start' first"
}

# Check if API is ready
Write-Host "Checking if API is ready..."
$API_HEALTH_URL = "$API_URL/health"

try {
    $response = Invoke-RestMethod -Uri $API_HEALTH_URL -Method Get -TimeoutSec 10 -ErrorAction Stop
    Print-Result 0 "API is responding"
}
catch {
    Print-Result 1 "API is not responding" "Run 'pnpm run dev' first"
}

# Test Import Endpoint
Write-Host "Testing import endpoint..."
$IMPORT_URL = "$API_URL/upload-contacts"
$Response = Invoke-RestMethod -Uri $IMPORT_URL -Method Post -Headers @{ "Content-Type" = "application/json" } -Body (Get-Content $TEST_DATA_FILE -Raw)

if ($Response.jobId) {
    $JobId = $Response.jobId
    Print-Result 0 "Import accepted with jobId: $JobId"
} else {
    Print-Result 1 "Import endpoint failed" $Response
}

# Run Worker
Write-Host "Running worker to process job..."
pnpm run graphile-worker:run-once

Write-Host "Done"