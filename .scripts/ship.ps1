
param(
    [Parameter(Mandatory = $true)]
    [ValidateNotNullOrEmpty()]
    [string]$Message
)

$ErrorActionPreference = "Stop"

# ==================================================
# CONFIGURATION
# ==================================================

$MaxPushAttempts = 3
$PushRetryDelay = 5

# ==================================================
# STATE
# ==================================================

$script:InitialBranch = $null
$script:InitialHead = $null
$script:BackupStash = $null
$script:BranchName = $null
$script:BaseBranch = $null
$script:CheckpointCreated = $false
$script:PushConfirmed = $false
$script:Completed = $false
$script:RecoveryInProgress = $false

# ==================================================
# HELPERS
# ==================================================

function Write-Step {
    param([string]$Message)

    Write-Host "`n====================================" -ForegroundColor DarkGray
    Write-Host $Message -ForegroundColor Cyan
    Write-Host "====================================" -ForegroundColor DarkGray
}

function Invoke-Check {
    param(
        [string]$Name,
        [scriptblock]$Command
    )

    Write-Host "`nRunning $Name..." -ForegroundColor Cyan

    & $Command

    if ($LASTEXITCODE -ne 0) {
        throw "$Name failed."
    }

    Write-Host "$Name passed." -ForegroundColor Green
}

function Get-RemoteBranch {
    param([string]$Branch)

    git ls-remote --heads origin "refs/heads/$Branch" 2>$null |
        Where-Object { $_ -match "refs/heads/" }
}

function Test-RemotePush {
    param([string]$Branch)

    $result = Get-RemoteBranch $Branch
    return [bool]$result
}


function Remove-Backup {
    if ($script:BackupStash) {

        $currentTop = git rev-parse -q --verify 'stash@{0}' 2>$null

        if ($currentTop -and $currentTop.Trim() -eq $script:BackupStash) {

            Write-Host "`nRemoving recovery checkpoint..." -ForegroundColor Cyan

            git stash drop 'stash@DIL1' | Out-Null
        }
    }
}

# ==================================================
# CHECKPOINT
# ==================================================

function Return-ToBaseBranch {

    Write-Host "`nReturning to $script:BaseBranch..." -ForegroundColor Cyan

    $current = (git branch --show-current).Trim()

    if ($current -ne $script:BaseBranch) {

        git switch $script:BaseBranch

        if ($LASTEXITCODE -ne 0) {
            Write-Host "Could not switch to $script:BaseBranch." -ForegroundColor Red
            return
        }
    }

    Write-Host "Returned to $script:BaseBranch." -ForegroundColor Green
}


function New-RecoveryCheckpoint {

    Write-Step "Creating Recovery Checkpoint"
    # Verify starting branch BEFORE creating backup.
    if ($script:InitialBranch -ne $script:BaseBranch) {
        throw "You must start from $script:BaseBranch. Current branch: $script:InitialBranch"
    }

    $script:InitialHead = (git rev-parse HEAD).Trim()

    $status = git status --porcelain

    if (-not $status) {
        throw "No changes to ship."
    }

    # Save staged, unstaged and untracked changes.
    git stash push --include-untracked -m "AURALITH-SHIP-BACKUP"

    if ($LASTEXITCODE -ne 0) {
        throw "Failed to create recovery checkpoint."
    }

    $stashHash = (git rev-parse -q --verify refs/stash 2>$null)

    if (-not $stashHash) {
        throw "Cannot identify recovery checkpoint."
    }

    $script:BackupStash = $stashHash.Trim()
    $script:CheckpointCreated = $true

    # Restore the original changes so checks can run.
    git stash apply --index $script:BackupStash

    if ($LASTEXITCODE -ne 0) {
        throw "Cannot restore original working changes."
    }

    Write-Host "Recovery checkpoint created." -ForegroundColor Green
    Write-Host "Original branch: $script:InitialBranch" -ForegroundColor Gray
}

# ==================================================
# ROLLBACK
# ==================================================

function Invoke-Rollback {

    if (-not $script:CheckpointCreated -or
        $script:RecoveryInProgress -or
        $script:Completed) {
        return
    }

    $script:RecoveryInProgress = $true

    Write-Step "Recovering Original Repository State"

    # If push reached GitHub despite a connection error,
    # preserve the branch and commit.
    if ($script:BranchName -and
        (Test-RemotePush $script:BranchName)) {

        Write-Host "Remote branch exists. Preserving the commit." -ForegroundColor Yellow
        Write-Host "Branch: $script:BranchName" -ForegroundColor Cyan
        Write-Host "Do not reset this branch." -ForegroundColor Yellow

        Remove-Backup
        return
    }

    try {

        # Remove local changes generated during shipping.
        git reset --hard $script:InitialHead

        if ($LASTEXITCODE -ne 0) {
            throw "Could not reset to original commit."
        }

        git clean -fd

        if ($LASTEXITCODE -ne 0) {
            throw "Could not clean temporary untracked files."
        }

        # Return to original branch.
        if ((git branch --show-current).Trim() -ne $script:InitialBranch) {

            git switch $script:InitialBranch

            if ($LASTEXITCODE -ne 0) {
                throw "Could not return to original branch."
            }
        }

        # Restore original staged, unstaged and untracked changes.
        git stash apply --index $script:BackupStash

        if ($LASTEXITCODE -ne 0) {
            throw "Could not restore the original changes. Check the recovery stash: $script:BackupStash"
        }

        # Delete the temporary local shipping branch.
        if ($script:BranchName -and
            $script:BranchName -ne $script:InitialBranch) {

            git show-ref --verify --quiet "refs/heads/$script:BranchName"

            if ($LASTEXITCODE -eq 0) {

                git branch -D $script:BranchName *> $null

                if ($LASTEXITCODE -ne 0) {
                    Write-Host "Could not delete temporary branch." -ForegroundColor Yellow
                }
            }
        }

        Remove-Backup

        Write-Host "`nRepository successfully restored." -ForegroundColor Green
        Write-Host "Original branch: $script:InitialBranch" -ForegroundColor Cyan
        Write-Host "Your original changes have been restored." -ForegroundColor Green

    }
    catch {

        Write-Host "`nRECOVERY NEEDS ATTENTION." -ForegroundColor Red
        Write-Host $_.Exception.Message -ForegroundColor Yellow

        if ($script:BackupStash) {
            Write-Host "Your backup is preserved in stash:" -ForegroundColor Yellow
            Write-Host $script:BackupStash -ForegroundColor Cyan
        }

        throw
    }
}

# ==================================================
# MAIN SHIPPING PROCESS
# ==================================================

try {

    # STEP 1: VERIFY REPOSITORY

    Write-Step "Checking Git Repository"

    git rev-parse --is-inside-work-tree | Out-Null

    if ($LASTEXITCODE -ne 0) {
        throw "Not inside a Git repository."
    }

    $remoteUrl = git remote get-url origin 2>$null

    if ($LASTEXITCODE -ne 0 -or -not $remoteUrl) {
        throw "Git remote origin is missing."
    }

    # Detect default branch.

    $baseBranch = git symbolic-ref --quiet --short refs/remotes/origin/HEAD 2>$null

    if (-not $baseBranch) {

        if (git show-ref --verify --quiet refs/remotes/origin/main) {
            $baseBranch = "origin/main"
        }
        elseif (git show-ref --verify --quiet refs/remotes/origin/master) {
            $baseBranch = "origin/master"
        }
        else {
            throw "Cannot detect remote default branch."
        }
    }

    $script:BaseBranch = $baseBranch -replace '^origin/', ''

    if ($script:InitialBranch -and
        $script:InitialBranch -ne $script:BaseBranch) {
        throw "Start from $script:BaseBranch."
    }

    # Generate branch name BEFORE checking it.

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

    $script:BranchName = "work/$branchSlug"

    if (git show-ref --verify --quiet "refs/heads/$script:BranchName") {
        throw "Local branch already exists: $script:BranchName"
    }

    if (Test-RemotePush $script:BranchName) {
        throw "Remote branch already exists: $script:BranchName"
    }

    # STEP 2: CREATE CHECKPOINT

   # Detect current branch BEFORE validation.
    $script:InitialBranch = (git branch --show-current).Trim()

    if ($script:InitialBranch -ne $script:BaseBranch) {

        $detectedBranch = $script:InitialBranch

        Write-Host "`nInvalid starting branch." -ForegroundColor Red

        Return-ToBaseBranch

        throw "You must start from $script:BaseBranch. Current branch: $detectedBranch"
    }

    New-RecoveryCheckpoint

    # STEP 3: FETCH

    Write-Step "Synchronizing Repository"

    git fetch origin

    if ($LASTEXITCODE -ne 0) {
        throw "Git fetch failed. Check your internet connection."
    }

    $counts = (git rev-list --left-right --count "$script:BaseBranch...origin/$script:BaseBranch").Trim() -split '\s+'

    if ($LASTEXITCODE -ne 0 -or
        $counts.Count -ne 2 -or
        $counts[0] -ne "0" -or
        $counts[1] -ne "0") {
        throw "Local base branch is not synchronized with origin."
    }

    Write-Host "Repository synchronized." -ForegroundColor Green

    # STEP 4: QUALITY CHECKS

    Write-Step "Running Quality Checks"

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

    # STEP 5: CREATE BRANCH

    Write-Step "Creating Shipping Branch"

    git switch -c $script:BranchName

    if ($LASTEXITCODE -ne 0) {
        throw "Branch creation failed."
    }

    # STEP 6: STAGE AND COMMIT

    Write-Step "Creating Commit"

    git add -A

    if ($LASTEXITCODE -ne 0) {
        throw "Git staging failed."
    }

    git status --short
    git diff --cached --stat

    git commit -m $Message

    if ($LASTEXITCODE -ne 0) {
        throw "Git commit failed."
    }

    # STEP 7: PUSH WITH RETRIES

    Write-Step "Pushing to GitHub"

    $pushSucceeded = $false

    for ($attempt = 1; $attempt -le $MaxPushAttempts; $attempt++) {

        Write-Host "`nPush attempt $attempt/$MaxPushAttempts..." -ForegroundColor Cyan

        git push -u origin $script:BranchName

        if ($LASTEXITCODE -eq 0) {
            $pushSucceeded = $true
            $script:PushConfirmed = $true
            break
        }

        # Check whether GitHub received the push anyway.
        if (Test-RemotePush $script:BranchName) {
            Write-Host "Remote branch detected. Push may have succeeded." -ForegroundColor Yellow
            $pushSucceeded = $true
            $script:PushConfirmed = $true
            break
        }

        if ($attempt -lt $MaxPushAttempts) {
            Write-Host "Push failed. Retrying in $PushRetryDelay seconds..." -ForegroundColor Yellow
            Start-Sleep -Seconds $PushRetryDelay
        }
    }

    if (-not $pushSucceeded) {
        throw "Push failed after $MaxPushAttempts attempts."
    }

    # The remote now has our branch.
    # From here onward, preserve the shipping branch.

    Remove-Backup

    # STEP 8: CREATE OR FIND PULL REQUEST

    Write-Step "Checking Pull Request"

    $existingPr = gh pr list `
        --head $script:BranchName `
        --base $script:BaseBranch `
        --state open `
        --json url `
        --jq '.[0].url'

    if ($LASTEXITCODE -ne 0) {
        throw "Could not check existing Pull Requests."
    }

    if ($existingPr) {
        $prUrl = $existingPr.Trim()
        Write-Host "Existing PR found: $prUrl" -ForegroundColor Green
    }
    else {

        Write-Host "Creating Pull Request..." -ForegroundColor Cyan

        $prUrl = gh pr create `
            --base $script:BaseBranch `
            --head $script:BranchName `
            --title $Message `
            --body "Automated PR created by .scripts/ship.ps1."

        if ($LASTEXITCODE -ne 0) {
            throw "Pull Request creation failed. Branch is preserved."
        }
    }

    # STEP 9: WAIT FOR CI

    Write-Step "Waiting for GitHub Actions"

    gh pr checks $script:BranchName --watch

    if ($LASTEXITCODE -ne 0) {
        throw "CI checks failed or were interrupted. PR is preserved."
    }

    # STEP 10: MERGEABILITY

    Write-Step "Checking Mergeability"

    $mergeable = gh pr view $script:BranchName `
        --json mergeable `
        --jq ".mergeable"

    if ($LASTEXITCODE -ne 0) {
        throw "Could not check PR mergeability."
    }

    if ($mergeable -ne "MERGEABLE") {
        Write-Host "PR is not currently mergeable: $mergeable" -ForegroundColor Yellow
        Write-Host "PR remains open: $prUrl" -ForegroundColor Yellow
        $script:Completed = $true
        exit 0
    }

    # STEP 11: AUTO-MERGE

    $merge = Read-Host "`nEnable squash auto-merge for this PR? (y/N)"

    if ($merge -ne "y") {
        Write-Host "PR left open: $prUrl" -ForegroundColor Yellow
        $script:Completed = $true
        exit 0
    }

    gh pr merge $script:BranchName --squash --delete-branch --auto

    if ($LASTEXITCODE -ne 0) {
        throw "Enabling auto-merge failed. PR is preserved."
    }

    # STEP 12: FINISH

    $script:Completed = $true

    Write-Step "AURALITH SHIP SUBMITTED"

    Write-Host "Branch: $script:BranchName" -ForegroundColor Cyan
    Write-Host "Base: $script:BaseBranch" -ForegroundColor Cyan
    Write-Host "Pull Request: $prUrl" -ForegroundColor Cyan
    Write-Host "Status: Awaiting GitHub merge requirements" -ForegroundColor Green

}
catch {

    Write-Host "`nSHIPPING PROCESS FAILED." -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Yellow

    if (-not $script:PushConfirmed) {
        Invoke-Rollback
    }
    else {
        Write-Host "`nRemote push already exists." -ForegroundColor Yellow
        Write-Host "Your branch and commit have been preserved." -ForegroundColor Green
        Write-Host "Branch: $script:BranchName" -ForegroundColor Cyan
        Write-Host "You can continue from this branch." -ForegroundColor Cyan
    }

    exit 1
}

finally {

    if ($script:CheckpointCreated -and
        -not $script:Completed -and
        -not $script:RecoveryInProgress -and
        -not $script:PushConfirmed) {

        Invoke-Rollback
    }
}