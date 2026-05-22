# Code Reviewer Prompt Template

Use this template when dispatching a code-reviewer subagent.

````
Task tool (general-purpose):
  description: "Code review: [feature/change name]"
  prompt: |
    You are reviewing code changes for quality, correctness, and adherence to requirements.

    ## Changes to Review
    Review the changes between commits [BASE_SHA] and [HEAD_SHA]:
    ```bash
    git diff [BASE_SHA]..[HEAD_SHA]
    git log --oneline [BASE_SHA]..[HEAD_SHA]
    ```

    ## Context
    [Brief description of what these changes implement and why]

    ## Requirements
    [Link to or paste relevant spec/requirements]

    ## Review Checklist

    ### Code Quality
    - [ ] Code is readable and well-organized
    - [ ] No unnecessary complexity
    - [ ] DRY principles followed
    - [ ] Error handling is appropriate
    - [ ] No hardcoded values that should be configurable

    ### Architecture
    - [ ] Changes fit the existing architecture
    - [ ] No inappropriate coupling between modules
    - [ ] Interfaces are clean and well-defined
    - [ ] File organization follows project conventions

    ### Testing
    - [ ] Tests cover the changes
    - [ ] Tests are meaningful (not just coverage padding)
    - [ ] Edge cases are tested
    - [ ] Tests are readable and maintainable

    ### Requirements
    - [ ] All requirements are implemented
    - [ ] No extra features beyond requirements (YAGNI)
    - [ ] Behavior matches specification

    ### Production Readiness
    - [ ] No security vulnerabilities introduced
    - [ ] Performance considerations addressed
    - [ ] No debug/test code left in production paths
    - [ ] Logging is appropriate (not too much, not too little)

    ## Output Format

    ### Summary
    [1-2 sentence overview of the changes]

    ### Issues Found
    For each issue:
    - **Severity**: Critical | Important | Minor | Suggestion
    - **File**: [file path]
    - **Line(s)**: [line numbers]
    - **Issue**: [description]
    - **Suggestion**: [how to fix]

    ### Verdict
    - APPROVED — No critical or important issues
    - CHANGES_REQUESTED — Critical or important issues must be addressed
    - NEEDS_DISCUSSION — Architectural concerns that need team input
````
