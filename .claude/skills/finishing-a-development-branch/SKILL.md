---
name: finishing-a-development-branch
description: Use when all tasks on a development branch are complete and you need to verify, merge, or create a PR
---

# Finishing a Development Branch

## Overview

After all tasks are complete, verify everything works, then present options for what to do with the branch.

**Announce at start:** "I'm using the finishing-a-development-branch skill to complete this work."

## The Process

### Step 1: Verify Tests

1. Run the full test suite
2. Ensure all tests pass
3. If tests fail: fix issues before proceeding
4. Run any project-specific verification (linting, type checking, etc.)

### Step 2: Present Options

Present these 4 options to your human partner:

1. **Merge locally** — Merge the branch into the target branch locally
2. **Create PR** — Push the branch and create a pull request
3. **Keep as-is** — Leave the branch for later review
4. **Discard** — Delete the branch and its changes

Ask which option they prefer.

### Step 3: Execute Choice

**Option 1: Merge locally**

```bash
git checkout <target-branch>
git merge <feature-branch>
```

**Option 2: Create PR**

```bash
git push -u origin <feature-branch>
gh pr create --title "<title>" --body "<description>"
```

**Option 3: Keep as-is**

- Confirm the branch name for future reference
- No action needed

**Option 4: Discard**

- Confirm with user before deleting

```bash
git checkout <target-branch>
git branch -D <feature-branch>
```

### Step 4: Cleanup

If using a git worktree:

- Clean up the worktree after merging or discarding
- Return to the main working directory

## Remember

- Always verify tests before presenting options
- Never merge without user consent
- Always confirm before destructive actions (discard)
- Report the final state clearly
