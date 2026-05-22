# RHF Wrapper Adoption Plan

## Overview

7 React Hook Form wrappers exist in `src/components/ui/form-inputs/rhf/` but only `RHFInput` is used (1 file). This plan phases adoption across all modules.

## Available RHF Wrappers

| Wrapper            | Replaces                      | Status       |
| ------------------ | ----------------------------- | ------------ |
| `RHFInput`         | Raw `<Input>` / `<TextField>` | 1 file usage |
| `RHFSelect`        | Raw `<Select>`                | 0 usage      |
| `RHFCheckbox`      | Raw `<Checkbox>`              | 0 usage      |
| `RHFDatePicker`    | Raw `<DatePicker>`            | 0 usage      |
| `RHFTextarea`      | Raw `<Textarea>`              | 0 usage      |
| `RHFSwitch`        | Raw `<Switch>`                | 0 usage      |
| `RHFCurrencyInput` | Raw `<CurrencyInput>`         | 0 usage      |

---

## Tier 1 — Quick Wins (Direct Swap)

**Effort:** Low | **Risk:** Low | **Impact:** Validates pattern in config module

Already use `useFormContext()` with raw `<Input>`. Swap to `RHFInput` directly.

| File                                                                                 | Module |
| ------------------------------------------------------------------------------------ | ------ |
| `src/modules/config/components/AddNewInputDrawer/components/BasicInfoTab.tsx`        | config |
| `src/modules/config/components/AddNewInputDrawer/components/CustomPropertiesTab.tsx` | config |

**Steps:**

1. Replace `<Input>` with `<RHFInput>` (remove manual `register`/`Controller` wiring)
2. Remove raw `Input` import, add `RHFInput` import
3. Test form validation and submit behavior

---

## Tier 2 — Banking Module (useFormHandler → RHF Migration)

**Effort:** Medium | **Risk:** Medium | **Impact:** High — validates ALL wrappers in real CRUD forms

All 7 banking forms use the legacy `useFormHandler` hook (useState-based). Each must be rewritten to `useForm` + `FormProvider` + RHF wrappers.

| Sub-module     | Hook File                                                                    | Form Page         |
| -------------- | ---------------------------------------------------------------------------- | ----------------- |
| BankGuarantees | `banking/pages/BankGuarantees/SaveBankGuarantee/useSaveBankGuaranteeForm.ts` | SaveBankGuarantee |
| CashDeposits   | `banking/pages/CashDeposits/SaveCashDeposit/useSaveCashDepositForm.ts`       | SaveCashDeposit   |
| CreditLines    | `banking/pages/CreditLines/SaveCreditLine/useSaveCreditLineForm.ts`          | SaveCreditLine    |
| Payouts        | `banking/pages/Payouts/SavePayout/useSavePayoutForm.ts`                      | SavePayout        |
| Receipts       | `banking/pages/Receipts/SaveReceipt/useSaveReceiptForm.ts`                   | SaveReceipt       |
| Refunds        | `banking/pages/Refunds/SaveRefund/useSaveRefundForm.ts`                      | SaveRefund        |
| StampDuty      | `banking/pages/StampDuty/SaveStampDuty/useSaveStampDutyForm.ts`              | SaveStampDuty     |

**Migration pattern per form:**

1. Replace `useFormHandler` with `useForm<Schema>()` + Zod resolver
2. Wrap form JSX in `<FormProvider {...form}>`
3. Replace raw `<Input>`, `<Select>`, `<DatePicker>`, etc. with RHF equivalents
4. Replace manual `updateField()` calls — RHF handles state automatically
5. Replace manual `validateForm()` with `form.handleSubmit()`
6. Test: validation, submit, reset, dirty tracking, error messages

**After completing one banking form**, assess if wrappers need enhancements before continuing with the other 6 (they all follow the same pattern).

---

## Tier 3 — Config Module (Broader Adoption)

**Effort:** Medium-High | **Risk:** Medium | **Impact:** Medium

~24 files in config using raw form components. Many are complex configuration UIs.

**Key files:**

- Formula components (AddFormulaForm, etc.)
- Source components (NewSourceConfig, SubSource)
- ProductGenericSetup
- RateTable components
- LimitModal
- BulkUpload components

**Note:** `useAddFormulaForm.ts` also uses legacy `useFormHandler` — same migration pattern as Tier 2.

**Approach:** Migrate one complex config form first (e.g., AddFormulaForm) to validate RHF wrappers work with the dynamic field patterns common in config.

---

## Tier 4 — Feature Modules (Largest Surface Area)

**Effort:** High | **Risk:** Medium-High | **Impact:** Codebase-wide consistency

~35+ files across multiple modules using raw form components.

### Reinsurance Module

- Treaties, Brokers, Reinsurers, Programs pages
- Multiple detail/edit forms

### Knowledgebot Module

- Analytics, Categories, ContentStudio pages
- Content creation forms

### Product / NewBusiness

- Endorsements, Quote wizard components
- Complex multi-step forms with dynamic sections

### Operations

- GenericInputEditor (dynamic schema-driven forms)
- ServiceRequest forms

**Approach:** Only start after Tier 2 proves wrappers work well. Some forms here (especially GenericInputEditor, Quote wizard) may need wrapper enhancements or new wrappers (e.g., RHFRadioGroup, RHFFileUpload).

---

## Success Criteria

- [ ] Tier 1: 2 config files swapped, form works identically
- [ ] Tier 2: 1 banking form fully migrated, all wrappers validated
- [ ] Tier 2: Remaining 6 banking forms migrated
- [ ] Tier 3: Config module forms migrated
- [ ] Tier 4: Feature modules migrated
- [ ] Legacy `useFormHandler` hook deleted (0 imports)
- [ ] ESLint rule: prevent raw `<Input>` inside `<FormProvider>` contexts

## Dependencies / Blockers

- RHF wrappers may need feature additions (e.g., `disabled` conditional logic, `watch` integration) discovered during Tier 2
- Dynamic/repeater forms (config module) may need `useFieldArray` patterns documented
- Quote wizard forms are tightly coupled to calculation engine — migrate last
