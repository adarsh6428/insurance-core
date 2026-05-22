# Plan: Workflow Setup — Flow-Driven Configuration Redesign

## Goal

Replace the flat 7-tab workflow detail page with a structured, step-by-step configuration flow that mirrors how a business user actually builds a workflow — matching the 9-step setup guide from the FunctionalWorkflow document.

## Architecture

### Current State (tabs — flat, developer-centric)

```
WorkflowSetupDetail
├── States Tab         (table of WFStateMaster)
├── Actions Tab        (table of WFActionMaster)
├── Transitions Tab    (table of WFTransitionMaster)
├── Allowed Actions    (table of WFTransitionAllowedAction)
├── Role Mappings      (table of WFStateRoleMapping)
├── State-Action Map   (table of WFStateActionMap)
└── Activities Tab     (table of WFActivityMaster)
```

**Problems:**

- No guidance on setup order — user can configure transitions before creating states
- Tabs are technical database entities, not business concepts
- Related configs scattered across tabs (e.g., roles belong to states, but are a separate tab)
- Allowed Actions belong to Transitions but are a separate tab
- No visual indication of dependencies or completion

### New State (sections — flow-driven, business-user-centric)

The document defines a 9-step setup flow. We group these into **4 logical sections** displayed as collapsible `SectionCard` components on a single scrollable page:

```
WorkflowSetupDetail (single scrollable page)
│
├── SECTION 1: "Actions & Activities" (foundation — what can happen)
│   ├── Actions table (Step 2: NEEW, APPR, REJC, REFHO...)
│   └── Activities table (Step 8: SENDEMAIL, RUNSTP...)
│
├── SECTION 2: "States & Roles" (who does what — where requests live)
│   ├── States table (Step 3: QUOTE-SALES, QUOTE-UW, QUOTE-HOUW)
│   └── Role Mappings inline per state (Step 4: which role owns which state)
│
├── SECTION 3: "Transitions & Routing" (how requests move between states)
│   ├── Transitions table (Step 6: NEEW → QUOTE-SALES, REFUW → QUOTE-UW)
│   ├── Allowed Actions inline per transition (Step 7: what actions unlock after arriving)
│   └── Transition Activities (Step 9: triggers on transition — RUNSTP on NEEW)
│
└── SECTION 4: "State-Action Map" (effective date control)
│   └── State-Action Map table (Step 5: which actions available at which state + date range)
```

### Why this grouping

| Document Step                 | Section | Reasoning                                                 |
| ----------------------------- | ------- | --------------------------------------------------------- |
| Step 2: Actions               | 1       | Foundation — must exist before transitions reference them |
| Step 8: Activities            | 1       | Foundation — activities are referenced by transitions     |
| Step 3: States                | 2       | States are the places where requests live                 |
| Step 4: Role mappings         | 2       | Roles are a property OF a state — inline, not separate    |
| Step 5: State-Action Map      | 4       | Date-bounded availability — separate operational concern  |
| Step 6: Transitions           | 3       | Core routing logic — depends on states + actions existing |
| Step 7: Allowed Actions       | 3       | Property OF a transition — inline, not separate           |
| Step 9: Transition Activities | 3       | Triggers on transitions — inline                          |

### Key UX decisions

1. **Collapsible sections with completion indicators** — Each `SectionCard` shows count of configured items. Sections start expanded if empty (guide user to fill them), collapsed if populated.
2. **Inline sub-tables** — Role Mappings render inside the States section, Allowed Actions render inside the Transitions section. This replaces 2 separate tabs with contextual inline data.
3. **Dependency hints** — If States section is empty, Transitions section shows a hint: "Define states first before creating transitions"
4. **All existing form modals are reused** — No changes to form components (StateForm, ActionForm, etc.)
5. **All existing hooks/services are reused** — No API changes needed

## Tech Stack

- React 18, TypeScript, Tailwind CSS
- Existing: `SectionCard`, `DraggableTable`, `Modal`, `DeleteConfirmModal`, `LoadingOverlay`, `Badge`
- Existing hooks: `useWFStates`, `useWFActions`, `useWFTransitions`, `useWFAllowedActions`, `useWFRoleMappings`, `useWFStateActionMap`, `useWFActivities`, `useWorkflowCrud`

## Execution

Execute this plan using superpowers:subagent-driven-development (recommended)
or superpowers:executing-plans (if subagents unavailable).

---

## File Structure

### Files to CREATE

| File                                                       | Responsibility                                                                |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `pages/WorkflowSetup/components/ActionsSection.tsx`        | Section 1a: Actions table with SectionCard wrapper                            |
| `pages/WorkflowSetup/components/ActivitiesSection.tsx`     | Section 1b: Activities table with SectionCard wrapper                         |
| `pages/WorkflowSetup/components/StatesSection.tsx`         | Section 2: States table + inline Role Mappings                                |
| `pages/WorkflowSetup/components/TransitionsSection.tsx`    | Section 3: Transitions table + inline Allowed Actions + Transition Activities |
| `pages/WorkflowSetup/components/StateActionMapSection.tsx` | Section 4: State-Action Map table                                             |

### Files to MODIFY

| File                                          | Changes                                       |
| --------------------------------------------- | --------------------------------------------- |
| `pages/WorkflowSetup/WorkflowSetupDetail.tsx` | Replace tab layout with 4 scrollable sections |
| `pages/WorkflowSetup/index.ts`                | No change needed (exports stay the same)      |

### Files NOT touched (reused as-is)

| File                                | Why                     |
| ----------------------------------- | ----------------------- |
| `components/StateForm.tsx`          | Form modal — no changes |
| `components/ActionForm.tsx`         | Form modal — no changes |
| `components/TransitionForm.tsx`     | Form modal — no changes |
| `components/AllowedActionForm.tsx`  | Form modal — no changes |
| `components/RoleMappingForm.tsx`    | Form modal — no changes |
| `components/StateActionMapForm.tsx` | Form modal — no changes |
| `components/ActivityForm.tsx`       | Form modal — no changes |

### Files to DELETE (after task completion)

Old tab components that are fully replaced by new section components:

- `components/StatesTab.tsx`
- `components/ActionsTab.tsx`
- `components/TransitionsTab.tsx`
- `components/AllowedActionsTab.tsx`
- `components/RoleMappingsTab.tsx`
- `components/StateActionMapTab.tsx`
- `components/ActivitiesTab.tsx`

---

## Shared Props Interface

All sections receive the same context props. Define once:

```typescript
// In WorkflowSetupDetail.tsx or a local types file
interface WorkflowSectionProps {
    processtypecode: string
    lob: string
    sublob: string | null // null when sublob param is '_'
}
```

---

## Task 1: Create ActionsSection

**Files:**

- Create: `pages/WorkflowSetup/components/ActionsSection.tsx` — Actions table wrapped in SectionCard

**Steps:**

- [ ] Create `ActionsSection.tsx` extracting logic from `ActionsTab.tsx`
- [ ] Wrap table in `SectionCard` with icon `Zap`, variant `blue`, title "Actions", subtitle "Define action codes available for this process (e.g., New Entry, Approve, Reject)"
- [ ] Pass `totalCount={actions.length}` and `showCounter` to SectionCard
- [ ] Add button `+ Add Action` as `headerAction` slot on SectionCard
- [ ] Filter actions by `lob`/`sublob` props (client-side from existing query)
- [ ] Keep all existing CRUD logic, modal, delete confirm identical to ActionsTab
- [ ] Verify build passes

**Code pattern:**

```tsx
import { SectionCard } from '@/components/ui/SectionCard'
import { Zap } from 'lucide-react'

export function ActionsSection({ processtypecode, lob, sublob }: WorkflowSectionProps) {
    // ... exact same hooks/state as ActionsTab ...

    return (
        <SectionCard
            title="Actions"
            subtitle="Define action codes for this process (e.g., New Entry, Approve, Reject)"
            icon={Zap}
            variant="blue"
            totalCount={actions.length}
            showCounter
            collapsible
            defaultCollapsed={actions.length > 0}
            onAction={() => { setEditingItem(null); setPanelOpen(true) }}
            actionLabel="Add Action"
            showAction
        >
            <DraggableTable ... />
            <Modal ...><ActionForm ... /></Modal>
            <DeleteConfirmModal ... />
        </SectionCard>
    )
}
```

**Verification:**

```bash
npm run build
# Expected: zero errors
```

---

## Task 2: Create ActivitiesSection

**Files:**

- Create: `pages/WorkflowSetup/components/ActivitiesSection.tsx` — Activities table wrapped in SectionCard

**Steps:**

- [ ] Create `ActivitiesSection.tsx` extracting logic from `ActivitiesTab.tsx`
- [ ] Wrap in `SectionCard` with icon `Activity`, variant `purple`, title "Activities", subtitle "Define reusable activities that can be triggered by actions or transitions (e.g., Send Email, Run STP)"
- [ ] Pass `totalCount` and `showCounter`
- [ ] Add button via `onAction`/`actionLabel`
- [ ] Keep all CRUD logic identical
- [ ] Verify build passes

---

## Task 3: Create StatesSection with Inline Role Mappings

**Files:**

- Create: `pages/WorkflowSetup/components/StatesSection.tsx` — States table + expandable role mappings per state

**Steps:**

- [ ] Create `StatesSection.tsx` combining logic from `StatesTab.tsx` and `RoleMappingsTab.tsx`
- [ ] Wrap in `SectionCard` with icon `CircleDot`, variant `emerald`, title "States & Roles", subtitle "Define states where requests can reside and assign roles to each state"
- [ ] States table: columns = State Code, Roles (rendered as badges inline), Actions (Edit/Delete/Expand)
- [ ] Add an expand button per state row that reveals inline role mappings for that state
- [ ] Role mappings for the expanded state show as a sub-table: Role Code, Owner (Yes/No badge), Edit/Delete
- [ ] Add "+ Add Role" button in the expanded sub-section
- [ ] Reuse `StateForm` modal for state CRUD, `RoleMappingForm` modal for role CRUD
- [ ] Filter role mappings by `wfstateid` matching the expanded state
- [ ] Verify build passes

**Code pattern for inline expansion:**

```tsx
const [expandedStateId, setExpandedStateId] = useState<string | null>(null)

// In the states table, add a column with expand/collapse toggle
// When expanded, render a sub-row with role mappings filtered for that state

{
    expandedStateId === state.wfstateid && (
        <div className="px-6 py-3 bg-gray-50 dark:bg-slate-800/50 border-t">
            <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-600">
                    Role Mappings
                </span>
                <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openRoleMappingForm(state)}
                >
                    <Plus className="h-3 w-3 mr-1" /> Add Role
                </Button>
            </div>
            {/* role mappings mini-table or list for this state */}
        </div>
    )
}
```

**Verification:**

```bash
npm run build
```

---

## Task 4: Create TransitionsSection with Inline Allowed Actions

**Files:**

- Create: `pages/WorkflowSetup/components/TransitionsSection.tsx` — Transitions table + expandable allowed actions per transition

**Steps:**

- [ ] Create `TransitionsSection.tsx` combining logic from `TransitionsTab.tsx`, `AllowedActionsTab.tsx`, and transition activities
- [ ] Wrap in `SectionCard` with icon `GitBranch`, variant `amber`, title "Transitions & Routing", subtitle "Define how requests move between states and what actions become available after each transition"
- [ ] If no states exist, show dependency hint: "Define states in Section 2 before creating transitions"
- [ ] Transitions table: From State → Action → To State, Action Type, Category, Actions (Edit/Delete/Expand)
- [ ] Expand reveals two sub-sections:
    - **Allowed Actions**: actions available after this transition (from `WFTransitionAllowedActions`)
    - **Transition Activities**: activities triggered by this transition (from `WFTransitionActionActivity` where triggertype = 'TRANSITIONID')
- [ ] Reuse `TransitionForm`, `AllowedActionForm` modals
- [ ] Verify build passes

**Code pattern:**

```tsx
{
    expandedTransitionId === transition.transitionid && (
        <div className="px-6 py-3 bg-amber-50/50 dark:bg-amber-900/10 border-t space-y-4">
            {/* Allowed Actions sub-section */}
            <div>
                <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Allowed Actions</span>
                    <Button size="sm">+ Add Allowed Action</Button>
                </div>
                {/* mini-table of allowed actions for this transition */}
            </div>
            {/* Transition Activities sub-section */}
            <div>
                <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Activities</span>
                </div>
                {/* list of activities triggered by this transition */}
            </div>
        </div>
    )
}
```

**Verification:**

```bash
npm run build
```

---

## Task 5: Create StateActionMapSection

**Files:**

- Create: `pages/WorkflowSetup/components/StateActionMapSection.tsx` — State-Action Map table wrapped in SectionCard

**Steps:**

- [ ] Create `StateActionMapSection.tsx` extracting logic from `StateActionMapTab.tsx`
- [ ] Wrap in `SectionCard` with icon `Calendar`, variant `rose`, title "State-Action Availability", subtitle "Control which actions are available at which states with effective date ranges"
- [ ] Pass `totalCount` and `showCounter`
- [ ] Keep columns: State, Action, From Date, To Date, Actions
- [ ] Remove LOB/Sub-LOB columns (already filtered by URL context)
- [ ] Keep all CRUD logic identical
- [ ] Verify build passes

---

## Task 6: Rewrite WorkflowSetupDetail as Section-Based Layout

**Files:**

- Modify: `pages/WorkflowSetup/WorkflowSetupDetail.tsx` — Replace tabs with sections

**Steps:**

- [ ] Remove all tab imports (StatesTab, ActionsTab, etc.)
- [ ] Remove `Tabs`, `TabPanel` imports and `TABS` constant
- [ ] Remove `activeTab` state
- [ ] Import new section components: `ActionsSection`, `ActivitiesSection`, `StatesSection`, `TransitionsSection`, `StateActionMapSection`
- [ ] Compute `sublob` as `null` when param is `'_'`
- [ ] Replace tab rendering with vertical section layout:

```tsx
<div className="flex-1 overflow-auto p-4 space-y-6">
    {/* Section 1: Foundation */}
    <div className="space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 px-1">
            Step 1 — Foundation
        </h3>
        <ActionsSection
            processtypecode={processtypecode}
            lob={lob}
            sublob={displaySublob}
        />
        <ActivitiesSection
            processtypecode={processtypecode}
            lob={lob}
            sublob={displaySublob}
        />
    </div>

    {/* Section 2: States & Roles */}
    <div className="space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 px-1">
            Step 2 — States & Roles
        </h3>
        <StatesSection
            processtypecode={processtypecode}
            lob={lob}
            sublob={displaySublob}
        />
    </div>

    {/* Section 3: Routing */}
    <div className="space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 px-1">
            Step 3 — Transitions & Routing
        </h3>
        <TransitionsSection
            processtypecode={processtypecode}
            lob={lob}
            sublob={displaySublob}
        />
    </div>

    {/* Section 4: Availability */}
    <div className="space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 px-1">
            Step 4 — Availability Control
        </h3>
        <StateActionMapSection
            processtypecode={processtypecode}
            lob={lob}
            sublob={displaySublob}
        />
    </div>
</div>
```

- [ ] Verify build passes

---

## Task 7: Cleanup — Delete Old Tab Components

**Files:**

- Delete: `components/StatesTab.tsx`
- Delete: `components/ActionsTab.tsx`
- Delete: `components/TransitionsTab.tsx`
- Delete: `components/AllowedActionsTab.tsx`
- Delete: `components/RoleMappingsTab.tsx`
- Delete: `components/StateActionMapTab.tsx`
- Delete: `components/ActivitiesTab.tsx`

**Steps:**

- [ ] Delete all 7 old tab files
- [ ] Run `npm run build` to confirm no remaining imports reference them
- [ ] Fix any broken imports if found
- [ ] Final build verification

**Verification:**

```bash
npm run build
# Expected: zero errors, no references to deleted files
```

---

## Task 8: Final Build + Commit

**Steps:**

- [ ] `npm run build` — zero errors
- [ ] Commit: "refactor(workflow): replace tabs with flow-driven section layout"
