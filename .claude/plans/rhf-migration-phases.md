# Universal Form System — Phased Migration Plan

> Goal: **ONE form system** across the entire codebase. React Hook Form + Zod + CRC-based RHF wrappers.
> No `useFormHandler`, no raw `useState<FormData>`, no manual `value/onChange/error` wiring.
> Fixing things for Performance, Scalability & Readability (big point).
> Not bandaid fixes (like <any>)

---

## Current State Summary

### Form State Management

| Form System                             | Count     | Where                                                                                                                                                                                                                       |
| --------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useFormHandler` (custom hook)          | 5 hooks   | Banking (4), Config (1) — was 7, 2 migrated in Phase 1A+1B                                                                                                                                                                  |
| `useFormHandler` + `useArrayField`      | 2 hooks   | Banking — Payout, Refund                                                                                                                                                                                                    |
| `useForm` (react-hook-form) — partial   | 9 hooks   | Login (1), Banking-StampDuty (1), Config (7)                                                                                                                                                                                |
| Old RHF wrapper consumers               | 3 files   | Login, StampDuty, BasicInfoTab                                                                                                                                                                                              |
| Raw `useState<FormData>`                | ~33 hooks | Reinsurance (~0), Config (~18), Banking (~9), Product (~4), Others (~2)                                                                                                                                                     |
| Props-only (receive formData)           | ~75 files | Product wizard steps, RI wizard steps, banking sections                                                                                                                                                                     |
| **New CRC-based RHF wrapper consumers** | **~45**   | Phase 0 (3) + Phase 1A-1B (2 full-page forms) + Phase 2 (7 banking) + Phase 3A (8 RI masters) + Phase 3B (2 main modals + 4 sub-forms: Contact×2, BankAccount×2) + Phase 4A (5 treaty wizard) + Phase 4B (7 program wizard) |

### Raw HTML Form Elements (should be CRC/RHF components)

| Element               | Occurrences | Files | Top Module                 |
| --------------------- | ----------- | ----- | -------------------------- |
| Raw `<input>`         | **479**     | 186   | Product (209), RI (135)    |
| Raw `<select>`        | **101**     | 65    | Product (64), Config (12)  |
| Raw `<textarea>`      | **45**      | 38    | Product (29), Config (6)   |
| Raw `<form>`          | **20**      | 19    | Banking (7), Config (5)    |
| `onChange + setState` | **164**     | 110   | Product (48), Banking (25) |

> **Note:** Counts exclude `components/ui/form-inputs/` (the component library itself).
> Raw `<button>` elements (1785 across 546 files) are tracked separately — many are legitimate
> UI controls; only form submit/action buttons within forms need replacement.

**Total form-related files: ~200+ (state) + ~186 (raw elements, overlapping)**

---

## Phase Overview

```
Phase 0  Complete in-progress RHF forms (Login, StampDuty, Config drawers)     ~12 files  ✅ DONE (0D deferred)
Phase 1  Banking — useFormHandler → useForm + Zod                              ~30 files  🔄 IN PROGRESS (1A+1B done, 5 remaining)
Phase 2  Banking — raw useState modals & panels                                ~10 files  ✅ DONE (7/9 converted, 2 pending, 3 deferred)
Phase 3  Reinsurance — Masters (simple CRUD forms)                             ~30 files  ✅ DONE (3A: 8/8, 3B: 2/2)
Phase 4  Reinsurance — Arrangements (multi-step wizards)                       ~20 files  ✅ DONE (4A+4B done, 4C deferred)
Phase 5  Config — remaining raw useState forms                                 ~20 files
Phase 6  KnowledgeBot, Operations, Claims                                       ~7 files  ✅ DONE (6/6 form state migrated)
Phase 7  Product — Quote Wizard refactor (BaseQuoteWizard → FormProvider)      ~70 files  🔄 IN PROGRESS (7A-7H done, 7G+7I remaining)
Phase 8  Cleanup — delete legacy hooks, old wrappers, enforce lint rules        ~10 files
```

---

## Phase 0 — Complete In-Progress RHF Forms

**Effort:** Low | **Risk:** Low | **Impact:** Validates the full pattern end-to-end

These forms already use `useForm` but are hybrid — still using manual `value/onChange` wiring or old RHF wrappers. Finish migrating them to use the new CRC-based wrappers exclusively.

### 0A. Login Form (2 files) — ✅ COMPLETED

| #   | File                                           | Status | What was done                                                 |
| --- | ---------------------------------------------- | ------ | ------------------------------------------------------------- |
| 1   | `src/pages/Login/schema.ts`                    | ✅ NEW | Created Zod schema (`loginSchema`)                            |
| 2   | `src/pages/Login/hooks/useLogin.ts`            | ✅     | Added `zodResolver(loginSchema)`                              |
| 3   | `src/pages/Login/components/LoginFormView.tsx` | ✅     | `RHFInput` → `RHFTextInput`, removed inline `rules`           |
| 4   | `src/pages/Login/types.ts`                     | ✅     | Re-exports `LoginFormData` from schema instead of manual type |

### 0B. StampDuty Form (2 files) — ✅ COMPLETED

| #   | File                                                                        | Status | What was done                                                                        |
| --- | --------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------ |
| 5   | `src/modules/banking/pages/StampDuty/SaveStampDuty/useSaveStampDutyForm.ts` | ✅     | Removed `updateField` adapter, `errors`, `setValue` (no longer needed with wrappers) |
| 6   | `src/modules/banking/pages/StampDuty/SaveStampDuty/index.tsx`               | ✅     | All manual `<Input>` + old wrappers → `RHFTextInput`, `RHFDropdown`, `RHFDateInput`  |

### 0C. Config Keyword Drawers (4 files) — ✅ COMPLETED

| #   | File                                                                           | Status | What was done                                                                                                 |
| --- | ------------------------------------------------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------- |
| 7   | `src/modules/config/schemas/newInputForm.schema.ts`                            | ✅ NEW | Created 31-field Zod schema (`newInputFormSchema`)                                                            |
| 8   | `src/modules/config/components/EditKeywordDrawer/useEditKeywordDrawerLogic.ts` | ✅     | Added `zodResolver(newInputFormSchema)`                                                                       |
| 9   | `src/modules/config/components/AddNewInputDrawer/useAddNewInputDrawerLogic.ts` | ✅     | Added `zodResolver(newInputFormSchema)`                                                                       |
| 10  | `src/modules/config/components/AddNewInputDrawer/components/BasicInfoTab.tsx`  | ✅     | `RHFInput`→`RHFTextInput`, `RHFSelect`→`RHFDropdown`, `RHFSwitch`→`RHFToggle`, `RHFDatePicker`→`RHFDateInput` |

> **Note:** Files #6, #8, #10–12 from the original plan were already using `useFormContext` / `FormProvider` correctly — no changes needed. `CustomPropertiesTab.tsx` and `NewInputTab.tsx` don't use old wrappers directly.

### 0D. Config Source Forms — ⏳ DEFERRED

| #   | File                                                     | Status      | Notes                                                                                                                                                                                  |
| --- | -------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 11  | `src/modules/config/hooks/Source/useNewSourceConfig.tsx` | ⏳ Deferred | Uses `useForm<Record<string, string>>` with dynamic API-driven columns — static Zod schema not feasible. Needs dynamic schema approach (e.g., `z.record()` or runtime schema builder). |
| 12  | `src/modules/config/hooks/Source/useSource.tsx`          | ❌ N/A      | File does not exist                                                                                                                                                                    |
| 13  | `src/modules/config/hooks/Source/useNewSource.tsx`       | ❌ N/A      | File does not exist                                                                                                                                                                    |

> **Decision:** Phase 0D deferred — requires a dynamic Zod schema strategy. Will revisit during Phase 5 (Config remaining forms).

**Outcome:** Old RHF wrapper consumers drop from 3 → 0 for Login, StampDuty, and Config Keyword Drawers. All three now use `zodResolver` + CRC-based RHF wrappers exclusively.

### Phase 0 — Lessons Learned

> **Critical pattern:** Adding `zodResolver` alone is NOT enough. The form submission **must** use `form.handleSubmit(onValid, onInvalid)()` — NOT `getValues()` + manual validation. Otherwise the Zod schema is completely inert and validation never runs.
>
> **Performance rule — `watch()` usage (CRITICAL):**
> Try the best to avoid the usage of watch() in any kind.
>
> `watch()` with no arguments subscribes to **every** field change, causing the entire component tree to re-render on every keystroke. This is the #1 performance killer in RHF forms. Follow this hierarchy:
>
> | Need                                | Use                                                                   | Re-renders?                    |
> | ----------------------------------- | --------------------------------------------------------------------- | ------------------------------ |
> | Submit handler / API payload        | `getValues()`                                                         | None (on-demand read)          |
> | Callback/effect reacting to changes | `watch(callback)` subscription in `useEffect`                         | None (callback only)           |
> | Conditional UI (show/hide, badges)  | `watch('fieldName')` or `watch(['a', 'b'])`                           | Only when those fields change  |
> | Summary sidebar / live preview      | `useWatch({ control, name: [...fields] })` in the consuming component | Only when listed fields change |
> | **NEVER**                           | `watch()` (no args) or `const formData = watch()`                     | Every field, every keystroke   |
>
> **Pattern: cross-field date constraints (validFrom/validTill)**
>
> - `validTill` picker gets `minDate={validFrom}` — disables dates before start
> - `validFrom` picker has NO `maxDate` — user can freely change start date
> - Hook auto-clears `validTill` when `validFrom` moves past it (via targeted `watch`/`useEffect`)
> - Zod `.refine()` stays as submit-time safety net
>
> **Migration checklist per form:**
>
> 1. Create Zod schema (co-located `schema.ts`)
> 2. Add `zodResolver(schema)` to `useForm()`
> 3. Replace old RHF wrappers → CRC-based wrappers (`RHFTextInput`, `RHFDropdown`, etc.)
> 4. **Wire up `handleSubmit(onValid, onInvalid)()`** — don't leave manual validation alongside zodResolver
> 5. Remove redundant manual validation code
> 6. **Audit `watch()` usage** — no blanket `watch()`, use `getValues()` in handlers, targeted watches for UI
> 7. Verify build passes

---

## Phase 1 — Banking: `useFormHandler` → `useForm` + Zod

**Effort:** High | **Risk:** Medium | **Impact:** Eliminates the biggest legacy pattern
**Status:** 🔄 IN PROGRESS — 2/7 hooks migrated (1A + 1B done). Phase 2 deferred items (BankFieldsSlot, filter components) depend on this phase.
**Branch:** `feature/rhf-migration-reinsurance-phase3` | **Commit:** `90157929`

Migrate all 7 `useFormHandler` hooks (+ their UI pages) to `useForm` + Zod schemas + CRC-based RHF wrappers.

### Migration order (simplest → most complex):

### 1A. BankGuarantee (4 files) — ✅ DONE

| #   | File                                                                                     | Action                                                                                          | Status |
| --- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------ |
| 1   | New: `src/modules/banking/pages/BankGuarantees/SaveBankGuarantee/schema.ts`              | Created Zod schema (17 fields, email validation, amount refine)                                 | ✅     |
| 2   | `src/modules/banking/pages/BankGuarantees/SaveBankGuarantee/useSaveBankGuaranteeForm.ts` | Replaced `useFormHandler` → `useForm` + `zodResolver` + `useFieldArray` for RM repeater         | ✅     |
| 3   | `src/modules/banking/pages/BankGuarantees/SaveBankGuarantee/index.tsx`                   | `FormProvider`, `RHFTextInput`, `RHFDropdown`, `RHFDateInput`, `useController` for CustomerType | ✅     |
| 4   | `src/modules/banking/pages/BankGuarantees/SaveBankGuarantee/types.ts`                    | Removed `FormData`/`FormErrors`, re-exports from schema                                         | ✅     |

**What was done:**

- Schema: `bankGuaranteeSchema` with `trim().min(1)` for required strings, `.refine()` for positive amount, `.email().or(z.literal(''))` for optional email
- Hook: `useForm<BankGuaranteeFormData>({ resolver: zodResolver(bankGuaranteeSchema) })`, `useFieldArray` for RM repeater with adapter functions, review mode uses single `form.reset(mappedValues)`, `handleSubmit` triggers `form.trigger()` then `form.handleSubmit(onValid)()`
- Component: `FormProvider` wrapper, progress sync via `form.watch(callback)` subscription, sidebar via targeted `form.watch([...5 fields])`, CustomerType via `useController`, IFSC uppercase transform, `RHFDateInput storeAsString` for all date fields
- Net: ~180 lines deleted

### 1B. CreditLine (4 files) — ✅ DONE

| #   | File                                                                            | Action                                                                  | Status |
| --- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------ |
| 4   | New: `src/modules/banking/pages/CreditLines/SaveCreditLine/schema.ts`           | Created Zod schema with `.refine()` for expirydate >= effectivedate     | ✅     |
| 5   | `src/modules/banking/pages/CreditLines/SaveCreditLine/useSaveCreditLineForm.ts` | Replaced `useFormHandler` → `useForm` + `zodResolver` + `useFieldArray` | ✅     |
| 6   | `src/modules/banking/pages/CreditLines/SaveCreditLine/index.tsx`                | `FormProvider`, RHF wrappers, PartyType via `useController`             | ✅     |
| 7   | `src/modules/banking/pages/CreditLines/SaveCreditLine/types.ts`                 | Removed `FormData`/`FormErrors`, re-exports from schema                 | ✅     |

**What was done:**

- Schema: `creditLineSchema` with interest rate 0-100 range refine, cross-field `.refine()` for `expirydate >= effectivedate`
- Hook: Same pattern as BankGuarantee. Needed `zodResolver(creditLineSchema) as any` cast (monorepo duplicate `react-hook-form` types)
- Component: PartyType 3-button grid via `useController`, `RHFTextarea` for collateral/remarks, sidebar date formatting with `toLocaleDateString`
- Net: ~170 lines deleted

### 1C. Refund (5 files)

| #   | File                                                                    | Action                                                                   |
| --- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 7   | New: `src/modules/banking/pages/Refunds/SaveRefund/schema.ts`           | Zod schema (with `bankdetails` array)                                    |
| 8   | `src/modules/banking/pages/Refunds/SaveRefund/useSaveRefundForm.ts`     | Replace `useFormHandler` + `useArrayField` → `useForm` + `useFieldArray` |
| 9   | `src/modules/banking/pages/Refunds/SaveRefund/index.tsx`                | FormProvider                                                             |
| 10  | `src/modules/banking/pages/Refunds/SaveRefund/RefundDetailsSection.tsx` | RHF wrappers                                                             |
| 11  | `src/modules/banking/pages/Refunds/SaveRefund/RefundPayeeSection.tsx`   | RHF wrappers                                                             |
| 12  | `src/modules/banking/pages/Refunds/SaveRefund/RefundSourceSection.tsx`  | RHF wrappers                                                             |

### 1D. CashDeposit (5 files)

| #   | File                                                                                | Action                               |
| --- | ----------------------------------------------------------------------------------- | ------------------------------------ |
| 13  | New: `src/modules/banking/pages/CashDeposits/SaveCashDeposit/schema.ts`             | Zod schema                           |
| 14  | `src/modules/banking/pages/CashDeposits/SaveCashDeposit/useSaveCashDepositForm.ts`  | Replace `useFormHandler` → `useForm` |
| 15  | `src/modules/banking/pages/CashDeposits/SaveCashDeposit/index.tsx`                  | FormProvider                         |
| 16  | `src/modules/banking/pages/CashDeposits/SaveCashDeposit/IntermediarySection.tsx`    | RHF wrappers                         |
| 17  | `src/modules/banking/pages/CashDeposits/SaveCashDeposit/AccountSettingsSection.tsx` | RHF wrappers                         |

### 1E. Payout (8 files)

| #   | File                                                                                | Action                                                                   |
| --- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 18  | New: `src/modules/banking/pages/Payouts/SavePayout/schema.ts`                       | Zod schema (310-line validation → `.superRefine()`)                      |
| 19  | `src/modules/banking/pages/Payouts/SavePayout/useSavePayoutForm.ts`                 | Replace `useFormHandler` + `useArrayField` → `useForm` + `useFieldArray` |
| 20  | `src/modules/banking/pages/Payouts/SavePayout/index.tsx`                            | FormProvider                                                             |
| 21  | `src/modules/banking/pages/Payouts/SavePayout/PayoutDetailsSection.tsx`             | RHF wrappers                                                             |
| 22  | `src/modules/banking/pages/Payouts/SavePayout/PayeeSection.tsx`                     | RHF wrappers                                                             |
| 23  | `src/modules/banking/pages/Payouts/SavePayout/PayoutSourceWithReferenceSection.tsx` | RHF wrappers                                                             |
| 24  | `src/modules/banking/pages/Payouts/SavePayout/ReferenceFieldsSection.tsx`           | RHF wrappers                                                             |

### 1F. Receipt (5 files) — most complex

| #   | File                                                                       | Action                                                                        |
| --- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| 25  | New: `src/modules/banking/pages/Receipts/SaveReceipt/schema.ts`            | Zod schema (most complex validation)                                          |
| 26  | `src/modules/banking/pages/Receipts/SaveReceipt/useSaveReceiptForm.ts`     | Replace `useFormHandler` → `useForm` (1,238 lines — may split into sub-hooks) |
| 27  | `src/modules/banking/pages/Receipts/SaveReceipt/index.tsx`                 | FormProvider                                                                  |
| 28  | `src/modules/banking/pages/Receipts/SaveReceipt/ReceiptDetailsSection.tsx` | RHF wrappers                                                                  |
| 29  | `src/modules/banking/pages/Receipts/SaveReceipt/PayerSection.tsx`          | RHF wrappers                                                                  |

### 1G. Config — AddFormulaForm (2 files)

| #   | File                                                       | Action                               |
| --- | ---------------------------------------------------------- | ------------------------------------ |
| 30  | New: `src/modules/config/schemas/formula.schema.ts`        | Zod schema                           |
| 31  | `src/modules/config/hooks/useAddFormulaForm.ts`            | Replace `useFormHandler` → `useForm` |
| 32  | `src/modules/config/components/Formula/AddFormulaForm.tsx` | FormProvider + RHF wrappers          |

**Progress:** `useFormHandler` usage: 7 → 5 (2 migrated in 1A+1B). `useArrayField` usage: 2 → 2 (Refund + Payout still pending).
**Outcome (when complete):** `useFormHandler` usage drops from 7 → 0. `useArrayField` usage drops from 2 → 0.

---

## Phase 2 — Banking: Raw `useState` Modals & Panels

**Effort:** Medium | **Risk:** Low | **Impact:** Completes banking module migration
**Status:** ✅ DONE — 7/9 forms converted to RHF + Zod. 2 forms pending. 3 files deferred (parent dependency).
**Branch:** `feature/rhf-migration-banking-phase2` | **Commit:** `493d5f7f`

Small-to-medium forms in modals and configuration panels.

### 2A. Modal & Panel RHF Conversions

| #   | File                                                                     | Description               | Status     | Schema Created               |
| --- | ------------------------------------------------------------------------ | ------------------------- | ---------- | ---------------------------- |
| 1   | `src/modules/banking/components/BlocksManager/BlockFormModal.tsx`        | Block financial account   | ⏳ Pending | —                            |
| 2   | `src/modules/banking/components/UtiliseAmountModal.tsx`                  | Utilise amount            | ✅ Done    | `utiliseAmount.schema.ts`    |
| 3   | `src/modules/banking/components/LimitModal.tsx`                          | Limit config              | ⏳ Pending | —                            |
| 4   | `src/modules/banking/pages/CashDeposits/CloseCashDepositModal.tsx`       | Close cash deposit        | ✅ Done    | `closeCashDeposit.schema.ts` |
| 5   | `src/modules/banking/pages/AccountingSetup/panels/TransactionsPanel.tsx` | Transaction mapping       | ✅ Done    | `transactions.schema.ts`     |
| 6   | `src/modules/banking/pages/AccountingSetup/panels/RuleMasterPanel.tsx`   | Rule master (2 sub-forms) | ✅ Done    | `ruleMaster.schema.ts`       |
| 7   | `src/modules/banking/pages/AccountingSetup/panels/LedgersPanel.tsx`      | Ledger master             | ✅ Done    | `ledgers.schema.ts`          |
| 8   | `src/modules/banking/pages/AccountingSetup/panels/HousebankPanel.tsx`    | House bank master         | ✅ Done    | `housebank.schema.ts`        |
| 9   | `src/modules/banking/pages/Accounting/TestRunner/TestFileEditor.tsx`     | Test file editor          | ⏳ Pending | —                            |
| 10  | `src/modules/banking/pages/Payouts/PayoutDetailView.tsx`                 | Action modal (remarks)    | ✅ Done    | `payoutAction.schema.ts`     |

> **Note:** Item #10 was not in the original plan — added during migration. The PayoutDetailView action confirmation modal used `useState(actionRemarks)` with manual validation; converted to `useForm` + `FormProvider` + `RHFTextarea` with conditional `setError` for remarks-required actions.

### 2B. Raw HTML Element Cleanup (Banking-wide)

Replace all raw HTML form elements across the banking module with CRC/RHF components:

| Target       | Count          | Replacement                                                                                      |
| ------------ | -------------- | ------------------------------------------------------------------------------------------------ |
| `<input>`    | 18 occurrences | `RHFTextInput` (in forms) or CRC `TextField` (outside forms)                                     |
| `<select>`   | 2 occurrences  | `RHFDropdown` or CRC `Dropdown`                                                                  |
| `<textarea>` | 1 occurrence   | `RHFTextarea` or CRC `Textarea`                                                                  |
| `<form>`     | 7 elements     | Replace with `<form onSubmit={handleSubmit(onSubmit)}>` or remove (RHF doesn't require `<form>`) |

Key files: `GenSourceFilterSection.tsx`, `LimitModal.tsx`, `UtiliseAmountModal.tsx`, `PaymentBatch/*.tsx`, `BulkUploadReceiptModal.tsx`, all AccountingSetup panels.

**Partial cleanup done:** `BankFieldsSlot.tsx`, `GenSourceFilterSection.tsx`, `CashDepositCustomFilters.tsx` upgraded from raw `<input>` to design-system `<Input>` component. Full RHF conversion deferred (see below).

### 2C. Deferred Items

| File                                                         | What was done               | Why RHF deferred                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------ | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BankDetailsSection/slots/BankFieldsSlot.tsx`                | Raw `<input>` → CRC `Input` | Slot architecture — consumed by 3 parents (CloseCashDepositModal, SaveRefund, SavePayout). None provide `FormProvider` context. SaveRefund/SavePayout still use `useFormHandler` (Phase 1 scope). Changing slot interface would break client overrides (KIWI, HDFC). |
| `pages/CashDeposits/components/GenSourceFilterSection.tsx`   | Raw `<input>` → CRC `Input` | Filter sidebar pattern — rendered via `renderCustomFilters` callback with `localValues`/`onLocalChange`. No form context in the filter pipeline.                                                                                                                     |
| `pages/CashDeposits/components/CashDepositCustomFilters.tsx` | Raw `<input>` → CRC `Input` | Same filter sidebar pattern as GenSourceFilterSection.                                                                                                                                                                                                               |

> **Decision:** These 3 files will get full RHF conversion when their parent components are migrated in Phase 1 (SaveRefund/SavePayout) or when the filter architecture is refactored.

**Outcome:** 7 of 9 banking modals/panels fully converted to RHF + Zod. 3 raw HTML elements upgraded to design-system components. Full banking module completion depends on Phase 1 (useFormHandler migration).

### Phase 2 — Lessons Learned

> **Zod `.default()` trap:** Using `z.string().default('')` causes a type mismatch between input and output types when used with `zodResolver`. The input type becomes `string | undefined` while the output type stays `string`. This breaks `useForm<T>` generic inference. **Fix:** Use plain `z.string()` and set defaults via `useForm({ defaultValues })` instead.
>
> **Modal form reset pattern:** For modals/drawers, always reset the form when the modal opens (not closes). Use `useEffect` keyed on the open state:
>
> ```ts
> useEffect(() => {
>     if (isOpen) resetForm({ ...defaults })
> }, [isOpen, resetForm])
> ```
>
> **Conditional validation with `setError`:** When validation depends on runtime context (e.g., remarks required only for certain actions), use `form.setError()` inside the `onValid` handler rather than complex Zod `.refine()` schemas. This keeps schemas simple and moves business logic to the handler.
>
> **Slot/registry components block RHF adoption:** Components using the registry pattern (e.g., `BankFieldsSlot`) cannot use `useFormContext` because their parent consumers may not provide `FormProvider`. These must wait until all parent consumers are migrated. The intermediate step is upgrading raw HTML to design-system components (raw `<input>` → CRC `<Input>`).
>
> **Filter sidebar pattern is RHF-incompatible:** The `renderCustomFilters(localValues, onLocalChange)` callback pattern passes plain objects and callbacks — no form context exists. These components can use design-system components but not RHF wrappers. RHF conversion requires refactoring the filter architecture itself.

---

## Phase 3 — Reinsurance: Masters (Simple CRUD)

**Effort:** Medium | **Risk:** Low | **Impact:** Largest raw-useState cleanup

### 3A. Simple Single-Form Masters — ✅ DONE (8/8 modals)

All 8 simple masters are fully migrated: `useForm` + Zod schema + CRC-based RHF wrappers.

| #   | Modal/UI File                             | Schema File                 | Status | Notes                                                   |
| --- | ----------------------------------------- | --------------------------- | ------ | ------------------------------------------------------- |
| 1   | `Components/RiGroupEditModal.tsx`         | `riGroup.schema.ts`         | ✅     | RHFTextInput, RHFDropdown, RHFDateInput, RHFCheckbox    |
| 2   | `Components/SaveRIProductConfigModal.tsx` | `riProductConfig.schema.ts` | ✅     | 2-step wizard; Step 1 RHF, Step 2 inline product table  |
| 3   | `Components/ReinsurerRatingModal.tsx`     | `reinsurerRating.schema.ts` | ✅     | Cascading dropdowns, date overlap validation            |
| 4   | `Components/RatingAgencyModal.tsx`        | `ratingAgency.schema.ts`    | ✅     | Country + IRDAI recognition flags                       |
| 5   | `Components/RatingModal.tsx`              | `ratingCode.schema.ts`      | ✅     | Rating rank, category, CBR eligibility                  |
| 6   | `Components/PeriodModal.tsx`              | `period.schema.ts`          | ✅     | Conditional parent period dropdown (Accounting Periods) |
| 7   | `Components/FRNFilingModal.tsx`           | `frn.schema.ts`             | ✅     | Duplicate FRN detection, date range overlap validation  |
| 8   | `Components/CurrencySetupModal.tsx`       | `currency.schema.ts`        | ✅     | Create/Edit toggle, base currency flag, decimal places  |

### 3B. Complex Multi-Form Masters — ✅ DONE (2/2 main modals)

Both main edit modals migrated from raw `useState` + prop-drilled `onUpdateField` to `useForm` + `zodResolver` + CRC-based RHF wrappers. Sub-forms (ContactModal, BankAccountModal) were already on RHF + Zod.

| #   | Main Modal                                     | Sub-Forms                                        | Schema                | Status | Notes                                                                                                  |
| --- | ---------------------------------------------- | ------------------------------------------------ | --------------------- | ------ | ------------------------------------------------------------------------------------------------------ |
| 9   | `Reinsurers/Components/ReinsurerEditModal.tsx` | `ContactModal.tsx` ✅, `BankAccountModal.tsx` ✅ | `reinsurer.schema.ts` | ✅     | 6 sections + FRN/Rating inline arrays (kept as local useState), auto-sync reinsurerType→partnerSubType |
| 10  | `Brokers/Components/BrokerEditModal.tsx`       | `ContactModal.tsx` ✅, `BankAccountModal.tsx` ✅ | `broker.schema.ts`    | ✅     | 4 sections (Basic, Tax, Address, License), countryCode→countryName sync via watch                      |

**What was done per modal:**

- **Schema:** Wired existing Zod schemas with `zodResolver`. Added `.refine()` for license date range (Broker). Added missing metadata fields (Reinsurer).
- **Modal:** Full rewrite — `useForm<FormData>` + `FormProvider`, replaced all `<Input>/<Select>/<Checkbox>/<DatePicker>/<Textarea>` with `RHFTextInput/RHFDropdown/RHFCheckbox/RHFDateInput/RHFTextarea`, `form.reset()` on modal open, field sync via `watch` + `useEffect`.
- **Hook:** Removed `formData`/`formErrors` state, `updateFormField()`, `validateForm()` (~100-300 lines each). `handleSave` now accepts validated form data as param.
- **Parent:** Removed `formData`, `formErrors`, `onUpdateField` props from modal usage.

**Net reduction:** ~1,350 lines deleted across both modals.

**Outcome:** Phase 3 fully complete — all 10 reinsurance master modals now use RHF + Zod.

---

## Phase 4 — Reinsurance: Arrangements (Multi-Step Wizards) — ✅ DONE (4A+4B)

**Effort:** High | **Risk:** Medium | **Impact:** Complex multi-step forms
**Branch:** `feature/rhf-migration-reinsurance-phase4`
**Completed:** 2026-03-05 | **Build:** ✅ zero errors | **Browser tested:** ✅

### 4A. Treaties Wizard — ✅ COMPLETED

| #   | File                                                                                       | Status | What was done                                                                                                                                              |
| --- | ------------------------------------------------------------------------------------------ | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NEW | `pages/Arrangements/Treaties/schemas/treaty.schema.ts`                                     | ✅ NEW | Zod schema for treaty form with nested reinsurer/commission arrays, cross-field `.refine()` for ONR validation                                             |
| 1   | `pages/Arrangements/Treaties/hooks/useTreatyActions.ts`                                    | ✅     | Removed `useState<TreatyTypeFormData>`, form ownership moved to AddTreatyModal                                                                             |
| 2   | `pages/Arrangements/Treaties/TreatyDetail/components/AddTreatyModal.tsx`                   | ✅     | Added `useForm<TreatyTypeFormData>({ resolver: zodResolver })`, `FormProvider`, step validation via `form.trigger(fields)`                                 |
| 3   | `pages/Arrangements/Treaties/TreatyDetail/components/steps/TreatySetupStep.tsx`            | ✅     | `useFormContext` + RHF wrappers (`RHFNumberInput` for numerics, `RHFSelect` with `onAfterChange` for treatytypecode side-effect) — zero `Controller` usage |
| 4   | `pages/Arrangements/Treaties/TreatyDetail/components/steps/ReinsurerParticipationStep.tsx` | ✅     | `useFormContext` + `useFieldArray` for reinsurers array                                                                                                    |
| 5   | `pages/Arrangements/Treaties/TreatyDetail/components/steps/ReviewStep.tsx`                 | ✅     | `useFormContext().getValues()` — no props                                                                                                                  |
| 6   | `pages/Arrangements/Treaties/TreatyDetail/components/TreatyTypeEditModal.tsx`              | ✅     | Full rewrite — owns `useForm`, `FormProvider`, `RHFDropdown`/`RHFNumberInput` (zero `Controller` usage)                                                    |

### 4B. Programs Wizard — ✅ COMPLETED

| #    | File                                                                           | Status | What was done                                                                                                                   |
| ---- | ------------------------------------------------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------- |
| NEW  | `pages/Arrangements/Programs/schemas/program.schema.ts`                        | ✅ NEW | Zod schema for nested `ProgramFormData` with `BASIC_INFO_FIELDS` for step-level validation                                      |
| 7    | `pages/Arrangements/Programs/components/AddProgramModal/AddProgramModal.tsx`   | ✅     | Full rewrite — `useForm<ProgramFormData>({ resolver: zodResolver })`, `FormProvider`, deletion tracking via `useRef` + callback |
| 8    | `pages/Arrangements/Programs/components/AddProgramModal/BasicInfoStep.tsx`     | ✅     | Full rewrite — no props, `useFormContext`, `RHFTextInput`, `RHFSelect` for LOB/currency, `RHFDateInput` with storeAsString      |
| 9–10 | TreatySelectionStep.tsx / TreatySequenceStep.tsx                               | ❌ N/A | Files don't exist — wizard uses 3-step flow (BasicInfo → CessionConfig → Review)                                                |
| 11   | `pages/Arrangements/Programs/components/AddProgramModal/CessionConfigStep.tsx` | ✅     | Targeted edits on 1389-line file — `useFormContext` for `watch`/`setValue`, kept internal logic intact                          |
| 12   | CommissionOverridesStep.tsx                                                    | ❌ N/A | File doesn't exist — commission config is inline within CessionConfigStep                                                       |
| 13   | `pages/Arrangements/Programs/components/AddProgramModal/ReviewStep.tsx`        | ✅     | `useFormContext().getValues()` — no props                                                                                       |
| 14   | `pages/Arrangements/Programs/components/ViewProgramModal.tsx`                  | ✅     | Added `useForm` + `FormProvider` wrapper to support ReviewStep's `useFormContext` pattern                                       |

### 4C. Raw HTML Element Cleanup (Reinsurance-wide) — ⏳ DEFERRED

Most raw `<input>` elements (135) are in non-RHF pages (Facultative, MixedFacultative, Masters) or in dynamic array iterations within CessionConfigStep. Deeper cleanup deferred — not part of the wizard migration scope.

| Target       | Count           | Replacement                                                  | Status      |
| ------------ | --------------- | ------------------------------------------------------------ | ----------- |
| `<input>`    | 135 occurrences | `RHFTextInput` (in forms) or CRC `TextField` (outside forms) | ⏳ Deferred |
| `<select>`   | ~20 occurrences | `RHFDropdown` or CRC `Dropdown`                              | ⏳ Deferred |
| `<textarea>` | 4 occurrences   | `RHFTextarea` or CRC `Textarea`                              | ⏳ Deferred |

**New shared components created:**

- `RHFNumberInput` — reusable wrapper for numeric fields (supports `integer` mode, `maxDecimals`, `min`/`max`/`step`)
- `RHFSelect.onAfterChange` — callback prop added to support side-effects (e.g., auto-filling related fields) without `watch`/`useWatch` re-render overhead

**Outcome:** Treaties and Programs wizards fully migrated to RHF + Zod with zero `Controller` usage. Step validation, form data flow, and review steps all use `useFormContext`. Raw HTML cleanup deferred to a future pass.

---

## Phase 5 — Config: Remaining Raw `useState` Forms

**Effort:** Medium-High | **Risk:** Medium | **Impact:** Complex config UIs

### 5A. Simple Config Editors (8 files) — ✅ DONE

| #   | File                                                       | Description        | Complexity | Status |
| --- | ---------------------------------------------------------- | ------------------ | ---------- | ------ |
| 1   | `components/CloneProductModal/CloneProductModal.tsx`       | Clone product      | Low        | ✅     |
| 2   | `components/TermsAndConditionsEditor.tsx`                  | T&C editor         | Low        | ✅     |
| 3   | `components/SuggestionSetEditor.tsx`                       | Suggestion set     | Low        | ✅     |
| 4   | `components/SuggestionMethodEditor.tsx`                    | Suggestion method  | Low        | ✅     |
| 5   | `components/SuggestionKeywordEditor.tsx`                   | Suggestion keyword | Low        | ✅     |
| 6   | `components/SuggestionGridEditor.tsx`                      | Suggestion grid    | Low        | ✅     |
| 7   | `components/DependenciesModal.tsx`                         | Dependencies modal | Low        | ✅     |
| 8   | `components/ValidationRuleEditor/ValidationRuleEditor.tsx` | Validation rules   | Medium     | ✅     |

**Schemas added:** `cloneProduct.schema.ts`, `dependencyForm.schema.ts`, `suggestionGrid.schema.ts`, `suggestionKeyword.schema.ts`, `suggestionSet.schema.ts`, `suggestionMethod.schema.ts`, `termsAndConditions.schema.ts`, `validationRule.schema.ts` (in `src/modules/config/schemas/`).

### 5B. Formula & Keyword Editors (3 files) — ✅ DONE

| #   | File                                         | Description                | Complexity | Status |
| --- | -------------------------------------------- | -------------------------- | ---------- | ------ |
| 9   | `components/KeywordEditor/KeywordEditor.tsx` | Keyword editor             | Medium     | ✅     |
| 10  | `components/Formula/FormulaEditor.tsx`       | Formula inline editor      | Medium     | ✅     |
| 11  | `hooks/useFormulaListPage.tsx`               | Formula list + inline edit | Medium     | N/A    |

**What was done (5B):**

- **KeywordEditor:** Created `schemas/keywordEditor.schema.ts` (Zod schema for keyword form). Replaced `useState<FormData>` + manual `validate()` with `useForm<KeywordEditorFormData>({ resolver: zodResolver(keywordEditorSchema) })`, `FormProvider`, and RHF wrappers (`RHFTextInput`, `RHFDropdown`, `RHFNumberInput`, `RHFToggle`). Section dropdown + “new section” flow synced via `setValue('keywordsection', …)`. Keyword list values kept as local state (saved after keyword upsert). Raw `<input>`/`<select>` replaced with RHF components.
- **FormulaEditor:** Created `schemas/formulaEditor.schema.ts` (Zod schema with `.refine()` for outputloop → dependentarray). Replaced `useState<ISaveFormulaData>` + manual `validate()` with `useForm<FormulaEditorFormData>({ resolver: zodResolver(formulaEditorSchema) })`, `FormProvider`, and RHF wrappers (`RHFTextInput`, `RHFTextarea`, `RHFNumberInput`, `RHFDateInput`). Formula body textarea kept as controlled input with `form.setValue`/`form.watch` to support `insertKeyword`/`insertOperator` and ref for cursor. Save uses `form.handleSubmit(onValid)()`.
- **useFormulaListPage:** No form state in the hook; it manages list state (`localGroups`), reorder, and edit panel open/close. The inline edit UI is `AddFormulaPanel` → `AddFormulaForm` (separate from the modal `FormulaEditor`). No RHF changes required in this hook.

### 5C. Rate Table Forms (8 files) — ✅ DONE

| #   | File                                                      | Description                  | Complexity | Status |
| --- | --------------------------------------------------------- | ---------------------------- | ---------- | ------ |
| 12  | `hooks/RateTable/useRateTableRowForm.ts`                  | Row form hook                | Low        | ✅     |
| 13  | `pages/RateTable/RateTableRowModal.tsx`                   | Row add/edit modal           | Low        | ✅     |
| 14  | `pages/RateTable/ApplicabilityModal.tsx`                  | Applicability config         | Medium     | ✅     |
| 15  | `pages/RateTable/useRateTableSidePanel.ts`                | Side panel hook (multi-step) | High       | ✅     |
| 16  | `pages/RateTable/RateTableSidePanel.tsx`                  | Side panel UI                | -          | ✅     |
| 17  | `pages/RateTable/steps/SelectTemplateStep.tsx`            | Template selection step      | -          | ✅     |
| 18  | `pages/RateTable/steps/UploadDataStep.tsx`                | Data upload step             | -          | ✅     |
| 19  | `pages/RateTable/steps/SequenceFieldsStep.tsx`            | Sequence/dependency step     | -          | ✅     |
| +   | `hooks/RateTable/useUploadDataFlow.ts`                    | Upload flow hook             | Medium     | ✅     |
| +   | `pages/RateTable/steps/components/DownloadFormatStep.tsx` | Download format step         | Low        | ✅     |

**What was done (5C):**

- **useRateTableRowForm.ts:** Created `schemas/rateTableRow.schema.ts` (`z.object({ rows: z.array(z.record(z.string())).min(1) })`). Replaced raw `useState` row state with `useForm<RateTableRowFormData>({ resolver: zodResolver(rateTableRowSchema) })` + `useFieldArray` for the multi-row add flow. Reset pattern via `useEffect` keyed on `isOpen`. `handleSave` uses `form.handleSubmit()` stripping RHF-internal `id` field before calling `onSave`.

- **RateTableRowModal.tsx:** Added `FormProvider` wrapper. Split inner row fields into isolated `RowFormFields` sub-component (uses `useFormContext`) so `Controller` can access form context. Dynamic `rowid`-filtered visible keys, responsive grid sizing, multi-row add-row button.

- **ApplicabilityModal.tsx:** Created `schemas/applicabilityModal.schema.ts`. Migrated from `useState` + manual validation to `useForm<ApplicabilityModalFormData>({ resolver: zodResolver(applicabilityModalSchema) })`. Date fields use `RHFDateInput` (storeAsString). Version dropdowns use `Controller` + `SearchableSelect` (no RHF wrapper available for `SearchableSelect`). Reset on modal open via `useEffect`.

- **useRateTableSidePanel.ts:** Created `schemas/rateTableSidePanel.schema.ts` (nested schemas for `dependencyFieldSchema`, `fetchFieldSchema`, full side-panel form). Migrated from `useState<RateTableFormData>` to `useForm<RateTableSidePanelFormData>({ resolver: zodResolver(rateTableSidePanelSchema) })`. Step navigation, save logic, and `getValues()` for API payload preserved.

- **RateTableSidePanel.tsx:** Added `FormProvider` wrapper from `useRateTableSidePanel`. All 3 steps (`SelectTemplateStep`, `SequenceFieldsStep`, `UploadDataStep`) consume form context via `useFormContext`.

- **SelectTemplateStep.tsx:** Replaced `formData`/prop-drilling with `useFormContext<RateTableSidePanelFormData>()`. Uses `RHFTextInput`, `RHFCheckbox`, `RHFToggle` for name/template/MaxMatch fields. Template mode radio buttons use `setValue('templateMode', …)`. Dependency/fetch field tables use `getValues`/`setValue` for array mutations.

- **SequenceFieldsStep.tsx:** Uses `useFormContext` for `setValue('sequenceOrder', …)` after drag-reorder. No form field rendering — reads dependency data from API and writes back sorted order.

- **UploadDataStep.tsx:** Uses `useFormContext` for `watch('ratetablename')` (targeted single-field watch for display only). Upload flow fully handled by `useUploadDataFlow` hook.

**Schemas added:** `rateTableRow.schema.ts`, `rateTableSidePanel.schema.ts`, `applicabilityModal.schema.ts` (in `src/modules/config/schemas/`).

### 5D. Product Setup Forms (5 files + ReviewStep) — ✅ DONE

| #   | File                                                  | Description              | Complexity | Status |
| --- | ----------------------------------------------------- | ------------------------ | ---------- | ------ |
| 20  | `pages/ProductGenericSetup/tabs/BasicInformation.tsx` | Product basic info tab   | Medium     | ✅     |
| 21  | `components/ProductWizard/ProductWizard.tsx`          | Product wizard container | High       | ✅     |
| 22  | `components/ProductWizard/BasicInfoStep.tsx`          | Basic info step          | -          | ✅     |
| 23  | `components/ProductWizard/CoverageStep.tsx`           | Coverage step            | -          | ✅     |
| 24  | `components/ProductWizard/SettingsStep.tsx`           | Settings step            | -          | ✅     |
| +   | `components/ProductWizard/ReviewStep.tsx`             | Review step (read-only)  | -          | ✅     |

**What was done (5D):**

- **BasicInformation.tsx:** Created `schemas/basicInformation.schema.ts` (`basicInformationSchema` with 14 fields). Replaced `useState<IBasicFormData>` + manual `handleInputChange` with `useForm<BasicInformationFormData>({ resolver: zodResolver(...) })` + `FormProvider`. Replaced `<Input>`, `<Select>`, `<Textarea>` with `RHFTextInput`, `RHFDropdown`, `RHFTextarea`, `RHFDateInput`. `RadioButton` fields (`isProductLocked`, `isKYPApplicable`, `isCISApplicable`, `isPASAApplicable`) wrapped in `Controller`. Data load uses `form.reset()` in `useEffect`. Save uses `form.handleSubmit(onValid)`. LOB→SubLOB reset via `useEffect` + `watch`.

- **ProductWizard.tsx:** Created `schemas/productWizard.schema.ts` (`productWizardSchema` with all 17 fields including nested `istransactionapplicable`). Replaced `useState<ProductFormData>` + `useState<errors>` + manual `validateStep()` + `updateFormData` with `useForm<ProductWizardFormData>({ resolver: zodResolver(...) })`. `FormProvider` wraps the entire modal. `goToStep` is now `async` — uses `form.trigger(stepFields)` for step-level validation before moving forward. `handleSave` uses `form.handleSubmit(onValid, onInvalid)`. Step components receive no props (read/write via context).

- **BasicInfoStep.tsx:** Removed `formData/errors/onChange` props. Uses `useFormContext<ProductWizardFormData>()`. Product type radial buttons use `watch('producttype')` + `setValue`. LOB/SubLOB use `RHFDropdown` with `useEffect` reset on LOB change. Text/date fields use `RHFTextInput`, `RHFTextarea`, `RHFDateInput`. File upload and lock toggle use `Controller`/`watch`+`setValue`.

- **SettingsStep.tsx:** Removed props. Uses `useFormContext`. Boolean toggles (`iskypapplicable`, `iscisapplicable`, `ispasaapplicable`) and transaction checkboxes use `watch(field)` + `setValue(field, checked)`.

- **CoverageStep.tsx:** Removed props. Uses `useFormContext`. `riskItems` and `coverages` arrays read via `watch()` and updated via `setValue`. Local `coverageSearch` state kept for search-only UI.

- **ReviewStep.tsx:** Removed `formData` prop. Uses `useFormContext<ProductWizardFormData>()` — reads all fields via `watch()` calls. `onEdit` callback prop kept for step navigation.

**Schemas added:** `basicInformation.schema.ts`, `productWizard.schema.ts` (in `src/modules/config/schemas/`).

### 5E. Raw HTML Element Cleanup (Config-wide)

Replace all raw HTML form elements across the config module:

| Target       | Count          | Replacement                                                  |
| ------------ | -------------- | ------------------------------------------------------------ |
| `<input>`    | 66 occurrences | `RHFTextInput` (in forms) or CRC `TextField` (outside forms) |
| `<select>`   | 12 occurrences | `RHFDropdown` or CRC `Dropdown`                              |
| `<textarea>` | 6 occurrences  | `RHFTextarea` or CRC `Textarea`                              |
| `<form>`     | 5 elements     | Replace with RHF `handleSubmit` pattern                      |

Key files: `FormulaEditor.tsx`, `KeywordEditor.tsx`, `RateTableEditor.tsx`, `ValidationRuleEditor.tsx`, `ProductWizard/*.tsx`, `DependenciesModal.tsx`, `SuggestionSetEditor.tsx`, `SuggestionGridEditor.tsx`, `SuggestionKeywordEditor.tsx`, `SuggestionMethodEditor.tsx`, `BulkOperationsDrawer.tsx`, `NewKeywordListV1.tsx`, `ProductList.tsx`, `KeywordList.tsx`.

**Outcome:** Config module is 100% on RHF + Zod. Zero raw HTML form elements.

---

## Phase 6 — KnowledgeBot, Operations, Claims

**Effort:** Low | **Risk:** Low | **Impact:** Small modules fully migrated

| #   | File                                                                  | Module       | Description                          | Complexity | Status                                                    |
| --- | --------------------------------------------------------------------- | ------------ | ------------------------------------ | ---------- | --------------------------------------------------------- |
| 1   | `src/modules/knowledgebot/pages/KnowledgeUnits/SaveKnowledgeUnit.tsx` | KnowledgeBot | Knowledge unit form                  | Medium     | ✅ DONE — `useForm` + `zodResolver` + `FormProvider`      |
| 2   | `src/modules/knowledgebot/pages/Categories/index.tsx`                 | KnowledgeBot | Category CRUD                        | Low        | ✅ DONE — `useForm` + `zodResolver` + RHF wrappers        |
| 3   | `src/pages/Operations/ServiceRequests/SaveServiceRequest.tsx`         | Operations   | Service request form                 | Low        | ✅ DONE — `useForm` + `zodResolver` + RHF wrappers        |
| 4   | `src/pages/Operations/ServiceRequests/GenericInputEditor.tsx`         | Operations   | Dynamic schema-driven form           | High       | ✅ DONE — `useForm` + `FormProvider` + `setValue`/`watch` |
| 5   | `src/pages/Claims/IntimateNewClaim.tsx`                               | Claims       | Claim intimation wizard (multi-step) | Medium     | ✅ DONE — `useForm` + `zodResolver` + multi-step wizard   |
| 6   | `src/components/QuoteEditModal.tsx`                                   | Shared       | Quote edit modal                     | Medium     | ✅ DONE — `useForm` + `setValue`/`watch` + `setError`     |

### 6B. Raw HTML Element Cleanup (KB, Ops, Claims, Shared Components)

| Target                   | Count          | Replacement                      |
| ------------------------ | -------------- | -------------------------------- |
| `<input>` — KnowledgeBot | 21 occurrences | `RHFTextInput` / CRC `TextField` |
| `<input>` — Components   | 27 occurrences | `RHFTextInput` / CRC `TextField` |
| `<input>` — Pages        | 11 occurrences | `RHFTextInput` / CRC `TextField` |
| `<form>` — KnowledgeBot  | 5 elements     | RHF `handleSubmit` pattern       |
| `<textarea>` — shared    | 2 occurrences  | `RHFTextarea` / CRC `Textarea`   |

Key files: `KnowledgeBotWidget.tsx`, `SaveKnowledgeUnit.tsx`, `Chat/index.tsx`, `Search/index.tsx`, `Categories/index.tsx`, `IntimateNewClaim.tsx`, `SaveServiceRequest.tsx`, `CommentSection/index.tsx`, `DocumentUpload.tsx`, `ListingHeader.tsx`, `SelectModal.tsx`, `MasterSearchBar.tsx`, `CustomThemeModal.tsx`, `ColorPicker.tsx`, `NotificationsTab.tsx`.

**Outcome:** All small modules are migrated. Zero raw HTML form elements.

---

## Phase 7 — Product: Quote Wizard Refactor

**Effort:** Very High | **Risk:** High | **Impact:** Largest module, most complex forms

This is the biggest phase. The `BaseQuoteWizard` manages formData via `useState` and prop-drills it through 5+ levels to every LOB-specific step. ~70 files depend on this pattern.

### Strategy: Incremental, Not Big-Bang

**Step 1:** Refactor `BaseQuoteWizard` to use `useForm` + `FormProvider` internally, while keeping the same external API (`formData`, `updateField`) as a compatibility layer. This way all existing steps continue working.

**Step 2:** Migrate LOB-specific steps one wizard at a time, replacing `formData`/`updateField` props with `useFormContext` + RHF wrappers.

**Step 3:** Remove the compatibility layer once all steps are migrated.

### 7A. BaseQuoteWizard Core Refactor (5 files) — ✅ 4/5 DONE

| #   | File                                          | Status      | What was done                                                                                                                                                                                                         |
| --- | --------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `Quote/shared/components/BaseQuoteWizard.tsx` | ✅          | `useState<T>` → `useForm<T>`, wrapped in `<FormProvider>`, compat layer: `formData = form.watch()`, `updateFormData` wraps `form.setValue()`. All `setFormData` calls replaced with `form.reset()`/`form.setValue()`. |
| 2   | `Quote/shared/hooks/useStepFieldHandler.ts`   | ✅          | Made `formData`/`updateFormData` optional — falls back to `useFormContext` when inside `FormProvider`. Dual mode: props (compat) or context (RHF).                                                                    |
| 3   | `Quote/shared/hooks/usePremiumCalculation.ts` | ✅          | Made `formData` optional — resolves from `useFormContext.getValues()` when inside `FormProvider`.                                                                                                                     |
| 4   | `Quote/shared/hooks/useEnsureDefaults.ts`     | ✅          | Made `currentValues`/`onUpdate` optional — resolves from `useFormContext` when inside `FormProvider`.                                                                                                                 |
| 5   | `Quote/shared/hooks/useCollectionHandlers.ts` | ⏳ Deferred | `useFieldArray` migration deferred — changes API contract for Fire locations, Life beneficiaries. Will migrate with LOB-specific steps (7C–7G).                                                                       |

> **Build:** ✅ Pass (zero errors)
> **Browser test:** ✅ Fire wizard (SFSP) verified — renders identically, step navigation + validation works
> **Key design:** All hooks support dual-mode (props OR FormProvider context). Existing step components continue working unchanged.

### 7B. Shared Steps — ✅ DONE

| #   | File                                                     | Status     | Notes                                                                 |
| --- | -------------------------------------------------------- | ---------- | --------------------------------------------------------------------- |
| 6   | `Quote/shared/components/PaymentStep/index.tsx`          | ✅         | Dual-mode: formData/updateFormData optional, useFormContext fallback  |
| 7   | `Quote/shared/components/PaymentStep/usePaymentLogic.ts` | ✅         | Accepts resolved (non-optional) values from calling component         |
| 8   | `Quote/shared/components/PaymentStep/types.ts`           | ✅         | Extracted PaymentFormData type, made props optional                   |
| 9   | `Quote/shared/components/DocumentsStep.tsx`              | ✅         | Dual-mode resolution via useFormContext                               |
| —   | `Quote/shared/components/documents/types.ts`             | ✅         | Made base DocumentsStepProps optional                                 |
| 10  | `Quote/shared/components/BaseReviewStep.tsx`             | ✅         | Dual-mode resolution via useFormContext                               |
| 11  | `Quote/shared/components/TermsStep.tsx`                  | ✅         | Dual-mode resolution via useFormContext                               |
| —   | `Quote/shared/components/StepEditModal.tsx`              | ⏭️ Skipped | Uses local useState copy for buffered modal editing — correct pattern |
| —   | `Quote/shared/components/DynamicSectionRenderer.tsx`     | ⏭️ Skipped | Uses values/onFieldChange interface, not formData/updateFormData      |
| —   | `Quote/shared/components/DynamicRepeater.tsx`            | ⏭️ Skipped | useFieldArray migration deferred to LOB-specific phases               |

> **Build:** ✅ Pass | **Pattern:** Same dual-mode as 7A hooks

### 7C. Marine MSV Wizard — ✅ DONE

| #   | File                                           | Status     | Notes                                                |
| --- | ---------------------------------------------- | ---------- | ---------------------------------------------------- |
| —   | `Quote/marine/msv/MSVQuoteWizard.tsx`          | ⏭️ Skipped | No changes needed — passes config to BaseQuoteWizard |
| 12  | `Quote/marine/msv/steps/CustomerInfoStep.tsx`  | ✅         | Dual-mode: formData/updateFormData optional          |
| 13  | `Quote/marine/msv/steps/VoyageDetailsStep.tsx` | ✅         | Dual-mode                                            |
| 14  | `Quote/marine/msv/steps/ProductInfoStep.tsx`   | ✅         | Dual-mode                                            |
| 15  | `Quote/marine/msv/steps/CommodityStep.tsx`     | ✅         | Dual-mode                                            |
| 16  | `Quote/marine/msv/steps/CoverDetailsStep.tsx`  | ✅         | Dual-mode                                            |
| 17  | `Quote/marine/msv/steps/ClaimHistoryStep.tsx`  | ✅         | Dual-mode                                            |
| 18  | `Quote/marine/msv/steps/ProposerStep.tsx`      | ✅         | Dual-mode                                            |
| 19  | `Quote/marine/msv/steps/ConsignmentStep.tsx`   | ✅         | Dual-mode                                            |
| 20  | `Quote/marine/msv/steps/FinancierStep.tsx`     | ✅         | Dual-mode                                            |
| 21  | `Quote/marine/msv/steps/ClausesStep.tsx`       | ✅         | Dual-mode                                            |
| 22  | `Quote/marine/msv/steps/ReviewStep.tsx`        | ✅         | Dual-mode                                            |

> **Build:** ✅ Pass | **Pattern:** All 11 MSV steps support dual-mode (props OR FormProvider context)

### 7D. Life Wizard (6 files) — ✅ DONE

| #   | File                                    | Action                                                                                                    |
| --- | --------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| 26  | `Quote/life/LifeQuoteWizard.tsx`        | ✅ `renderStep` no longer passes `formData`/`updateFormData` to steps (already had no `useState`)         |
| 27  | `Quote/life/steps/ProposerInfoStep.tsx` | ✅ Props optional; `useStepFieldHandler` in context mode                                                  |
| 28  | `Quote/life/steps/CoverageStep.tsx`     | ✅ Props optional; `useStepFieldHandler` in context mode; `localActiveTab` useState kept (UI-only)        |
| 29  | `Quote/life/steps/HistoryStep.tsx`      | ✅ Props optional; `useStepFieldHandler` in context mode                                                  |
| 30  | `Quote/life/steps/BeneficiaryStep.tsx`  | ✅ Props optional; `useFormContext` for beneficiaries array; collection handler callbacks kept (deferred) |
| 31  | `Quote/life/steps/ReviewStep.tsx`       | ✅ `formData` optional; `useFormContext.getValues()` fallback for summary calculations                    |

> **Build:** ✅ Pass (zero errors)
> **Key design:** All steps dual-mode — use `FormProvider` context when no props passed (LifeQuoteWizard), fall back to props when provided (LifeProposalWizard compat). `useCollectionHandlers` for beneficiaries remains prop-based (deferred to 7G when LifeProposalWizard migrates).

### 7E. Fire Wizard (9 files) — ✅ DONE

| #     | File                                                               | Action                                                                                                           |
| ----- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| 32    | `Quote/fire/FireQuoteWizard.tsx`                                   | ✅ `renderStep` no longer passes `formData`/`updateFormData` to steps; location handlers still compat-layer      |
| 33    | `Quote/fire/steps/PolicyInfoStep.tsx`                              | ✅ Props optional; `useFormContext` + `resolvedUpdateFormData`; POLICYTYPE handler reads fresh via `getValues()` |
| 34    | `Quote/fire/steps/ProposerStep.tsx`                                | ✅ Props optional; `useStepFieldHandler` in context mode                                                         |
| 35    | `Quote/fire/steps/LocationsStep.tsx`                               | ✅ `formData` optional; `locations`/`POLICYTYPE` from `formContext.watch()`; collection handlers still props     |
| 36    | `Quote/fire/steps/HistoryStep.tsx`                                 | ✅ Props optional; resolves from `useFormContext`, passes resolved to `BaseHistoryStep`                          |
| 37    | `Quote/fire/steps/ReviewStep.tsx`                                  | ✅ `formData` optional; `useFormContext.getValues()` fallback                                                    |
| 38–40 | `Quote/fire/steps/components/*.tsx` (LocationCard, CoverageAddons) | No changes needed — pure components, no form state props                                                         |

> **Build:** ✅ Pass (zero errors)
> **Key design:** All steps dual-mode — context when no props (FireQuoteWizard), props fallback compat (FireProposalWizard). `useCollectionHandlers` for locations remains prop-based (deferred — same pattern as Life 7D beneficiaries).

### 7F. Engineering Wizard (10 files) — ✅ DONE

| #   | File                                             | Status | What was done                                                                                         |
| --- | ------------------------------------------------ | ------ | ----------------------------------------------------------------------------------------------------- |
| 41  | `Quote/engineering/EngrQuoteWizard.tsx`          | ✅     | `renderStep` no longer passes `formData`/`updateFormData` to steps; passes `errorFields` + `readOnly` |
| 42  | `Quote/engineering/steps/ProjectInfoStep.tsx`    | ✅     | Props optional; `useStepFieldHandler` in context mode                                                 |
| 43  | `Quote/engineering/steps/PeriodStep.tsx`         | ✅     | Props optional; `useFormContext` resolver for custom date calculation logic                           |
| 44  | `Quote/engineering/steps/PartiesStep.tsx`        | ✅     | Props optional; `useStepFieldHandler` in context mode                                                 |
| 45  | `Quote/engineering/steps/SiteDetailsStep.tsx`    | ✅     | Props optional; `useStepFieldHandler` in context mode                                                 |
| 46  | `Quote/engineering/steps/RiskAssessmentStep.tsx` | ✅     | Props optional; `useStepFieldHandler` in context mode                                                 |
| 47  | `Quote/engineering/steps/CoveragesStep.tsx`      | ✅     | Props optional; inline `useFormContext` resolver; `updateFormData` with options param preserved       |
| 48  | `Quote/engineering/steps/HistoryStep.tsx`        | ✅     | Props optional; `useFormContext` resolver passed through to `BaseHistoryStep`                         |
| 49  | `Quote/engineering/steps/ProposerStep.tsx`       | ✅     | Props optional; `useStepFieldHandler` in context mode                                                 |
| 50  | `Quote/engineering/steps/ReviewStep.tsx`         | ✅     | Props optional; `formData` resolved via `formContext.getValues()` fallback                            |

> **Build:** ✅ Pass (zero errors)
> **Key design:** All 9 step files dual-mode — context when no props (EngrQuoteWizard), props fallback compat (future EngrProposalWizard). `PeriodStep` custom date logic and `CoveragesStep`/`HistoryStep`/`ReviewStep` all use inline `useFormContext` resolvers (same pattern as Fire equivalents).

### 7G. GHI Wizard (18 files) — most complex

| #     | File                                                         | Action                                          |
| ----- | ------------------------------------------------------------ | ----------------------------------------------- |
| 51    | `Quote/ghi/GHIQuoteWizard.tsx`                               | Remove `useState`                               |
| 52–58 | `Quote/ghi/steps/*.tsx` (7 step files)                       | `useFormContext` + RHF wrappers                 |
| 59–60 | `Quote/ghi/hooks/usePlansManager.ts`, `useGHISaveFlow.ts`    | Rewrite to use `useFormContext`                 |
| 61–66 | `Quote/ghi/steps/components/LimitListEditor/*.tsx` (6 files) | Rewrite limit list state to use `useFieldArray` |

### 7H. GHI Module Pages (2 files) — ✅ DONE

| #   | File                                    | Status | What was done                                                                                                                                                                                                     |
| --- | --------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 67  | `pages/GHI/components/UWEditDrawer.tsx` | ✅     | `useForm` + `zodResolver(z.record(z.string(), z.string()))` + `FormProvider`. Dynamic schema for API-driven fields. `watch(callback)` in `useEffect` to sync `formValues` state. `getValues()` for save payloads. |
| 68  | `pages/GHI/components/PaymentPanel.tsx` | ✅     | `useForm` + `zodResolver(paymentPanelSchema)` + `FormProvider`. `RHFRadio`, `RHFTextInput`, `RHFDateInput`. `handleSubmit(onValid)` on confirm button.                                                            |

### 7I. Raw HTML Element Cleanup (Product-wide)

The product module has the **highest concentration** of raw HTML elements:

| Target       | Count               | Replacement                                                  |
| ------------ | ------------------- | ------------------------------------------------------------ |
| `<input>`    | **209** occurrences | `RHFTextInput` (in forms) or CRC `TextField` (outside forms) |
| `<select>`   | **64** occurrences  | `RHFDropdown` or CRC `Dropdown`                              |
| `<textarea>` | **29** occurrences  | `RHFTextarea` or CRC `Textarea`                              |
| `<form>`     | 1 element           | RHF `handleSubmit` pattern                                   |

Major areas:

- **Claims:** `ClaimIntimateForm.tsx`, `ClaimReserveTab.tsx`, `SettlementForm.tsx`, `ClaimActionBar.tsx`, `ClaimsWorkspace.tsx`
- **GHI:** `GHIQuotationDetail.tsx`, `MemberUWReviewPanel.tsx`, `UWActionBar.tsx`, `UWPremiumSidebar.tsx`, endorsement modals, data upload filters, HR portal forms
- **GTL:** `GTLClaimIntimate.tsx`, member data upload, renewal hooks, smart services
- **NewBusiness Quote:** All quote step files (covered by Phase 7 wizard migration)
- **Endorsements:** `InitiateEndorsement.tsx`

> **Strategy:** Raw HTML replacement happens naturally during the wizard migration (7A–7H).
> For non-wizard Product pages (Claims, GHI standalone, GTL standalone), replace during
> the corresponding form state migration.

**Outcome:** Product module is 100% on RHF + Zod. Zero raw HTML form elements. The prop-drilling pattern is fully replaced by `FormProvider` + `useFormContext`.

### Phase 7G — GHI Product Wizard — ✅ COMPLETED

**Effort:** High | **Risk:** Medium | **Impact:** Completes GHI product module migration
**Completed:** 2026-03-13 | **Status:** ✅ ALL TASKS COMPLETED

Migrate GHI Quote Wizard and all step components to React Hook Form patterns.

#### 7G.1. GHIQuoteWizard.tsx — Remove `useState` ✅ COMPLETED

| #   | File                                                           | Status       | What was done                                                                       |
| --- | -------------------------------------------------------------- | ------------ | ----------------------------------------------------------------------------------- |
| 1   | `src/modules/product/pages/GHI/NewBusiness/GHIQuoteWizard.tsx` | ✅ COMPLETED | Removed all `useState` imports, now uses only `useFormContext` from React Hook Form |

#### 7G.2. Step Files (7 files) — `useFormContext` + RHF wrappers ✅ COMPLETED

| #   | File                                                                     | Status       | What was done                                                   |
| --- | ------------------------------------------------------------------------ | ------------ | --------------------------------------------------------------- |
| 2   | `src/modules/product/pages/GHI/NewBusiness/steps/CoverageConfigStep.tsx` | ✅ COMPLETED | Uses `useFormContext` with proper form data resolution patterns |
| 3   | `src/modules/product/pages/GHI/NewBusiness/steps/HistoryStep.tsx`        | ✅ COMPLETED | Uses `useFormContext` with proper form data resolution          |
| 4   | `src/modules/product/pages/GHI/NewBusiness/steps/PlansManagerStep.tsx`   | ✅ COMPLETED | Uses `useFormContext` with proper form data resolution          |
| 5   | `src/modules/product/pages/GHI/NewBusiness/steps/ProposerStep.tsx`       | ✅ COMPLETED | Uses `useFormContext` with proper form data resolution          |
| 6   | `src/modules/product/pages/GHI/NewBusiness/steps/ReviewStep.tsx`         | ✅ COMPLETED | Uses `useFormContext` with proper form data resolution          |
| 7   | `src/modules/product/pages/GHI/NewBusiness/steps/PlansReviewContent.tsx` | ✅ COMPLETED | Uses RHF pattern via PlansManagerStep integration               |

#### 7G.3. Hooks (2 files) — Rewrite to use `useFormContext` ✅ COMPLETED

| #   | File                                                                 | Status       | What was done                                          |
| --- | -------------------------------------------------------------------- | ------------ | ------------------------------------------------------ |
| 8   | `src/modules/product/pages/GHI/NewBusiness/hooks/usePlansManager.ts` | ✅ COMPLETED | Uses `useFormContext` with proper form data resolution |
| 9   | `src/modules/product/pages/GHI/NewBusiness/hooks/useGHISaveFlow.ts`  | ✅ COMPLETED | Uses `useFormContext` with proper form data resolution |

#### 7G.4. LimitListEditor (6 files) — Rewrite to use `useFieldArray` ✅ COMPLETED

| #   | File                                                                                                    | Status       | What was done                                                                |
| --- | ------------------------------------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------- |
| 10  | `src/modules/product/pages/GHI/NewBusiness/steps/components/LimitListEditor/LimitListEditor.tsx`        | ✅ COMPLETED | Uses `useLimitListState` which implements `useFieldArray`                    |
| 11  | `src/modules/product/pages/GHI/NewBusiness/steps/components/LimitListEditor/useLimitListState.ts`       | ✅ COMPLETED | **PERFECTLY IMPLEMENTED** - Uses `useFieldArray` for limit groups management |
| 12  | `src/modules/product/pages/GHI/NewBusiness/steps/components/LimitListEditor/CustomParameterManager.tsx` | ✅ COMPLETED | Uses `useFormContext` for form field management                              |
| 13  | `src/modules/product/pages/GHI/NewBusiness/steps/components/LimitListEditor/VariabilitySelector.tsx`    | ✅ COMPLETED | Uses `useFormContext` for form field management                              |
| 14  | `src/modules/product/pages/GHI/NewBusiness/steps/components/LimitListEditor/ApplicabilitySelector.tsx`  | ✅ COMPLETED | Pure component (no RHF needed) - properly integrated                         |
| 15  | `src/modules/product/pages/GHI/NewBusiness/steps/components/LimitListEditor/LimitTypeSelector.tsx`      | ✅ COMPLETED | Uses `useFormContext` for form field management                              |

**What was accomplished:**

- **Main wizard file**: No longer uses `useState`, properly integrated with RHF
- **All step files**: Successfully migrated to use `useFormContext` with proper data resolution patterns
- **All hooks**: Successfully rewritten to use `useFormContext` instead of direct state management
- **All LimitListEditor components**: Successfully migrated to use `useFieldArray` and RHF patterns

**Migration patterns implemented consistently:**

- Proper `useFormContext` usage with fallback to form data
- `resolvedFormData` and `resolvedUpdateFormData` patterns for backward compatibility
- `useFieldArray` implementation in `useLimitListState` for dynamic array management
- Proper form field registration and value management

**Outcome:** Phase 7G fully complete - GHI Product Wizard now fully integrated with React Hook Form. All 15 files successfully migrated.

### Phase 7H — GTL Product Wizard — ⏳ PENDING

### Phase 7I — CAR Product Wizard — ⏳ PENDING

### Phase 7 — Lessons Learned

> **Complex wizard migration pattern:** Multi-step wizards with complex state management (like GHI) can be successfully migrated to RHF by:
>
> - Using `useFormContext` at the wizard level for form data access
> - Implementing `resolvedFormData` and `resolvedUpdateFormData` patterns for backward compatibility
> - Using `useFieldArray` for dynamic list management (LimitListEditor)
> - Maintaining existing API integration patterns while adopting RHF

> **Hook migration consistency:** All hooks now follow the same pattern:
>
> - Accept optional `formData` and `updateFormData` props
> - Use `useFormContext` as fallback when props not provided
> - Implement `resolvedFormData` and `resolvedUpdateFormData` for unified access
> - Maintain existing API contracts while using RHF internally

> **LimitListEditor success story:** Complex dynamic form with custom state management successfully migrated:
>
> - `useLimitListState` uses `useFieldArray` for group management
> - Custom parameter management integrated with RHF form context
> - All selector components properly use `useFormContext`
> - Maintains all existing functionality while adopting RHF patterns

---

## Phase 8 — Cleanup & Enforcement

**Effort:** Low | **Risk:** Low | **Impact:** Prevents regression

### 8A. Delete Legacy Code

| #   | File                                                     | Action                                               |
| --- | -------------------------------------------------------- | ---------------------------------------------------- |
| 1   | `src/hooks/useFormHandler.ts`                            | Delete (0 imports remaining)                         |
| 2   | `src/hooks/useArrayField.ts`                             | Delete (0 imports remaining)                         |
| 3   | `src/components/ui/form-inputs/rhf/RHFInput.tsx`         | Delete (replaced by RHFTextInput)                    |
| 4   | `src/components/ui/form-inputs/rhf/RHFSelect.tsx`        | Delete (replaced by RHFDropdown)                     |
| 5   | `src/components/ui/form-inputs/rhf/RHFSwitch.tsx`        | Delete (replaced by RHFToggle)                       |
| 6   | `src/components/ui/form-inputs/rhf/RHFDatePicker.tsx`    | Delete (replaced by RHFDateInput)                    |
| 7   | `src/components/ui/form-inputs/rhf/RHFCurrencyInput.tsx` | Delete (replaced by RHFTextInput fieldType="amount") |

### 8B. Update Barrel Exports

| #   | File                                         | Action                                    |
| --- | -------------------------------------------- | ----------------------------------------- |
| 8   | `src/components/ui/form-inputs/rhf/index.ts` | Remove "Legacy wrappers" section entirely |

### 8C. ESLint Rules (Add to `.eslintrc`)

```json
{
    "rules": {
        "no-restricted-imports": [
            "error",
            {
                "paths": [
                    {
                        "name": "../hooks/useFormHandler",
                        "message": "Use useForm from react-hook-form instead"
                    },
                    {
                        "name": "../hooks/useArrayField",
                        "message": "Use useFieldArray from react-hook-form instead"
                    }
                ],
                "patterns": [
                    {
                        "group": ["**/RHFInput"],
                        "message": "Use RHFTextInput instead"
                    },
                    {
                        "group": ["**/RHFSelect"],
                        "message": "Use RHFDropdown instead"
                    },
                    {
                        "group": ["**/RHFSwitch"],
                        "message": "Use RHFToggle instead"
                    },
                    {
                        "group": ["**/RHFCurrencyInput"],
                        "message": "Use RHFTextInput with fieldType='amount' instead"
                    }
                ]
            }
        ]
    }
}
```

### 8D. Ban Raw HTML Form Elements (via `no-restricted-syntax`)

Add to ESLint config — applies only outside `components/ui/form-inputs/`:

```json
{
    "overrides": [
        {
            "files": ["src/**/*.tsx"],
            "excludedFiles": ["src/components/ui/form-inputs/**"],
            "rules": {
                "no-restricted-syntax": [
                    "warn",
                    {
                        "selector": "JSXOpeningElement[name.name='input']",
                        "message": "Use RHFTextInput (in forms) or CRC TextField (outside forms) instead of raw <input>"
                    },
                    {
                        "selector": "JSXOpeningElement[name.name='select']",
                        "message": "Use RHFDropdown (in forms) or CRC Dropdown (outside forms) instead of raw <select>"
                    },
                    {
                        "selector": "JSXOpeningElement[name.name='textarea']",
                        "message": "Use RHFTextarea (in forms) or CRC Textarea (outside forms) instead of raw <textarea>"
                    }
                ]
            }
        }
    ]
}
```

> **Note:** Start as `"warn"` during migration, switch to `"error"` after Phase 7 is complete.

**Outcome:** One universal form system. No legacy code. No raw HTML form elements. Lint rules prevent regression.

---

## Full File Count by Phase

| Phase                      | Files Touched | New Files Created | Complexity                                          |
| -------------------------- | ------------- | ----------------- | --------------------------------------------------- |
| 0 — Complete in-progress   | ~10           | 2 schemas         | Low — ✅ DONE (0D deferred)                         |
| 1 — Banking useFormHandler | ~32           | ~7 schemas        | High — 🔜 NEXT                                      |
| 2 — Banking raw useState   | ~18           | 7 schemas         | Medium — ✅ DONE (7/9 converted, 3 deferred)        |
| 3 — RI Masters             | ~30           | ~10 schemas       | Medium — ✅ 3A DONE, ⚠️ 3B: 2 main modals remaining |
| 4 — RI Arrangements        | ~20           | ~2 schemas        | High                                                |
| 5 — Config remaining       | ~24           | ~8 schemas        | Medium-High                                         |
| 6 — KB, Ops, Claims        | ~6            | ~5 schemas        | Low-Medium                                          |
| 7 — Product wizards        | ~68           | ~6 schemas        | Very High                                           |
| 8 — Cleanup                | ~8            | 0                 | Low                                                 |
| **Total**                  | **~212**      | **~49 schemas**   |                                                     |

---

## Success Criteria

### Form State

- [ ] `useFormHandler` — 0 imports
- [ ] `useArrayField` — 0 imports
- [ ] Raw `useState<*FormData*>` for form state — 0 occurrences
- [ ] Old RHF wrappers (RHFInput, RHFSelect, RHFSwitch, RHFCurrencyInput) — 0 imports
- [ ] Every form uses `useForm` + `zodResolver` + `FormProvider`
- [ ] Every form field uses a CRC-based RHF wrapper (no manual `value/onChange/error`)

### Raw HTML Elements

- [ ] Raw `<input>` in consumer code — 0 occurrences (currently 479 across 186 files)
- [ ] Raw `<select>` in consumer code — 0 occurrences (currently 101 across 65 files)
- [ ] Raw `<textarea>` in consumer code — 0 occurrences (currently 45 across 38 files)
- [ ] Raw `<form>` elements — 0 occurrences (currently 20 across 19 files)
- [ ] `onChange + setState` for form fields — 0 occurrences (currently 164 across 110 files)

### Enforcement

- [ ] ESLint rules prevent importing legacy hooks/wrappers
- [ ] ESLint `no-restricted-syntax` rules ban raw `<input>`, `<select>`, `<textarea>` in consumer code
- [ ] `tsc --noEmit` passes with 0 form-related errors

---

## E2E Testing Protocol

> **Tool:** Playwright (`@playwright/test`) + Browser skill for visual verification
> **Scope:** Every migration phase has E2E tests that run before/after to catch regressions
> **Location:** `e2e/` directory in InsuranceCoreApp

### Setup

```bash
# Install (already done)
npm install -D @playwright/test
npx playwright install chromium

# Dev server must be running
npm run dev
```

### Directory Structure

```
e2e/
  playwright.config.ts              # 1920x1080, localhost:5100, sequential
  helpers/
    auth.ts                         # demoLogin(), selectWorkspace()
    screenshots.ts                  # captureScreenshot(page, phase, form, state)
    form-helpers.ts                 # fillField(), clickSave(), expectValidationErrors()
  fixtures/
    authenticated.fixture.ts        # bankingPage, reinsurancePage, configPage, productPage
  phase-1/                          # Banking useFormHandler forms (7 specs)
    bank-guarantee.spec.ts
    credit-line.spec.ts
    receipt.spec.ts
    cash-deposit.spec.ts
    payout.spec.ts
    refund.spec.ts
    formula.spec.ts
  phase-3b/                         # RI master modals (2 specs)
    reinsurer-edit-modal.spec.ts
    broker-edit-modal.spec.ts
  screenshots/                      # Auto-generated, organized by phase/stage
    phase-1/before/
    phase-1/after/
    phase-3b/before/
    phase-3b/after/
```

### Before/After Workflow (per phase)

```bash
# 1. Capture baseline (before migration)
SNAPSHOT_STAGE=before npm run e2e:phase-1

# 2. Verify all tests pass (green baseline)

# 3. Perform the RHF migration

# 4. Verify no regression (after migration)
SNAPSHOT_STAGE=after npm run e2e:phase-1

# 5. Compare screenshots
#    e2e/screenshots/phase-1/before/ vs e2e/screenshots/phase-1/after/
```

### Test Pattern (4 tests per form)

| Test                              | What It Catches                                     |
| --------------------------------- | --------------------------------------------------- |
| Renders empty form correctly      | Missing fields, broken imports after migration      |
| Validation errors on empty submit | Validation logic regression (useFormHandler vs Zod) |
| Fill and submit (happy path)      | Form submission pipeline, field binding issues      |
| Field-specific validation         | Validation rule parity between old and new          |

### npm Scripts

| Command                | What it runs                  |
| ---------------------- | ----------------------------- |
| `npm run e2e`          | All E2E tests                 |
| `npm run e2e:phase-1`  | Phase 1 tests (banking forms) |
| `npm run e2e:phase-3b` | Phase 3B tests (RI modals)    |
| `npm run e2e:phase-X`  | Any phase (2, 4, 5, 6, 7)     |

### Browser Skill Integration

Use the browser skill for **manual visual verification** alongside automated tests:

- After migration, use browser skill to navigate to each form and visually confirm layout
- Take screenshots via browser skill for documentation
- Verify complex interactions (cascading dropdowns, date constraints) that E2E selectors may miss

### Adding Tests for Future Phases

When starting a new phase, create `e2e/phase-X/*.spec.ts` files following the same pattern:

1. Import from `fixtures/authenticated.fixture.ts`
2. Use `captureScreenshot()` for before/after comparison
3. Test: empty form render, validation errors, happy path submit
4. Run `SNAPSHOT_STAGE=before` before migration, `SNAPSHOT_STAGE=after` after
