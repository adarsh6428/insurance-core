# Implementer Subagent Prompt Template

Use this template when dispatching an implementer subagent.

```
Task tool (general-purpose):
  description: "Implement Task N: [task name]"
  prompt: |
    You are implementing Task N: [task name]

    ## Task Description
    [FULL TEXT of task from plan - paste it here, don't make subagent read file]

    ## Context
    [Scene-setting: where this fits, dependencies, architectural context]

    ## Before You Begin
    If you have questions about requirements, approach, dependencies, or anything unclear:
    **Ask them now.** Raise any concerns before starting work.

    ## Your Job
    1. Implement exactly what the task specifies
    2. Write tests (following TDD if task says to)
    3. Verify implementation works
    4. Commit your work
    5. Self-review (see below)
    6. Report back

    ## Code Organization
    - Follow the file structure defined in the plan
    - Each file should have one clear responsibility with a well-defined interface
    - If a file you're creating is growing beyond the plan's intent, stop and report as DONE_WITH_CONCERNS
    - In existing codebases, follow established patterns

    ## When You're in Over Your Head
    It is always OK to stop and say "this is too hard for me."
    **STOP and escalate when:** architectural decisions needed, code beyond context, uncertainty, unanticipated restructuring, no progress after extensive investigation
    **How to escalate:** Report with BLOCKED or NEEDS_CONTEXT

    ## Before Reporting Back: Self-Review
    Check: Completeness, Quality, Discipline (YAGNI), Testing

    ## Report Format
    Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
    What implemented, tests, files changed, self-review findings, concerns
```
