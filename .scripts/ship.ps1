
param(
    [Parameter(Mandatory = $true)]
    [ValidateNotNullOrEmpty()]
    [string]$Message
)

$ErrorActionPreference = "Stop"

# --------------------------------------------------
# Helper functions
# --------------------------------------------------

function Stop-OnError {
    param([string]$Name)

    if ($LASTEXITCODE -ne 0) {
        Write-Host "`n$Name failed." -ForegroundColor Red
        Write-Host "No further actions will be performed." -ForegroundColor Yellow
        exit 1
    }
}

function Invoke-Check {
    param(
        [string]$Name,
        [scriptblock]$Command
    )

    Write-Host "`nRunning $Name..." -ForegroundColor Cyan

    & $Command
    Stop-OnError $Name

    Write-Host "$Name passed." -ForegroundColor Green
}

# --------------------------------------------------
# Step 1: Verify repository
# --------------------------------------------------

Write-Host "`nChecking Git repository..." -ForegroundColor Cyan

git rev-parse --is-inside-work-tree | Out-Null
Stop-OnError "Git repository verification"

$remoteUrl = git remote get-url origin 2>$null

if ($LASTEXITCODE -ne 0 -or -not $remoteUrl) {
    Write-Host "Git remote origin is missing." -ForegroundColor Red
    exit 1
}

# Detect default branch
$baseBranch = git symbolic-ref --quiet --short refs/remotes/origin/HEAD 2>$null

if (-not $baseBranch) {
    if (git show-ref --verify --quiet refs/remotes/origin/main) {
        $baseBranch = "origin/main"
    }
    elseif (git show-ref --verify --quiet refs/remotes/origin/master) {
        $baseBranch = "origin/master"
    }
    else {
        Write-Host "Cannot detect remote default branch." -ForegroundColor Red
        exit 1
    }
}


git show-ref --verify --quiet "refs/heads/$branchName"
if ($LASTEXITCODE -eq 0) {
    Write-Host "Branch already exists: $branchName" -ForegroundColor Red
    exit 1
}


$baseBranch = $baseBranch -replace '^origin/', ''
$currentBranch = git branch --show-current

if ($currentBranch -ne $baseBranch) {
    Write-Host "`nYou must start from $baseBranch." -ForegroundColor Red
    Write-Host "Current branch: $currentBranch" -ForegroundColor Yellow
    exit 1
}

$status = git status --porcelain

if (-not $status) {
    Write-Host "No changes to ship." -ForegroundColor Yellow
    exit 1
}

# --------------------------------------------------
# Step 2: Fetch and synchronize
# --------------------------------------------------

Write-Host "`nFetching origin..." -ForegroundColor Cyan

git fetch origin
Stop-OnError "Git fetch"

$counts = (git rev-list --left-right --count "$baseBranch...origin/$baseBranch").Trim() -split '\s+'

if ($counts.Count -ne 2 -or $counts[0] -ne "0" -or $counts[1] -ne "0") {
    Write-Host "`nYour local $baseBranch is not synchronized." -ForegroundColor Red
    Write-Host "Run git pull --ff-only origin $baseBranch and retry." -ForegroundColor Yellow
    exit 1
}

Write-Host "Base branch synchronized." -ForegroundColor Green

# --------------------------------------------------
# Step 3: Quality checks
# --------------------------------------------------

Invoke-Check "Next.js type generation" {
    npx next typegen
}

Invoke-Check "Frontend TypeScript" {
    npm run typecheck
}

Invoke-Check "Backend TypeScript" {
    npm run typecheck:backend
}

Invoke-Check "ESLint" {
    npm run lint -- --max-warnings=0
}

Invoke-Check "Next.js production build" {
    npm run build
}

Write-Host "`nAll checks passed." -ForegroundColor Green

# --------------------------------------------------
# Step 4: Generate branch name
# --------------------------------------------------

$branchSlug = $Message.ToLower() `
    -replace '[^a-z0-9\s-]', '' `
    -replace '\s+', '-' `
    -replace '-+', '-'

$branchSlug = $branchSlug.Trim('-')

if (-not $branchSlug) {
    $branchSlug = "update"
}

if ($branchSlug.Length -gt 45) {
    $branchSlug = $branchSlug.Substring(0, 45).Trim('-')
}

$branchName = "work/$branchSlug"

if (git show-ref --verify --quiet "refs/heads/$branchName") {
    Write-Host "Branch already exists: $branchName" -ForegroundColor Red
    exit 1
}

Write-Host "`nCreating branch: $branchName" -ForegroundColor Cyan

git switch -c $branchName
Stop-OnError "Branch creation"

# --------------------------------------------------
# Step 5: Stage and commit
# --------------------------------------------------

Write-Host "`nStaging changes..." -ForegroundColor Cyan

git add -A
Stop-OnError "Git staging"

git status --short
git diff --cached --stat

Write-Host "`nCreating commit..." -ForegroundColor Cyan

git commit -m $Message
Stop-OnError "Git commit"

# --------------------------------------------------
# Step 6: Push
# --------------------------------------------------

Write-Host "`nPushing branch..." -ForegroundColor Cyan

git push -u origin $branchName
Stop-OnError "Git push"

# --------------------------------------------------
# Step 7: Create Pull Request
# --------------------------------------------------

Write-Host "`nCreating Pull Request..." -ForegroundColor Cyan

$prUrl = gh pr create `
    --base $baseBranch `
    --head $branchName `
    --title $Message `
    --body "Automated PR created by .scripts/ship.ps1."

Stop-OnError "Pull Request creation"

Write-Host "`nPull Request created: $prUrl" -ForegroundColor Green

# --------------------------------------------------
# Step 8: Wait for CI
# --------------------------------------------------

Write-Host "`nWaiting for GitHub Actions..." -ForegroundColor Cyan

gh pr checks $branchName --watch
Stop-OnError "CI checks"

Write-Host "All CI checks passed." -ForegroundColor Green

# --------------------------------------------------
# Step 9: Check mergeability
# --------------------------------------------------

Write-Host "`nChecking mergeability..." -ForegroundColor Cyan

$mergeable = gh pr view $branchName --json mergeable --jq ".mergeable"
Stop-OnError "Mergeability check"

if ($mergeable -ne "MERGEABLE") {
    Write-Host "PR is not currently mergeable: $mergeable" -ForegroundColor Yellow
    Write-Host "PR remains open: $prUrl" -ForegroundColor Yellow
    exit 1
}

# --------------------------------------------------
# Step 10: Ask before enabling auto-merge
# --------------------------------------------------

$merge = Read-Host "`nEnable squash auto-merge for this PR? (y/N)"

if ($merge -ne "y") {
    Write-Host "`nPR left open: $prUrl" -ForegroundColor Yellow
    Write-Host "Branch: $branchName" -ForegroundColor Cyan
    exit 0
}

# --------------------------------------------------
# Step 11: Enable auto-merge
# --------------------------------------------------

Write-Host "`nEnabling GitHub auto-merge..." -ForegroundColor Cyan

gh pr merge $branchName --squash --delete-branch --auto
Stop-OnError "Enabling auto-merge"

Write-Host "`nAuto-merge enabled." -ForegroundColor Green

# --------------------------------------------------
# Step 12: Finish
# --------------------------------------------------

Write-Host "`n====================================" -ForegroundColor Green
Write-Host "       AURALITH SHIP SUBMITTED" -ForegroundColor Green
Write-Host "====================================" -ForegroundColor Green

Write-Host "Branch: $branchName" -ForegroundColor Cyan
Write-Host "Base: $baseBranch" -ForegroundColor Cyan
Write-Host "Pull Request: $prUrl" -ForegroundColor Cyan
Write-Host "Status: Awaiting GitHub merge requirements" -ForegroundColor Green