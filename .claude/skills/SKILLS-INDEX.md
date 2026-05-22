# Skills Index - InsuranceCoreAppDev (Frontend)

## Available Skills

| Skill                         | Use For                                                                                                                     | Tokens     |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `insurance-core-dev-skill`    | General development — UI, components, hooks, services, routing, state                                                       | ~3K        |
| `knowledgebot-frontend-skill` | KnowledgeBot React module, hooks, services, Content Studio                                                                  | ~1K        |
| `config-module-skill`         | Configuration module patterns                                                                                               | ~2K        |
| `ghi-module-skill`            | GHI (Group Health Insurance) module: workspace, wizard, UW review, services, workflow                                       | ~3.5K      |
| `gtl-module-skill`            | GTL (Group Term Life) module: workspace, wizard, UW review, services, workflow, portals                                     | ~4K        |
| `motor-module-skill`          | Motor Insurance module: workspace, wizard (6-step agent + 4-step customer), UW review, vehicle lookup, IDV/NCB/add-ons, STP | ~4K        |
| `language-system-skill`       | Language & i18n: translations, RTL, LanguageContext, locale files                                                           | ~0.7K      |
| `code-review-skill`           | Code review (SOLID, security, perf, quality)                                                                                | ~1K + refs |
| `folder-structure-skill`      | Folder/file structure conventions, where to put new code, naming rules                                                      | ~2K        |
| `database-skill`              | Database queries via GetDatabaseMasters API                                                                                 | ~0.5K      |
| `frontend-performance-skill`  | CSS, React, JS & browser rendering performance — anti-patterns and best practices                                           | ~2K        |
| `common-components-skill`     | All shared UI components in `src/components/ui/` — layout, modals, tables, forms, feedback, actions                         | ~4K        |
| `datepicker-time-skill`       | DatePicker `enableTime` & `timeFormat` props — date+time selection, 24h/12h display, API format                             | ~1K        |

> `renewal-module-skill` exists as a **planning document only** — do not load as a reference skill. Real renewal APIs are not yet implemented.

## Superpowers Skills (Process & Workflow)

| Skill                            | Use For                                                                                        |
| -------------------------------- | ---------------------------------------------------------------------------------------------- |
| `brainstorming`                  | Before any creative work — features, components, functionality. Explores intent & design first |
| `dispatching-parallel-agents`    | When multiple independent problems need solving simultaneously                                 |
| `executing-plans`                | When you have a written plan to implement task by task                                         |
| `finishing-a-development-branch` | When all tasks on a branch are complete — verify, merge, or create PR                          |
| `receiving-code-review`          | When processing code review feedback — evaluate technically, push back if wrong                |
| `requesting-code-review`         | After completing tasks or features — dispatch reviewer subagent                                |
| `subagent-driven-development`    | Execute plans by dispatching fresh subagents per task with two-stage review                    |
| `systematic-debugging`           | Before proposing fixes for any bug, test failure, or unexpected behavior                       |
| `test-driven-development`        | When writing new code or fixing bugs — test-first development                                  |
| `using-git-worktrees`            | When starting new feature work — create isolated workspace                                     |
| `using-superpowers`              | Meta-skill: ensures relevant skills are invoked BEFORE any response                            |
| `verification-before-completion` | Before claiming any task is done — requires fresh verification evidence                        |
| `writing-plans`                  | When you have a spec/requirements for a multi-step task, before touching code                  |
| `writing-skills`                 | When creating or improving skills — applies TDD to skill development                           |

## Task to Skill Mapping

| Task                                                   | Load Skill                    |
| ------------------------------------------------------ | ----------------------------- |
| New page, component, or feature                        | `insurance-core-dev-skill`    |
| API integration, service creation                      | `insurance-core-dev-skill`    |
| Routing, navigation, access control                    | `insurance-core-dev-skill`    |
| Form development, listing pages                        | `insurance-core-dev-skill`    |
| State management, hooks                                | `insurance-core-dev-skill`    |
| KnowledgeBot chat, search, upload                      | `knowledgebot-frontend-skill` |
| Content Studio (audio/video generation)                | `knowledgebot-frontend-skill` |
| Configuration forms, API config                        | `config-module-skill`         |
| GHI workspace, quotation wizard, UW review             | `ghi-module-skill`            |
| GHI plans, calculation, workflow, STP                  | `ghi-module-skill`            |
| GHI members, demography, Excel import                  | `ghi-module-skill`            |
| GTL workspace, quotation wizard, UW review             | `gtl-module-skill`            |
| GTL plans, mortality pricing, rider config, FCL        | `gtl-module-skill`            |
| GTL members, demography, portals, claims, endorsements | `gtl-module-skill`            |
| Motor workspace, quotation wizard, UW review           | `motor-module-skill`          |
| Motor vehicle lookup, IDV/NCB, add-ons, STP, share     | `motor-module-skill`          |
| Motor customer portal, quote flow, policy issuance     | `motor-module-skill`          |
| Translations, i18n, language switching, RTL            | `language-system-skill`       |
| Code review, PR review, quality check                  | `code-review-skill`           |
| New file/folder placement, naming, structure questions | `folder-structure-skill`      |
| Database queries, schema inspection                    | `database-skill`              |
| Performance optimization, CSS perf, React re-renders   | `frontend-performance-skill`  |
| Writing any new component, page, or feature            | `frontend-performance-skill`  |
| Writing UI code, choosing components, building layouts | `common-components-skill`     |
| Forms, modals, tables, cards, badges, loaders          | `common-components-skill`     |
| Date + time picker, enableTime, 12h/24h time format    | `datepicker-time-skill`       |

## Code Review References (on-demand)

| Reference                              | Loaded During        | Coverage                                     |
| -------------------------------------- | -------------------- | -------------------------------------------- |
| `references/solid-checklist.md`        | Step 2: Architecture | SRP/OCP/LSP/ISP/DIP + 13 smells + layering   |
| `references/removal-plan.md`           | Step 3: Dead code    | Priority framework + detection + execution   |
| `references/security-checklist.md`     | Step 4: Security     | XSS/SSRF/Injection/Auth/JWT/CORS/Race/Crypto |
| `references/code-quality-checklist.md` | Step 5: Quality      | Errors/Perf/Boundaries/React/TypeScript      |
