import { z } from 'zod'

/**
 * CashDeposit form schema — defines field shapes only.
 *
 * Validation logic is NOT in the Zod schema because validation messages
 * must use the t() translation function for i18n support.
 * Validation is done manually in the hook via form.setError().
 */

export const rmDetailSchema = z.object({
    id: z.string(),
    rmid: z.string(),
    rmname: z.string(),
})

export const cashDepositSchema = z.object({
    accounttype: z.string(),
    // Account holder details based on type
    agentid: z.string(),
    agentname: z.string(),
    customerid: z.string(),
    customername: z.string(),
    customertype: z.string(),
    financierid: z.string(),
    financiername: z.string(),
    pan: z.string(),
    // Account settings
    effectivedate: z.string(),
    enddate: z.string(),
    currencycode: z.string(),
    limitamount: z.string(),
    thresholdamount: z.string(),
    // Intermediary details (required for CCD/FCD)
    intermediaryid: z.string(),
    intermediaryname: z.string(),
    // RM details (repeater)
    rmdetails: z.array(rmDetailSchema),
})

export type CashDepositFormData = z.infer<typeof cashDepositSchema>
