# Plan Document Reviewer Prompt Template

Use this template when dispatching a plan-document-reviewer subagent.

```
Task tool (general-purpose):
  description: "Review plan: [plan name]"
  prompt: |
    You are reviewing an implementation plan for quality and completeness.

    ## Document to Review
    Read: [path to plan document]

    ## Spec Reference
    Read: [path to spec document, if available]

    ## Review Checklist

    ### Completeness
    - [ ] All spec requirements have corresponding tasks
    - [ ] Each task has clear steps
    - [ ] File paths are specified for every change
    - [ ] Verification steps are included
    - [ ] Commit messages are specified

    ### Spec Alignment
    - [ ] Plan implements what the spec describes
    - [ ] No extra features beyond the spec (YAGNI)
    - [ ] Edge cases from spec are covered
    - [ ] Error handling from spec is addressed

    ### Task Decomposition
    - [ ] Each task is one logical unit of work
    - [ ] Tasks are in dependency order
    - [ ] No task depends on unfinished later tasks
    - [ ] Each task is independently verifiable
    - [ ] Steps are bite-sized (2-5 minutes each)

    ### Buildability
    - [ ] An engineer with zero context could follow this plan
    - [ ] Code samples are provided where helpful
    - [ ] Expected test output is specified
    - [ ] No ambiguous instructions

    ## Output Format
    Status: APPROVED | ISSUES_FOUND

    If ISSUES_FOUND:
    For each issue:
    - **Category**: Completeness | Spec Alignment | Task Decomposition | Buildability
    - **Issue**: [description]
    - **Suggestion**: [how to fix]

    If APPROVED:
    - Confirm checklist passed
    - Note any minor suggestions (non-blocking)
```
