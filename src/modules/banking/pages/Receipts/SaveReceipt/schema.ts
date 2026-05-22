import { z } from 'zod'

/**
 * Receipt form schema — defines field shapes only.
 *
 * Validation logic is NOT in the Zod schema because:
 * 1. Receipt validation depends on runtime config values (date ranges, decimal places)
 * 2. Validation uses a registry pattern that client apps can override
 *    (see validation.ts: setSourceValidation, setBankDetailsValidation, etc.)
 * 3. Many validation rules are conditional on instrument type + mapping state
 *
 * The existing createValidate() + validation registry is preserved.
 * Errors are set via form.setError() after manual validation.
 */
export const receiptSchema = z.object({
    // Currency
    currencycode: z.string(),
    // Payer details
    payertype: z.string(),
    payerid: z.string(),
    payername: z.string(),
    // Customer details (shown when payer type is Agent)
    customerid: z.string(),
    customername: z.string(),
    // Receipt details
    effectivedate: z.string(),
    receivedamount: z.string(),
    // Source details
    source: z.string(),
    branchcode: z.string(),
    intermediaryid: z.string(),
    // Instrument details
    instrument: z.string(),
    instrumentno: z.string(),
    instrumentdate: z.string(),
    // Bank details (for CHEQ/DD/EFTP)
    accountnumber: z.string(),
    bankname: z.string(),
    branchname: z.string(),
    ifsccode: z.string(),
    micrno: z.string(),
    // Payment Gateway fields
    pgmethod: z.string(),
    pgmid: z.string(),
    pgtid: z.string(),
    // EFT fields
    eftmethod: z.string(),
    // CD/BG/CL reference
    cashdepositaccountno: z.string(),
    bankguaranteeno: z.string(),
    creditlineaccountno: z.string(),
    // Cash denomination (key: denomination value, value: count)
    denomination: z.record(z.string(), z.number()),
})

export type ReceiptFormData = z.infer<typeof receiptSchema>
