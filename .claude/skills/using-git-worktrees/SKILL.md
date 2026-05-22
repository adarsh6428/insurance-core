---
name: using-git-worktrees
description: Use when starting work on a new feature or task to create an isolated workspace
---

# Using Git Worktrees

## Overview

Git worktrees let you work on multiple branches simultaneously without stashing or switching. Each worktree is a separate directory with its own working tree, but shares the same git history.

## Directory Selection Priority

1. User-specified directory (if provided)
2. Sibling directory to the main repo
3. Subdirectory of the main repo (least preferred)

## Safety Verification

Before creating a worktree, verify:

1. The base branch exists and is up to date
2. The new branch name doesn't already exist
3. The target directory doesn't already exist
4. `.gitignore` covers any generated files in the worktree path

## Creation Steps

```bash
# 1. Fetch latest
git fetch origin

# 2. Create worktree with new branch
git worktree add ../feature-name -b feature/feature-name origin/develop

# 3. Enter worktree
cd ../feature-name

# 4. Install dependencies (auto-detect)
# Node.js
if [ -f package.json ]; then npm install; fi
# Python
if [ -f requirements.txt ]; then pip install -r requirements.txt; fi
# Rust
if [ -f Cargo.toml ]; then cargo build; fi
```

## Baseline Test Verification

After setting up the worktree, ALWAYS run the test suite to verify:

1. The base branch tests pass (you're starting from a clean state)
2. Dependencies are correctly installed
3. No environment issues

```bash
# Run project test suite
npm test  # or equivalent
```

If baseline tests fail, investigate before starting work — don't build on a broken foundation.

## Cleanup

When done with a worktree:

```bash
# From the main repo
git worktree remove ../feature-name

# Or if it's been merged and deleted
git worktree prune
```

## Integration

- **executing-plans** — Creates worktree before starting plan execution
- **finishing-a-development-branch** — Cleans up worktree after merge/discard
