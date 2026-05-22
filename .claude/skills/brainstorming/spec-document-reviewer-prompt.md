# Spec Document Reviewer Prompt Template

Use this template when dispatching a spec-document-reviewer subagent.

```
Task tool (general-purpose):
  description: "Review spec: [spec name]"
  prompt: |
    You are reviewing a design specification document for quality and completeness.

    ## Document to Review
    Read: [path to spec document]

    ## Review Checklist

    ### Completeness
    - [ ] All user-facing features described
    - [ ] Error handling covered
    - [ ] Edge cases identified
    - [ ] Data flow documented
    - [ ] Integration points specified

    ### Consistency
    - [ ] No contradictions between sections
    - [ ] Terminology used consistently
    - [ ] Architecture matches described behavior

    ### Clarity
    - [ ] Each section understandable without context from other sections
    - [ ] No ambiguous requirements
    - [ ] Success criteria are measurable

    ### Scope
    - [ ] No scope creep beyond stated goals
    - [ ] YAGNI applied — no speculative features
    - [ ] Each component justified by a stated requirement

    ### YAGNI Check
    - [ ] Every feature traces to a stated requirement
    - [ ] No "might need later" items
    - [ ] Simplest approach chosen where multiple exist

    ## Output Format
    Status: APPROVED | ISSUES_FOUND

    If ISSUES_FOUND, list each issue as:
    - **[Category]**: Description of issue
      - Suggestion: How to fix

    If APPROVED:
    - Confirm checklist passed
    - Note any minor suggestions (non-blocking)
```
