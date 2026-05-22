# Skill: DatePicker Time Selection (`enableTime` & `timeFormat`)

> **When to load:** When building any UI that needs both date AND time selection — e.g. scheduling, log filtering, audit ranges, deployment windows, or any form/filter where time precision matters.

---

## Overview

The existing `DatePicker` and `RHFDateInput` components support optional time selection via two props. No new components are needed — just add props to the existing ones.

**Key principle:** The `timeFormat` prop only controls the **display**. The stored/API value is **always 24-hour format** (`YYYY-MM-DD HH:mm:ss`), regardless of the display setting.

---

## Props

| Prop         | Type             | Default | Available On                 | Description                                                          |
| ------------ | ---------------- | ------- | ---------------------------- | -------------------------------------------------------------------- |
| `enableTime` | `boolean`        | `false` | `DatePicker`, `RHFDateInput` | Enables time selection panel after date pick                         |
| `timeFormat` | `'24h' \| '12h'` | `'24h'` | `DatePicker`, `RHFDateInput` | Display format for the time UI. Does **not** affect the stored value |

---

## Usage Examples

### 1. Date + Time in RHF form (24h — default)

```tsx
<RHFDateInput
    name="startDate"
    label="Start Date & Time"
    storeAsString
    enableTime
/>
```

### 2. Date + Time in RHF form (12h with AM/PM toggle)

```tsx
<RHFDateInput
    name="startDate"
    label="Start Date & Time"
    storeAsString
    enableTime
    timeFormat="12h"
/>
```

### 3. Standalone DatePicker (outside RHF)

```tsx
<DatePicker value={date} onChange={setDate} enableTime />
<DatePicker value={date} onChange={setDate} enableTime timeFormat="12h" />
```

### 4. Date only (unchanged — existing behaviour)

```tsx
<RHFDateInput name="dueDate" label="Due Date" storeAsString />
```

---

## User Flow

1. User clicks the date picker → **calendar opens** as usual
2. User selects a date → **time picker panel slides in** (hour + minute scrollable columns)
3. User picks hour and minute, then clicks **Confirm**
4. Or clicks **Back** to change the date
5. **Time is optional** — defaults to `00:00:00` if user doesn't select
6. Outside click or Escape closes the picker normally

### 24h mode (`timeFormat="24h"`, default)

- Hour column shows: `00` to `23`
- Trigger display: `01 Apr 2026 14:30`

### 12h mode (`timeFormat="12h"`)

- Hour column shows: `01` to `12`
- **AM / PM toggle** appears above the columns
- Trigger display: `01 Apr 2026 02:30 PM`

---

## Output Format (API / Backend)

**Always** `"YYYY-MM-DD HH:mm:ss"` in 24-hour format, regardless of `timeFormat` display prop.

```
"2026-04-01 14:30:00"   ← 2:30 PM
"2026-04-01 00:00:00"   ← midnight (default when time not selected)
"2026-04-01 09:15:00"   ← 9:15 AM
```

Without `enableTime`, the output remains `"YYYY-MM-DD"` — no breaking change.

---

## Zod Schema Compatibility

When using `enableTime`, the field still stores a string. Use `z.string()` in the schema — the value will be `"YYYY-MM-DD HH:mm:ss"` instead of `"YYYY-MM-DD"`.

```typescript
export const mySchema = z.object({
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
})
```

---

## Important Notes

- `enableTime` passes through `RHFDateInput` automatically — no changes needed to the RHF wrapper
- `timeFormat` is **display-only** — backend always receives 24h format
- When parsing datetime strings that may contain time, use `.split(' ')[0]` to extract the date portion (e.g. for `minDate`/`maxDate` constraints)
- The time picker panel reuses the same portal, animations, and dark mode support as the calendar panel

---

## Files

| File                                                 | Role                                                                                                |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `src/components/ui/form-inputs/DatePicker.tsx`       | Core component — `enableTime`, `timeFormat` props, `TimePickerPanel` sub-component, 12h/24h helpers |
| `src/components/ui/form-inputs/rhf/RHFDateInput.tsx` | RHF wrapper — props pass through automatically, no changes needed                                   |

---

## Currently Used In

- DB Export → **Data Changes** tab (`DataChangesTab.tsx`) — from/to date pickers with `enableTime`
- DB Export → **Schema Changes** tab (`SchemaChangesTab.tsx`) — from/to date pickers with `enableTime`
