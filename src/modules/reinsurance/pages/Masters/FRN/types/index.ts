/**
 * FRN Page Type Definitions
 * Aligned with Reinsurance_MS FRN Master API
 */

/**
 * Reinsurer Item (for main list)
 * Used to display reinsurers that can be expanded to show their FRN records
 */
export interface IReinsurerItem {
    reinsurercode: string
    reinsurername: string
    isactive: boolean
}

/**
 * FRN Master Record (API Response)
 */
export interface IFRNMaster {
    frnmasterid: string
    reinsurercode: string
    frnnumber: string
    validfrom: string
    validto: string | null
    metadata: string | null
    addedby: string
    addeddate: string
    updatedby: string | null
    updateddate: string | null
    isdeleted: boolean
    reinsurercodeNavigation?: {
        reinsurercode: string
        reinsurername: string
    }
}

/**
 * FRN Form Data (for create/edit)
 */
export interface IFRNFormData {
    frnmasterid: string
    frnnumber: string
    validfrom: string
    validto: string
    metadata: string
}

export const initialFRNForm: IFRNFormData = {
    frnmasterid: '00000000-0000-0000-0000-000000000000',
    frnnumber: '',
    validfrom: '',
    validto: '',
    metadata: '',
}

// Legacy types (for backward compatibility during transition)
export type FRNItem = IReinsurerItem
export type FRNFiling = IFRNMaster
export type FRNFilingFormData = IFRNFormData
export const initialFilingForm = initialFRNForm
