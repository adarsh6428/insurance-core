import { z } from 'zod'

const bankDetailSchema = z.object({
    id: z.string(),
    accountnumber: z.string(),
    ifsccode: z.string(),
    micrno: z.string(),
    branchname: z.string(),
    bankname: z.string(),
    isprimary: z.boolean(),
    pennydropstatus: z.string(),
    pennydropdate: z.string(),
})

export const refundSchema = z
    .object({
        refundsource: z.string().min(1, 'Refund source is required'),
        effectivedate: z.string().min(1, 'Effective date is required'),
        currencycode: z.string().min(1, 'Currency is required'),
        refundamount: z.string().min(1, 'Refund amount is required'),
        receiptid: z.string(),
        cashdepositaccountno: z.string(),
        creditlineaccountno: z.string(),
        bankguaranteeaccountno: z.string(),
        cdreceiptid: z.string(),
        payeetype: z.string().min(1, 'Payee type is required'),
        payeeid: z.string().min(1, 'Payee ID is required'),
        payeename: z.string().min(1, 'Payee name is required'),
        paymentmethod: z.string().min(1, 'Payment method is required'),
        bankdetails: z.array(bankDetailSchema),
    })
    .superRefine((data, ctx) => {
        // Amount must be > 0
        const amount = parseFloat(data.refundamount)
        if (isNaN(amount) || amount <= 0) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['refundamount'],
                message: 'Valid refund amount is required',
            })
        }

        // Conditional reference field required based on source
        if (data.refundsource === 'RCPT' && !data.receiptid) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['receiptid'],
                message: 'Receipt ID is required',
            })
        }
        if (data.refundsource === 'CD' && !data.cashdepositaccountno) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['cashdepositaccountno'],
                message: 'CD Account No is required',
            })
        }
        if (data.refundsource === 'BG' && !data.bankguaranteeaccountno) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['bankguaranteeaccountno'],
                message: 'BG Account No is required',
            })
        }
        if (data.refundsource === 'CL' && !data.creditlineaccountno) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['creditlineaccountno'],
                message: 'CL Account No is required',
            })
        }

        // Bank details required for NEFT/RTGS
        if (data.paymentmethod === 'NEFT' || data.paymentmethod === 'RTGS') {
            const primaryBank = data.bankdetails.find((b) => b.isprimary)
            if (!primaryBank?.accountnumber) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['bankdetails'],
                    message: 'At least one bank account is required',
                })
            } else if (!primaryBank.ifsccode) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['bankdetails'],
                    message: 'IFSC code is required for primary bank',
                })
            }
        }
    })

export type RefundFormData = z.infer<typeof refundSchema>

export const REFUND_DEFAULT_VALUES: RefundFormData = {
    refundsource: '',
    effectivedate: '',
    currencycode: '',
    refundamount: '',
    receiptid: '',
    cashdepositaccountno: '',
    creditlineaccountno: '',
    bankguaranteeaccountno: '',
    cdreceiptid: '',
    payeetype: '',
    payeeid: '',
    payeename: '',
    paymentmethod: '',
    bankdetails: [],
}
