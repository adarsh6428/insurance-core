/**
 * Formula Form Types
 * Types for the Add/Edit formula form.
 * Form data types are derived from the Zod schema (single source of truth).
 */

import type {
    IGetAllFormulaParams,
    ICalculationFormula,
    FormulaTabKey,
} from '@/modules/config/types'

// Re-export schema-derived types for consumers
export type {
    FormulaEditorFormData as IFormulaFormData,
    IVariesOnItem,
    IMetadataItem,
} from '@/modules/config/schemas/formulaEditor.schema'

// ============================================================================
// Hook Options
// ============================================================================

export interface IUseAddFormulaFormOptions {
    editFormulaId: string | null
    isEditMode: boolean
    productId: number
    apiParams: IGetAllFormulaParams
    activeTab: FormulaTabKey
    existingFormula?: ICalculationFormula | null
    formulasgroupid?: string | null
    onClose: () => void
}

// ============================================================================
// AddGroupPanel Types
// ============================================================================

export interface IFormulaRow {
    id: string
    keyword: string
    formula: string
}

export type AddGroupStepId = 'varies-on' | 'select-formulas'

// ============================================================================
// Rate Table Types
// ============================================================================

export interface IRateTableDataResponse {
    ratedata: Record<string, unknown>[]
    totalcount: number
    filename: string
}

export interface ISelectedRateTable {
    ratetabletypeuid: string
    ratetabledetailuid: string
    validationratetype: string
    filtercondition: string
}
