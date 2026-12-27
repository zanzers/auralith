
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

        if (-not $script:BackupStash) {
            return
        }

        $currentTop = git rev-parse -q --verify 'stash@{0}' 2>$null

        if ($LASTEXITCODE -eq 0 -and $currentTop -and
            $currentTop.Trim() -eq $script:BackupStash) {

            Write-Host "`nRemoving recovery checkpoint..." -ForegroundColor Cyan

            git stash drop 'stash@{0}' | Out-Null

            if ($LASTEXITCODE -eq 0) {
                Write-Host "Recovery checkpoint removed." -ForegroundColor Green
            }
            else {
                Write-Warning "Could not remove checkpoint. Your backup is preserved."
            }
        }
        else {
            Write-Warning "Recovery checkpoint is not the latest stash. Preserving it for safety."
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

        if ($script:InitialBranch -ne $script:BaseBranch) {
            throw "You must start from $script:BaseBranch. Current branch: $script:InitialBranch"
        }

        $script:InitialHead = (git rev-parse HEAD).Trim()

        if ($LASTEXITCODE -ne 0) {
            throw "Failed to identify the current HEAD."
        }

        $status = git status --porcelain

        if ($LASTEXITCODE -ne 0) {
            throw "Failed to inspect repository status."
        }

        if (-not $status) {
            throw "No changes to ship."
        }

        # Record the existing stash before creating a checkpoint.
        $previousStash = git rev-parse -q --verify refs/stash 2>$null

        # Save staged, unstaged and untracked changes.
        git stash push --include-untracked -m "AURALITH-SHIP-BACKUP"

        if ($LASTEXITCODE -ne 0) {
            throw "Failed to create recovery checkpoint."
        }

        $newStash = git rev-parse -q --verify refs/stash 2>$null

        if (-not $newStash -or $newStash.Trim() -eq $previousStash.Trim()) {
            throw "A new recovery checkpoint could not be identified."
        }

        $script:BackupStash = $newStash.Trim()
        $script:CheckpointCreated = $true

        # Restore original changes so quality checks can run.
        git stash apply --index $script:BackupStash

        if ($LASTEXITCODE -ne 0) {
            throw "Cannot restore original working changes. Recovery checkpoint preserved: $($script:BackupStash)"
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

  
    # STEP 2: DETECT CURRENT BRANCH

    Write-Step "Checking Starting Branch"

    $script:InitialBranch = (git branch --show-current).Trim()

    if (-not $script:InitialBranch) {
        throw "Cannot detect current Git branch."
    }

    Write-Host "Current branch: $script:InitialBranch" -ForegroundColor Cyan
    Write-Host "Target branch: $script:BaseBranch" -ForegroundColor Cyan

    # STEP 3: CREATE RECOVERY CHECKPOINT

    New-RecoveryCheckpoint

    # STEP 4: QUALITY CHECKS FIRST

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

    Write-Host "`nAll quality checks passed." -ForegroundColor Green

    # STEP 5: VALIDATE STARTING BRANCH

    Write-Step "Validating Git Branch"

    if ($script:InitialBranch -ne $script:BaseBranch) {
        throw "Quality checks passed, but you must start from $script:BaseBranch. Current branch: $script:InitialBranch"
    }

    # STEP 6: CHECK BRANCH AVAILABILITY

    if (git show-ref --verify --quiet "refs/heads/$script:BranchName") {
        throw "Local branch already exists: $script:BranchName"
    }

    if (Test-RemotePush $script:BranchName) {
        throw "Remote branch already exists: $script:BranchName"
    }

    # STEP 7: FETCH AND SYNCHRONIZE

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


    # STEP 7.5: CREATE BRANCH AND COMMIT

    Write-Step "Creating Shipping Branch"

    git switch -c $script:BranchName

    if ($LASTEXITCODE -ne 0) {
        throw "Failed to create shipping branch."
    }

    Write-Host "Created branch: $script:BranchName" -ForegroundColor Green

    Write-Step "Staging Changes"

    git add -A

    if ($LASTEXITCODE -ne 0) {
        throw "Failed to stage changes."
    }

    git diff --cached --quiet

    if ($LASTEXITCODE -eq 0) {
        throw "No changes available to commit."
    }
    elseif ($LASTEXITCODE -ne 1) {
        throw "Failed to inspect staged changes."
    }

    Write-Step "Creating Commit"

    git commit -m $Message

    if ($LASTEXITCODE -ne 0) {
        throw "Git commit failed."
    }

    Write-Host "Commit created successfully." -ForegroundColor Green

    # STEP 7.6: PUSH WITH RETRIES

    Write-Step "Pushing Shipping Branch"

    $pushSucceeded = $false

    for ($attempt = 1; $attempt -le $MaxPushAttempts; $attempt++) {

        Write-Host "Push attempt $attempt of $MaxPushAttempts..." -ForegroundColor Cyan

        git push -u origin $script:BranchName

        if ($LASTEXITCODE -eq 0) {
            $pushSucceeded = $true
            break
        }

        # Check whether GitHub received the commit despite a connection error.
        $remoteCommit = git ls-remote origin "refs/heads/$script:BranchName" 2>$null
        $localCommit = (git rev-parse HEAD).Trim()

        if ($remoteCommit) {
            $remoteHash = ($remoteCommit -split '\s+')[0]

            if ($remoteHash -eq $localCommit) {
                Write-Host "Remote already contains the expected commit." -ForegroundColor Green
                $pushSucceeded = $true
                break
            }
        }

        if ($attempt -lt $MaxPushAttempts) {
            Write-Warning "Push failed. Retrying in $PushRetryDelay seconds..."
            Start-Sleep -Seconds $PushRetryDelay
        }
    }

    if (-not $pushSucceeded) {
        throw "Push failed after $MaxPushAttempts attempts."
    }

    $script:PushConfirmed = $true

    Write-Host "Branch successfully pushed to GitHub." -ForegroundColor Green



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

    $prNumber = gh pr view $prUrl --json number --jq ".number"

    if ($LASTEXITCODE -ne 0 -or -not $prNumber) {
        throw "Could not retrieve Pull Request number. PR is preserved."
    }

    $prNumber = $prNumber.Trim()

    Write-Host "Pull Request Number: #$prNumber" --ForegroundColor Cyan

    gh pr checks $prNumber --watch

    if ($LASTEXITCODE -ne 0) {
    throw "CI checks failed or were interrupted. PR is preserved."
    }

    Write-Host "All CI checks passed." -ForegroundColor Green

    # STEP 10: MERGEABILITY

    Write-Step "Checking Mergeability"

    $mergeable = gh pr view $prNumber `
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

    # STEP 11: AUTOMATIC SQUASH MERGE

    Write-Step "Enabling Automatic Squash Merge"

    gh pr merge $prNumber --squash --delete-branch --auto

    if ($LASTEXITCODE -ne 0) {
        throw "Enabling auto-merge failed. PR is preserved."
    }

    Write-Host "Automatic squash merge enabled." -ForegroundColor Green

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