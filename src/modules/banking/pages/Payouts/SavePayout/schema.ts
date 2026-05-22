import { z } from 'zod'

/**
 * Payout form schema — defines field shapes only.
 *
 * Validation logic is NOT in the Zod schema because validation messages
 * must use the t() translation function for i18n support.
 * Validation is done manually via createValidate() in the hook,
 * with errors set via form.setError().
 */

// ============ BANK DETAIL SCHEMA ============

export const bankDetailSchema = z.object({
    id: z.string(),
    accountnumber: z.string(),
    ifsccode: z.string(),
    micrno: z.string(),
    branchname: z.string(),
    bankname: z.string(),
    isprimary: z.boolean(),
    pennydropstatus: z.union([
        z.literal('VRFD'),
        z.literal('PEND'),
        z.literal('FAIL'),
        z.literal(''),
    ]),
    pennydropdate: z.string(),
    pennydropverified: z.boolean().optional(),
})

// ============ MAIN FORM SCHEMA ============

export const payoutSchema = z.object({
    // Payout details
    payoutsource: z.string(),
    effectivedate: z.string(),
    currencycode: z.string(),
    payoutamount: z.string(),

    // Conditional reference fields
    suspenseaccounttype: z.string(),
    refundsourcetype: z.string(),
    receiptid: z.string(),
    policyid: z.string(),
    proposalid: z.string(),
    endorsementid: z.string(),
    claimid: z.string(),
    intermediaryid: z.string(),
    reinsurercode: z.string(),
    treatyid: z.string(),
    accounttype: z.string(),
    cashdepositaccountno: z.string(),
    bankguaranteeaccountno: z.string(),
    creditlineaccountno: z.string(),
    claimpaymenttype: z.string(),
    ispartialclaim: z.boolean(),
    isreopenedclaim: z.boolean(),
    commissionpaymenttype: z.string(),

    // Source details
    source: z.string(),
    branchcode: z.string(),

    // Payee details
    payeetype: z.string(),
    payeeid: z.string(),
    payeename: z.string(),

    // Payment details
    paymentmethod: z.string(),
    eftsubmethod: z.string(),
    paymentcashdepositaccountno: z.string(),
    bankdetails: z.array(bankDetailSchema),

    // Amount split
    amountsplit: z.record(z.string(), z.string()),
})

export type PayoutFormData = z.infer<typeof payoutSchema>
export type BankDetailFormData = z.infer<typeof bankDetailSchema>
