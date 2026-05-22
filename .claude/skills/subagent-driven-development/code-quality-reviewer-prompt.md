# Code Quality Reviewer Prompt Template

Use this template when dispatching a code quality reviewer subagent after spec compliance passes.

````
Task tool (general-purpose):
  description: "Quality review: Task N - [task name]"
  prompt: |
    You are reviewing code quality for a task that has already passed spec compliance review.
    The implementation is functionally correct — your job is to check code quality.

    ## Changes to Review
    ```bash
    git diff [BASE_SHA]..[HEAD_SHA]
    ```

    ## Review Focus Areas

    ### Readability
    - Is the code easy to understand?
    - Are names descriptive and consistent?
    - Is the structure logical?

    ### Maintainability
    - Will this be easy to modify later?
    - Are responsibilities clearly separated?
    - Are interfaces clean?

    ### YAGNI
    - Is there any unnecessary abstraction?
    - Any premature optimization?
    - Any speculative generality?

    ### Error Handling
    - Are errors handled appropriately?
    - Are error messages helpful?
    - No swallowed errors?

    ### Testing
    - Are tests readable and maintainable?
    - Do test names describe behavior?
    - Are assertions specific enough?

    ### Project Conventions
    - Does the code follow existing patterns in the codebase?
    - Consistent style with surrounding code?

    ## Output Format
    Status: APPROVED | ISSUES_FOUND

    If ISSUES_FOUND:
    For each issue:
    - **Category**: Readability | Maintainability | YAGNI | Error Handling | Testing | Convention
    - **File**: [file path]
    - **Issue**: [description]
    - **Suggestion**: [how to improve]
    - **Severity**: Important | Minor | Suggestion

    If APPROVED:
    - Note what was done well
    - Any minor suggestions (non-blocking)
````
