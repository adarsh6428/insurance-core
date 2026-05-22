# RHF Usage Guide — How to Use the New CRC-Based Components

> Reference guide for migrating forms from `useFormHandler` to React Hook Form + Zod + CRC-based RHF components.

---

## Quick Reference: Component Mapping

| I need...       | Old pattern                                        | New RHF pattern                                          |
| --------------- | -------------------------------------------------- | -------------------------------------------------------- |
| Text input      | `<Input value={} onChange={} label="" error="" />` | `<RHFTextInput name="" label="" />`                      |
| Number input    | `<Input type="number" ... />`                      | `<RHFTextInput name="" label="" fieldType="number" />`   |
| Currency input  | `<CurrencyInput value={} onChange={} ... />`       | `<RHFTextInput name="" label="" fieldType="amount" />`   |
| Email input     | `<Input type="email" ... />`                       | `<RHFTextInput name="" label="" fieldType="email" />`    |
| Password input  | `<Input type="password" ... />`                    | `<RHFTextInput name="" label="" fieldType="password" />` |
| Textarea        | `<Textarea value={} onChange={} label="" />`       | `<RHFTextarea name="" label="" />`                       |
| Dropdown/Select | `<Select value={} onChange={} options={} />`       | `<RHFDropdown name="" options={} label="" />`            |
| Autocomplete    | `<GenericAutocomplete items={} onChange={} />`     | `<RHFAutocomplete name="" options={} label="" />`        |
| Date picker     | `<DatePicker value={} onChange={} />`              | `<RHFDateInput name="" label="" />`                      |
| Checkbox        | `<Checkbox checked={} onChange={} label="" />`     | `<RHFCheckbox name="" label="" />`                       |
| Radio group     | `<Radio name="" value={} onChange={} label="" />`  | `<RHFRadio name="" options={} />`                        |
| Toggle/Switch   | `<Switch checked={} onChange={} label="" />`       | `<RHFToggle name="" label="" />`                         |

---

## Step-by-Step: Migrating a Form

### Step 1 — Define the Zod Schema

Replace the manual `FormData` interface and `validate()` function with a single Zod schema.

**Before (manual types + validation):**

```ts
// types.ts
interface FormData extends Record<string, unknown> {
    bankguaranteeno: string
    amount: string
    currencycode: string
    effectivedate: string
    isactive: boolean
}

interface FormErrors {
    bankguaranteeno?: string
    amount?: string
    currencycode?: string
    effectivedate?: string
}

// form hook
const validate = useCallback(
    (data: FormData): FormErrors => {
        const errors: FormErrors = {}
        if (!data.bankguaranteeno)
            errors.bankguaranteeno = t('validation.required')
        if (!data.amount || parseFloat(data.amount) <= 0)
            errors.amount = t('validation.positiveAmount')
        if (!data.currencycode) errors.currencycode = t('validation.required')
        if (!data.effectivedate) errors.effectivedate = t('validation.required')
        return errors
    },
    [t]
)
```

**After (Zod schema — types + validation in one place):**

```ts
// schema.ts
import { z } from 'zod'

export const bankGuaranteeSchema = z.object({
    bankguaranteeno: z
        .string()
        .trim()
        .min(1, 'Bank guarantee number is required'),
    amount: z
        .string()
        .min(1, 'Amount is required')
        .refine((v) => parseFloat(v) > 0, 'Amount must be greater than 0'),
    currencycode: z.string().min(1, 'Currency is required'),
    effectivedate: z.string().min(1, 'Effective date is required'),
    isactive: z.boolean(),
})

// Type is automatically inferred — no manual FormData interface needed
export type BankGuaranteeFormData = z.infer<typeof bankGuaranteeSchema>
```

**Benefits:**

- Type and validation defined once (single source of truth)
- No manual `FormErrors` interface needed — Zod + RHF handle error shape
- `.refine()` and `.superRefine()` handle conditional validation
- TypeScript catches field name typos at compile time

---

### Step 2 — Replace `useFormHandler` with `useForm`

**Before:**

```ts
const {
    formData,
    errors,
    isSubmitting,
    isDirty,
    updateField,
    validateForm,
    handleSubmit: formHandleSubmit,
    reset,
    resetWith,
} = useFormHandler<FormData, FormErrors>({
    initialData: getInitialFormData(defaultCurrency),
    validate,
    onSubmit: handleSave,
})
```

**After:**

```ts
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { bankGuaranteeSchema, type BankGuaranteeFormData } from './schema'

const form = useForm<BankGuaranteeFormData>({
    resolver: zodResolver(bankGuaranteeSchema),
    defaultValues: getInitialFormData(defaultCurrency),
    mode: 'onBlur', // validate on blur — gives real-time feedback without onChange noise
})

// Destructure what you need
const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
} = form
```

**Translation table:**

| `useFormHandler`          | `useForm` equivalent                                           |
| ------------------------- | -------------------------------------------------------------- |
| `formData.fieldName`      | `form.watch('fieldName')` or `form.getValues('fieldName')`     |
| `updateField('x', val)`   | `form.setValue('x', val, { shouldValidate: true })`            |
| `updateFields({ x, y })`  | Multiple `setValue` calls or `reset({ ...getValues(), x, y })` |
| `errors.fieldName`        | `errors.fieldName?.message`                                    |
| `isSubmitting`            | `formState.isSubmitting`                                       |
| `isDirty`                 | `formState.isDirty` (per-field tracking, no JSON.stringify)    |
| `validateForm()`          | `trigger()` (validates all) or `trigger('fieldName')`          |
| `handleSubmit()`          | `handleSubmit(onValid, onInvalid)()`                           |
| `reset()`                 | `reset()` (resets to defaultValues)                            |
| `resetWith(data)`         | `reset(data)`                                                  |
| `setFieldError('x', msg)` | `setError('x', { message: msg })`                              |
| `clearFieldError('x')`    | `clearErrors('x')`                                             |

---

### Step 3 — No State Storage, No `formData` Object

**Key principle:** React Hook Form manages form state internally. You do NOT need `useState` for form data.

**Before (state everywhere):**

```ts
// Form hook stores state
const [formData, setFormData] = useState<FormData>(initialData)

// Every field read triggers re-render
const amount = formData.amount

// Every field write creates new state object
updateField('amount', '1000') // spreads entire formData
```

**After (no external state):**

```ts
// RHF manages state internally — no useState needed
// Read values only when you need them:
const amount = form.getValues('amount') // no re-render
const amount = form.watch('amount') // subscribes to re-render on change (use sparingly)

// Write values:
form.setValue('amount', '1000') // only that field's component re-renders
```

**When to use `watch` vs `getValues`:**

| Method                        | Re-renders?         | Use when...                                                   |
| ----------------------------- | ------------------- | ------------------------------------------------------------- |
| `getValues('field')`          | No                  | Inside event handlers, submit functions, effects              |
| `watch('field')`              | Yes, that component | You need the UI to react to the value (conditional rendering) |
| `useWatch({ name: 'field' })` | Yes, that component | Same as watch but as a hook (better for extracted components) |

---

### Step 4 — Wrap the Form in `FormProvider`

**Before:**

```tsx
return (
    <form
        onSubmit={(e) => {
            e.preventDefault()
            handleSubmit()
        }}
    >
        <Input
            name="bankguaranteeno"
            label="Guarantee Number"
            value={formData.bankguaranteeno}
            onChange={(e) => updateField('bankguaranteeno', e.target.value)}
            error={errors.bankguaranteeno}
            required
        />
        {/* ... 20+ fields, each with manual value/onChange/error */}
    </form>
)
```

**After:**

```tsx
import { FormProvider } from 'react-hook-form'
import {
    RHFTextInput,
    RHFDropdown,
    RHFDateInput,
} from '@/components/ui/form-inputs/rhf'

return (
    <FormProvider {...form}>
        <form onSubmit={handleSubmit(onValid)}>
            <RHFTextInput
                name="bankguaranteeno"
                label="Guarantee Number"
                required
            />
            {/* ... 20+ fields, ZERO manual wiring */}
        </form>
    </FormProvider>
)
```

**What disappears:**

- No `value={formData.x}` — RHF wrapper reads from form context
- No `onChange={(e) => updateField('x', e.target.value)}` — RHF wrapper handles onChange
- No `error={errors.x}` — RHF wrapper reads error from controller state
- No re-rendering all fields on every keystroke — only the changed field re-renders

---

### Step 5 — Submit Properly

**Before:**

```ts
const handleSubmit = async () => {
    if (!validateForm()) {
        toast.error('Please fix the errors')
        return
    }
    setSubmitting(true)
    try {
        const request = transformFormDataToPayload(formData)
        await saveBankGuarantee(request)
        feedbackModal.success('Saved successfully')
    } catch (error) {
        feedbackModal.apiError(error)
    } finally {
        setSubmitting(false)
    }
}
```

**After:**

```ts
const onValid = async (data: BankGuaranteeFormData) => {
    // `data` is already validated by Zod — guaranteed to match the schema type
    // No need for validateForm(), setSubmitting, try/finally — RHF handles all of it
    try {
        const request = transformFormDataToPayload(data)
        await saveBankGuarantee(request)
        feedbackModal.success('Saved successfully')
    } catch (error) {
        feedbackModal.apiError(error)
    }
}

const onInvalid = (fieldErrors: FieldErrors<BankGuaranteeFormData>) => {
    // Optional: show a toast summarizing errors
    toast.error('Please fix the highlighted errors')
    // RHF auto-focuses the first invalid field
}

// In JSX:
<form onSubmit={form.handleSubmit(onValid, onInvalid)}>
```

**What RHF handles for you:**

- Validation runs automatically via Zod resolver before calling `onValid`
- `isSubmitting` is set/unset automatically (if `onValid` returns a Promise)
- First invalid field is auto-focused
- Errors are set on all invalid fields simultaneously

---

### Step 6 — Conditional Validation with Zod `.superRefine()`

**Before (imperative conditional validation):**

```ts
const validate = (data: FormData): FormErrors => {
    const errors: FormErrors = {}
    if (data.payoutsource === 'SUSP') {
        if (!data.suspenseaccounttype)
            errors.suspenseaccounttype = t('required')
        if (!data.suspenseaccountcode)
            errors.suspenseaccountcode = t('required')
    }
    if (data.paymentmethod === 'CHEQUE') {
        if (!data.chequenumber) errors.chequenumber = t('required')
    }
    return errors
}
```

**After (Zod `.superRefine()`):**

```ts
export const payoutSchema = z
    .object({
        payoutsource: z.string().min(1, 'Required'),
        suspenseaccounttype: z.string().optional(),
        suspenseaccountcode: z.string().optional(),
        paymentmethod: z.string().min(1, 'Required'),
        chequenumber: z.string().optional(),
    })
    .superRefine((data, ctx) => {
        if (data.payoutsource === 'SUSP') {
            if (!data.suspenseaccounttype) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['suspenseaccounttype'],
                    message: 'Suspense account type is required',
                })
            }
            if (!data.suspenseaccountcode) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['suspenseaccountcode'],
                    message: 'Suspense account code is required',
                })
            }
        }
        if (data.paymentmethod === 'CHEQUE') {
            if (!data.chequenumber) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['chequenumber'],
                    message: 'Cheque number is required',
                })
            }
        }
    })
```

---

### Step 7 — Array Fields with `useFieldArray`

**Before (`useArrayField` — separate state, manual sync):**

```ts
const bankDetails = useArrayField<BankDetailFormItem>({
    initialItems: formData.bankdetails,
    createEmpty: () => createEmptyBankDetail(false),
    onItemsChange: (items) => updateField('bankdetails', items), // manual sync
})

// In JSX:
bankDetails.items.map((item, i) => (
    <Input
        value={item.accountnumber}
        onChange={(e) => bankDetails.update(item.id, 'accountnumber', e.target.value)}
    />
))
```

**After (`useFieldArray` — single source of truth):**

```ts
import { useFieldArray } from 'react-hook-form'

const { fields, append, remove, update } = useFieldArray({
    control: form.control,
    name: 'bankdetails',  // directly references the form schema
})

// In JSX — fields have auto-generated `id` for keys:
fields.map((field, index) => (
    <RHFTextInput
        key={field.id}
        name={`bankdetails.${index}.accountnumber`}
        label="Account Number"
    />
))

// Add new item:
append(createEmptyBankDetail(false))

// Remove:
remove(index)
```

**Benefits:**

- Single source of truth — array is part of the form state, no sync needed
- Nested field paths (`bankdetails.0.accountnumber`) work with validation
- Zod schema validates each array item:

```ts
const schema = z.object({
    bankdetails: z
        .array(
            z.object({
                accountnumber: z.string().min(1, 'Required'),
                bankname: z.string().min(1, 'Required'),
                isprimary: z.boolean(),
            })
        )
        .min(1, 'At least one bank detail is required'),
})
```

---

### Step 8 — Review/Edit Mode

**Before (manual field-by-field population):**

```ts
useEffect(() => {
    if (reviewData) {
        updateField('bankguaranteeno', reviewData.bankguaranteeno)
        updateField('amount', String(reviewData.amount))
        updateField('currencycode', reviewData.currencycode)
        updateField('effectivedate', reviewData.effectivedate)
        // ... 20+ more updateField calls
    }
}, [reviewData])
```

**After (single `reset` call):**

```ts
useEffect(() => {
    if (reviewData) {
        form.reset(deserializeReviewData(reviewData))
        // One call. All fields updated. Dirty state cleared. Validation reset.
    }
}, [reviewData, form])
```

---

### Step 9 — i18n for Validation Messages

Two approaches for translating Zod error messages:

**Option A — Schema factory (simpler):**

```ts
export const createBankGuaranteeSchema = (t: TFunction) =>
    z.object({
        bankguaranteeno: z.string().min(1, t('validation.guaranteeRequired')),
        amount: z.string().min(1, t('validation.amountRequired')),
    })

// In hook:
const schema = useMemo(() => createBankGuaranteeSchema(t), [t])
const form = useForm({ resolver: zodResolver(schema) })
```

**Option B — Custom error map (keeps schemas pure):**

```ts
// schema.ts — no i18n dependency
export const bankGuaranteeSchema = z.object({
    bankguaranteeno: z.string().min(1),
    amount: z.string().min(1),
})

// hook — translate at resolver level
const form = useForm({
    resolver: zodResolver(bankGuaranteeSchema, {
        errorMap: (issue) => ({
            message: t(`validation.${issue.path.join('.')}`),
        }),
    }),
})
```

**Recommendation:** Option A for simplicity. It's more explicit and easier to debug.

---

## Complete Example: Full Form Migration

```tsx
// ──────────────────────────────────────
// schema.ts
// ──────────────────────────────────────
import { z } from 'zod'

export const bankGuaranteeSchema = z.object({
    bankguaranteeno: z.string().trim().min(1, 'Guarantee number is required'),
    amount: z
        .string()
        .min(1, 'Amount is required')
        .refine((v) => parseFloat(v) > 0, 'Must be greater than 0'),
    currencycode: z.string().min(1, 'Currency is required'),
    effectivedate: z.string().min(1, 'Date is required'),
    expirydate: z.string().optional(),
    remarks: z.string().optional(),
    isactive: z.boolean(),
    bankdetails: z
        .array(
            z.object({
                accountnumber: z.string().min(1, 'Required'),
                bankname: z.string().min(1, 'Required'),
                isprimary: z.boolean(),
            })
        )
        .min(1, 'At least one bank detail is required'),
})

export type BankGuaranteeFormData = z.infer<typeof bankGuaranteeSchema>

// ──────────────────────────────────────
// useSaveBankGuaranteeForm.ts
// ──────────────────────────────────────
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { bankGuaranteeSchema, type BankGuaranteeFormData } from './schema'

export function useSaveBankGuaranteeForm({ reviewData, onSuccess }) {
    const form = useForm<BankGuaranteeFormData>({
        resolver: zodResolver(bankGuaranteeSchema),
        defaultValues: {
            bankguaranteeno: '',
            amount: '',
            currencycode: 'USD',
            effectivedate: '',
            remarks: '',
            isactive: true,
            bankdetails: [],
        },
        mode: 'onBlur',
    })

    const bankDetails = useFieldArray({
        control: form.control,
        name: 'bankdetails',
    })

    // Review mode: populate form from API data
    useEffect(() => {
        if (reviewData) {
            form.reset(deserializeReviewData(reviewData))
        }
    }, [reviewData, form])

    const onValid = async (data: BankGuaranteeFormData) => {
        try {
            const request = transformToPayload(data)
            await saveBankGuarantee(request)
            queryClient.invalidateQueries({ queryKey: ['bankGuarantees'] })
            onSuccess()
        } catch (error) {
            feedbackModal.apiError(error)
        }
    }

    const onInvalid = () => {
        toast.error('Please fix the highlighted errors')
    }

    return { form, bankDetails, onValid, onInvalid }
}

// ──────────────────────────────────────
// SaveBankGuarantee/index.tsx
// ──────────────────────────────────────
import { FormProvider } from 'react-hook-form'
import {
    RHFTextInput,
    RHFDropdown,
    RHFDateInput,
    RHFTextarea,
    RHFCheckbox,
} from '@/components/ui/form-inputs/rhf'

export function SaveBankGuarantee() {
    const { form, bankDetails, onValid, onInvalid } = useSaveBankGuaranteeForm({
        reviewData,
        onSuccess: () => navigate('/banking/bank-guarantees'),
    })

    return (
        <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(onValid, onInvalid)}>
                <FormSection step={1} title="Basic Details" theme="blue">
                    <FormLayout columns={2} gap="md">
                        <FormLayout.Item>
                            <RHFTextInput
                                name="bankguaranteeno"
                                label="Guarantee Number"
                                required
                            />
                        </FormLayout.Item>
                        <FormLayout.Item>
                            <RHFTextInput
                                name="amount"
                                label="Amount"
                                fieldType="amount"
                                required
                            />
                        </FormLayout.Item>
                        <FormLayout.Item>
                            <RHFDropdown
                                name="currencycode"
                                label="Currency"
                                options={currencyOptions}
                                required
                            />
                        </FormLayout.Item>
                        <FormLayout.Item>
                            <RHFDateInput
                                name="effectivedate"
                                label="Effective Date"
                                storeAsString
                                required
                            />
                        </FormLayout.Item>
                        <FormLayout.Item span="full">
                            <RHFTextarea
                                name="remarks"
                                label="Remarks"
                                rows={3}
                            />
                        </FormLayout.Item>
                    </FormLayout>
                </FormSection>

                <FormSection step={2} title="Bank Details" theme="emerald">
                    {bankDetails.fields.map((field, index) => (
                        <div key={field.id}>
                            <RHFTextInput
                                name={`bankdetails.${index}.accountnumber`}
                                label="Account Number"
                                required
                            />
                            <RHFTextInput
                                name={`bankdetails.${index}.bankname`}
                                label="Bank Name"
                                required
                            />
                            <RHFCheckbox
                                name={`bankdetails.${index}.isprimary`}
                                label="Primary Account"
                            />
                            <Button onClick={() => bankDetails.remove(index)}>
                                Remove
                            </Button>
                        </div>
                    ))}
                    <Button onClick={() => bankDetails.append(emptyBankDetail)}>
                        Add Bank Detail
                    </Button>
                </FormSection>

                <RHFCheckbox name="isactive" label="Active" />

                <Button
                    type="submit"
                    loading={form.formState.isSubmitting}
                    disabled={!form.formState.isDirty}
                >
                    Save
                </Button>
            </form>
        </FormProvider>
    )
}
```

---

## Rules & Best Practices

### Do NOT store form data in external state

```ts
// BAD — defeats the purpose of RHF
const [amount, setAmount] = useState('')
<RHFTextInput name="amount" /> // RHF manages this, don't duplicate

// GOOD — let RHF own the state
const amount = form.watch('amount')  // subscribe when needed for conditional rendering
const amount = form.getValues('amount')  // read without subscribing
```

### Use `mode: 'onBlur'` for validation timing

```ts
const form = useForm({
    resolver: zodResolver(schema),
    mode: 'onBlur', // validates each field when user leaves it
    // Other options:
    // mode: 'onChange'  — too aggressive, validates every keystroke
    // mode: 'onSubmit'  — too late, user sees errors only on submit
    // mode: 'onTouched' — validates on blur, but only after first touch
    // mode: 'all'       — validates on both change and blur
})
```

### For conditional field visibility, use `watch`

```ts
const payoutsource = form.watch('payoutsource')

return (
    <>
        <RHFDropdown name="payoutsource" label="Source" options={sourceOptions} />
        {payoutsource === 'SUSP' && (
            <RHFDropdown name="suspenseaccounttype" label="Suspense Type" options={...} />
        )}
    </>
)
```

### Submit buttons: use `type="submit"` on `<form>`

```tsx
// GOOD — native form submission, handles Enter key
<form onSubmit={form.handleSubmit(onValid, onInvalid)}>
    <Button type="submit" loading={form.formState.isSubmitting}>
        Save
    </Button>
</form>

// BAD — onClick bypasses native form behavior
<Button onClick={() => form.handleSubmit(onValid)()}>Save</Button>
```

### Review mode: use `reset()` not `setValue` loops

```ts
// GOOD
form.reset(apiData)

// BAD
Object.entries(apiData).forEach(([key, value]) => form.setValue(key, value))
```

---

## Migration Priority

| Priority | Form              | Complexity | Why first?                              |
| -------- | ----------------- | ---------- | --------------------------------------- |
| 1        | SaveStampDuty     | Low        | Already partially migrated, finish it   |
| 2        | SaveBankGuarantee | Medium     | Validates pattern for all banking forms |
| 3        | SaveCreditLine    | Medium     | Similar structure to BankGuarantee      |
| 4        | SaveRefund        | Medium     | Similar structure                       |
| 5        | SaveCashDeposit   | High       | More complex validation                 |
| 6        | SavePayout        | Very High  | 310-line validation, complex conditions |
| 7        | SaveReceipt       | Very High  | 1,238 lines, most complex form          |

**After one banking form is fully migrated:** validate the pattern works end-to-end before continuing with the rest. They all follow the same structure.
