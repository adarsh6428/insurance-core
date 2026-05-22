/**
 * Period Master Types
 */

export type PeriodTypeCode = 'accountingyear' | 'uwyear' | 'accountingperiod'

export interface PeriodFormData {
    periodTypeCode: PeriodTypeCode
    periodCode: string
    periodName: string
    startDate: string
    endDate: string
    parentPeriodId: string | null
    countryCode: string
    isActive: boolean
}

export const EMPTY_PERIOD_FORM: PeriodFormData = {
    periodTypeCode: 'accountingyear',
    periodCode: '',
    periodName: '',
    startDate: '',
    endDate: '',
    parentPeriodId: null,
    countryCode: '',
    isActive: true,
}

export const PERIOD_TYPE_OPTIONS = [
    { value: 'accountingyear', label: 'Accounting Year' },
    { value: 'uwyear', label: 'Underwriting Year' },
    { value: 'accountingperiod', label: 'Accounting Period' },
]
