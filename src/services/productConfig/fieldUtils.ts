/**
 * Product Configuration Field Utilities
 * Field type detection and metadata utilities
 *
 * Detection helpers and getFieldUIType are re-exported from CRC (single source of truth).
 * Formula evaluation, section helpers, and wizard config remain local
 * (they have InsuranceCore-specific extensions).
 */
import { getTodayApiFormat } from '@/constants/date'
import {
    getFieldUIType as _getFieldUIType,
    isCalculatedAgeField as _isCalculatedAgeField,
    isCurrencyField as _isCurrencyField,
    isDateRangeField as _isDateRangeField,
    isGenderField as _isGenderField,
    isTextareaField as _isTextareaField,
    isYesNoField as _isYesNoField,
    parseKeywordMetadata as _parseKeywordMetadata,
    type FieldUIType,
} from '@nvest-solutions/common-react-components'
import type {
    ProductConfig,
    ProductKeyword,
    ProductKeywordValue,
    WizardStepConfig,
} from './types'

// Re-export CRC detection helpers (single source of truth)
export const isYesNoField = _isYesNoField
export const isCurrencyField = _isCurrencyField
export const isTextareaField = _isTextareaField
export const isDateRangeField = _isDateRangeField
export const isGenderField = _isGenderField
export const isCalculatedAgeField = _isCalculatedAgeField
export const getFieldUIType = _getFieldUIType
export const parseKeywordMetadata = _parseKeywordMetadata
export type { FieldUIType }

/**
 * Get all unique section names from keywords, ordered by sectionorder from metadata
 */
export function getAllSections(config: ProductConfig): string[] {
    const sectionOrderMap = new Map<string, number>()
    config.keywords.forEach((k) => {
        if (!k.keywordsection) return
        // Only parse metadata if we haven't seen this section yet or need a better order
        if (!sectionOrderMap.has(k.keywordsection)) {
            let order = 999
            if (k.metadata) {
                try {
                    const meta =
                        typeof k.metadata === 'string'
                            ? JSON.parse(k.metadata)
                            : k.metadata
                    if (meta.sectionorder != null)
                        order = Number(meta.sectionorder)
                } catch {
                    /* ignore */
                }
            }
            sectionOrderMap.set(k.keywordsection, order)
        }
    })
    return Array.from(sectionOrderMap.entries())
        .sort((a, b) => a[1] - b[1])
        .map(([section]) => section)
}

/**
 * Get fields for a specific section (supports multiple section names)
 */
export function getSectionFields(
    config: ProductConfig,
    sectionNames: string | string[],
    options?: {
        excludeRepeaters?: boolean
        excludeOutputs?: boolean
        excludeParentedFields?: boolean
        excludeAddons?: boolean
    }
): ProductKeyword[] {
    const sections = Array.isArray(sectionNames) ? sectionNames : [sectionNames]
    const opts = {
        excludeRepeaters: true,
        excludeOutputs: true,
        excludeParentedFields: false,
        excludeAddons: false,
        ...options,
    }

    const hasUnassigned = sections.includes('__UNASSIGNED__')

    return config.keywords
        .filter((k) => {
            // __UNASSIGNED__ matches keywords with no keywordsection set
            if (hasUnassigned && !k.keywordsection) {
                // matched as unassigned
            } else if (!sections.includes(k.keywordsection)) {
                return false
            }
            if (opts.excludeRepeaters && k.keywordtype === 'Repeater')
                return false
            // Only include input fields - check both short form ('I') and full form ('Input')
            if (opts.excludeOutputs) {
                const io = k.inputoroutput?.toUpperCase()
                if (io !== 'I' && io !== 'INPUT') return false
            }
            if (opts.excludeParentedFields && k.parentkeyword) return false
            if (opts.excludeAddons && k.addonstype === 'ADDON') return false
            return true
        })
        .sort((a, b) => a.keysequence - b.keysequence)
}

/**
 * Get root-level fields (no parent) for a section
 */
export function getRootFields(
    config: ProductConfig,
    sectionNames: string | string[]
): ProductKeyword[] {
    return getSectionFields(config, sectionNames, {
        excludeParentedFields: true,
    })
}

/**
 * Get child fields for a parent keyword
 * Priority: parentkeyword match first, then uisubsection match from metadata
 */
export function getChildFields(
    config: ProductConfig,
    parentKeyword: string
): ProductKeyword[] {
    // First try explicit parentkeyword
    const byParent = config.keywords.filter((k) => {
        if (k.parentkeyword !== parentKeyword) return false
        if (k.keywordtype === 'Repeater') return false
        const io = k.inputoroutput?.toUpperCase()
        if (io !== 'I' && io !== 'INPUT') return false
        return true
    })

    if (byParent.length > 0) {
        return byParent.sort((a, b) => a.keysequence - b.keysequence)
    }

    // Fallback: match by uisubsection from metadata (non-FLAG siblings of a FLAG parent)
    const parentMeta = parseKeywordMetadata(
        config.keywords.find((k) => k.keyword === parentKeyword) || {
            keyword: '',
            keywordcaption: '',
            keywordtype: '',
            keysequence: 0,
            ismandatory: false,
            keywordsection: '',
        }
    )
    const subsection = parentMeta.uisubsection as string | undefined
    if (!subsection) return []

    return config.keywords
        .filter((k) => {
            if (k.keyword === parentKeyword) return false
            if (k.keywordtype === 'Repeater') return false
            const io = k.inputoroutput?.toUpperCase()
            if (io !== 'I' && io !== 'INPUT') return false
            const meta = parseKeywordMetadata(k)
            return meta.uisubsection === subsection
        })
        .sort((a, b) => a.keysequence - b.keysequence)
}

// Detection helpers (isYesNoField, isCurrencyField, etc.), getFieldUIType,
// and parseKeywordMetadata are now re-exported from CRC above.

/**
 * Check if field is a date type (InsuranceCore-specific, not in CRC)
 */
export function isDateField(field: ProductKeyword): boolean {
    return (
        field.keyworddatatype === 'DATE' ||
        field.keyword.endsWith('_DATE') ||
        field.keyword.includes('DATE')
    )
}

/**
 * Get fields that have calculation formulas (from metadata)
 */
export function getCalculatedFields(config: ProductConfig): ProductKeyword[] {
    return config.keywords.filter((k) => {
        const meta = parseKeywordMetadata(k)
        return meta.formula || meta.calculation
    })
}

/**
 * Evaluate a formula with form data
 * Supports:
 * - Numeric: {FIELD1} + {FIELD2}
 * - Conditional: @FIELD == 'VALUE' ? @FIELD2 : 'default'
 * Replaces @KEYWORD or {KEYWORD} with values, then evaluates
 */
export function evaluateFormula(
    formula: string,
    formData: Record<string, string | number>
): string | number {
    try {
        let expression = formula

        // Replace @KEYWORD with quoted string values
        // Regex: @[A-Z] followed by any uppercase letters, numbers, or underscores
        const atRefs = formula.match(/@([A-Z][A-Z0-9_]*)/g) || []
        atRefs.forEach((ref) => {
            const fieldName = ref.substring(1)
            const value = String(formData[fieldName] || '')
            expression = expression.replace(ref, `'${value}'`)
        })

        // Replace {KEYWORD} with numeric values
        // Regex: {FIELD} where field can contain numbers: {FIELD1}, {AMOUNT_2}, etc.
        const braceRefs = formula.match(/\{([A-Z][A-Z0-9_]*)\}/g) || []
        braceRefs.forEach((ref) => {
            const fieldName = ref.replace(/[{}]/g, '')
            const value =
                parseFloat(
                    String(formData[fieldName] || '0').replace(/[^\d.-]/g, '')
                ) || 0
            expression = expression.replace(ref, String(value))
        })

        // Inject DATE/TODAY helpers matching backend Jint functions
        // so ternary results like DATE('TODAY', '+15D') evaluate correctly
        const _DATE = (...args: unknown[]) => {
            const parts = args.map((a) => String(a ?? ''))
            return evaluateDateFormula(`DATE(${parts.join(', ')})`) || ''
        }
        const _TODAY = () => getTodayApiFormat()

        // Evaluate the expression
        // eslint-disable-next-line no-new-func
        return new Function('DATE', 'TODAY', `return ${expression}`)(
            _DATE,
            _TODAY
        )
    } catch {
        return ''
    }
}

/**
 * Evaluate a date formula with optional form data
 *
 * Syntax: DATE(base, operations...)
 *
 * Base values:
 * - TODAY                    → Current date
 * - 2025-01-01              → Specific date (YYYY-MM-DD)
 * - @FIELDNAME              → Date value from another field
 *
 * Operations (can chain multiple):
 * - +1Y, -2Y                → Add/subtract years
 * - +3M, -6M                → Add/subtract months
 * - +7D, -30D               → Add/subtract days
 * - +@FIELDNAME Y           → Add field value as years
 * - +@FIELDNAME M           → Add field value as months
 * - +@FIELDNAME D           → Add field value as days
 *
 * Examples:
 * - DATE(TODAY)                          → Today's date
 * - DATE(TODAY, +1Y)                     → Today + 1 year
 * - DATE(TODAY, +1Y, -1D)                → Today + 1 year - 1 day
 * - DATE(@POLICYSTARTDATE, +@PR_PT Y)    → Start date + PR_PT years
 * - DATE(@POLICYSTARTDATE, +@PR_PT Y, -1D) → Start date + PR_PT years - 1 day
 * - DATE(2025-01-01, +6M)                → Jan 1 2025 + 6 months
 *
 * Legacy support:
 * - TODAY()                              → Today's date
 * - TODAY(+7)                            → Today + 7 days (legacy syntax)
 *
 * @param formula - The date formula string
 * @param formData - Optional form data for field references
 * @returns Date string in YYYY-MM-DD format, or null if not a date formula
 */
export function evaluateDateFormula(
    formula: string,
    formData?: Record<string, string | number>
): string | null {
    const trimmed = formula.trim()

    // Legacy support: TODAY() or TODAY(+/-N)
    const legacyMatch = trimmed.match(/^TODAY\(([+-]?\d+)?\)$/i)
    if (legacyMatch) {
        const offset = parseInt(legacyMatch[1] || '0', 10)
        const date = new Date()
        date.setDate(date.getDate() + offset)
        // Use local date to avoid timezone issues
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const day = String(date.getDate()).padStart(2, '0')
        return `${year}-${month}-${day}`
    }

    // New syntax: DATE(base, operations...)
    const dateMatch = trimmed.match(/^DATE\((.+)\)$/i)
    if (!dateMatch) {
        return null // Not a date formula
    }

    // Parse arguments (split by comma, but respect spaces)
    const argsStr = dateMatch[1]
    const args = argsStr
        .split(',')
        .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))

    if (args.length === 0) {
        return null
    }

    // Parse base date
    const baseArg = args[0]
    let date: Date

    if (baseArg.toUpperCase() === 'TODAY') {
        date = new Date()
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(baseArg)) {
        // Specific date: YYYY-MM-DD
        date = new Date(baseArg + 'T00:00:00')
    } else if (baseArg.startsWith('@')) {
        // Field reference: @FIELDNAME
        const fieldName = baseArg.substring(1)
        const fieldValue = formData ? String(formData[fieldName] || '') : ''
        if (!fieldValue || !/^\d{4}-\d{2}-\d{2}/.test(fieldValue)) {
            // Field is empty or not a valid date, default to today
            date = new Date()
        } else {
            date = new Date(fieldValue.substring(0, 10) + 'T00:00:00')
        }
    } else {
        return null // Invalid base
    }

    // Apply operations
    for (let i = 1; i < args.length; i++) {
        const op = args[i].trim()

        // Pattern: +/-N Y/M/D or +/-@FIELD Y/M/D
        // Field names can contain numbers: @FIELD1, @PR_PT, etc.
        const opMatch = op.match(/^([+-])(\d+|@[A-Z][A-Z0-9_]*)\s*([YMD])$/i)
        if (!opMatch) {
            continue // Skip invalid operation
        }

        const sign = opMatch[1] === '+' ? 1 : -1
        const valueStr = opMatch[2]
        const unit = opMatch[3].toUpperCase()

        // Get numeric value (either literal or from field)
        let value: number
        if (valueStr.startsWith('@')) {
            const fieldName = valueStr.substring(1)
            value = formData
                ? parseInt(String(formData[fieldName] || '0'), 10)
                : 0
        } else {
            value = parseInt(valueStr, 10)
        }

        // Apply the operation
        const delta = sign * value
        switch (unit) {
            case 'Y':
                date.setFullYear(date.getFullYear() + delta)
                break
            case 'M':
                date.setMonth(date.getMonth() + delta)
                break
            case 'D':
                date.setDate(date.getDate() + delta)
                break
        }
    }

    // Return YYYY-MM-DD format (use local date to avoid timezone issues)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

/**
 * Option type for default value evaluation
 */
export interface DefaultValueOption {
    value: string
    label: string
    defaultSelected?: boolean
}

/** Maps a ProductKeywordValue array to the DefaultValueOption shape expected by evaluateDefaultValue */
export function toProductKeywordOptions(
    values: ProductKeywordValue[]
): DefaultValueOption[] {
    return values.map((o) => ({
        value: o.keywordvalue,
        label: o.keyworddisplay,
        defaultSelected: o.defaultselected,
    }))
}

/**
 * Unified default value evaluation - SINGLE SOURCE OF TRUTH
 *
 * This function consolidates all default value logic that was previously
 * duplicated in getDefaultValues(), getFieldDefaultValue(), and computeDefaultValue().
 *
 * Priority order:
 * 1. defaultselected in options (dropdown selections)
 * 2. Date formulas: TODAY(), DATE(TODAY, +1Y), etc.
 * 3. Conditional formulas: @FIELD == 'X' ? 'Y' : 'N' (requires formData)
 *    - Results can be date formulas: @FLAG == 'Y' ? 'TODAY()' : 'DATE(TODAY, -1D)'
 * 4. Field reference formulas: @FIELD + 100, {FIELD} * 2 (requires formData)
 * 5. Static defaultvalue string
 * 6. Y/N field defaults (fields with Y/N options default to 'N')
 *
 * Conditional Date Formula Support:
 * When a conditional formula's result is itself a date formula (e.g., 'TODAY()'),
 * we post-process the result to evaluate it. The date formulas in conditionals
 * must be quoted strings:
 *   @FIELD == 'Y' ? 'TODAY()' : 'DATE(TODAY, -1D)'
 *
 * @param field - The ProductKeyword field definition
 * @param options - Dropdown options with defaultSelected flag
 * @param formData - Optional form data for formula evaluation
 * @returns The evaluated default value, or empty string if none
 */
export function evaluateDefaultValue(
    field: ProductKeyword,
    options: DefaultValueOption[],
    formData?: Record<string, string | number>
): string {
    // 1. Process field.defaultvalue if present (highest priority)
    if (field.defaultvalue) {
        // 1a. Check for pure date formulas: TODAY(), DATE(...)
        const dateValue = evaluateDateFormula(field.defaultvalue, formData)
        if (dateValue) {
            return dateValue
        }

        // 1b. Check for conditional formulas (ternary, equality checks)
        // Pattern: == != ? : (but not inside strings)
        const isConditionalFormula = /==|!=|\?.*:/.test(field.defaultvalue)
        if (isConditionalFormula) {
            if (formData) {
                try {
                    const result = String(
                        evaluateFormula(field.defaultvalue, formData)
                    )

                    // The result might itself be a date formula (e.g., 'TODAY()' or 'DATE(TODAY, -1D)')
                    // This handles: @FLAG == 'Y' ? 'TODAY()' : 'DATE(TODAY, -1D)'
                    const resultDateValue = evaluateDateFormula(
                        result,
                        formData
                    )
                    if (resultDateValue) {
                        return resultDateValue
                    }

                    return result
                } catch {
                    return '' // Formula evaluation failed
                }
            }
            return '' // Can't evaluate conditional without formData
        }

        // 1c. Check for field reference formulas: @FIELD or {FIELD}
        // @FIELD = string reference, {FIELD} = numeric reference
        const isFieldRefFormula = /@[A-Z][A-Z0-9_]*|\{[A-Z][A-Z0-9_]*\}/.test(
            field.defaultvalue
        )
        if (isFieldRefFormula) {
            if (formData) {
                try {
                    const result = String(
                        evaluateFormula(field.defaultvalue, formData)
                    )

                    // The result might be a date formula (e.g., if @FIELD contains 'TODAY()')
                    const resultDateValue = evaluateDateFormula(
                        result,
                        formData
                    )
                    if (resultDateValue) {
                        return resultDateValue
                    }

                    return result
                } catch {
                    return '' // Formula evaluation failed
                }
            }
            return '' // Can't evaluate field refs without formData
        }

        // 1d. Static default value (no formula)
        return field.defaultvalue
    }

    // 2. Check defaultselected in options (fallback for dropdowns without defaultvalue)
    const defaultOpt = options.find((o) => o.defaultSelected)
    if (defaultOpt) {
        return defaultOpt.value
    }

    // 3. Y/N field defaults — use true/false for boolean fields
    // 3a. Only Y option exists (required field) — default to true
    if (options.length === 1) {
        const val = options[0].value?.toUpperCase()
        if (val === 'Y' || val === 'YES') {
            return 'true'
        }
    }
    // 3b. Both Y and N options — default to false
    if (options.length === 2) {
        const values = options.map((o) => o.value?.toUpperCase() ?? '')
        const isYNOptions =
            (values.includes('Y') && values.includes('N')) ||
            (values.includes('YES') && values.includes('NO'))
        if (isYNOptions) {
            return 'false'
        }
    }

    // 4. Check by field name pattern (CLAIMHISTORY, HASFLOATER, etc.)
    if (isYesNoField(field)) {
        return 'false'
    }

    return ''
}

/**
 * CAR wizard step configuration (reference)
 * Used by CAR wizard - steps defined in code, not from API
 */
export const DEFAULT_CAR_STEPS: WizardStepConfig[] = [
    {
        id: 1,
        key: 'projectinfo',
        name: 'Project Info',
        sections: ['PROJECT_INFO'],
        icon: 'FileText',
    },
    {
        id: 2,
        key: 'perioddates',
        name: 'Period & Dates',
        sections: ['INSURANCE_PERIOD'],
        icon: 'Calendar',
    },
    {
        id: 3,
        key: 'parties',
        name: 'Parties',
        sections: [
            'PRINCIPAL_DETAILS',
            'CONTRACTOR_DETAILS',
            'SUBCONTRACTOR_DETAILS',
        ],
        icon: 'Users',
    },
    {
        id: 4,
        key: 'sitedetails',
        name: 'Site Details',
        sections: ['SITE_DETAILS'],
        icon: 'MapPin',
    },
    {
        id: 5,
        key: 'riskassessment',
        name: 'Risk Assessment',
        sections: ['RISK_ASSESSMENT'],
        icon: 'AlertTriangle',
    },
    {
        id: 6,
        key: 'coverages',
        name: 'Sum Insured',
        sections: ['SUM_INSURED_SEC1', 'SUM_INSURED_SEC2', 'DEDUCTIBLES'],
        icon: 'Shield',
    },
    {
        id: 7,
        key: 'history',
        name: 'History',
        sections: ['PREVIOUS_INSURANCE'],
        icon: 'History',
    },
    {
        id: 8,
        key: 'proposer',
        name: 'Proposer',
        sections: ['PROPOSER_PAYMENT', 'PROPOSERSECTION'],
        icon: 'User',
    },
    { id: 9, key: 'review', name: 'Review', sections: [], icon: 'CheckCircle' },
    {
        id: 10,
        key: 'payment',
        name: 'Payment',
        sections: ['PAYMENT_SECTION'],
        icon: 'CreditCard',
    },
    {
        id: 11,
        key: 'documents',
        name: 'Documents',
        sections: ['DOCUMENTS_SECTION'],
        icon: 'Upload',
    },
]

/**
 * Get wizard steps configuration from API
 * Steps must be configured in database via WIZARD_STEPS or STEP_CONFIG keyword metadata
 */
export function getWizardSteps(config: ProductConfig): WizardStepConfig[] {
    // Check if API provides step configuration in any keyword's metadata
    const stepConfigKeyword = config.keywords.find(
        (k) => k.keyword === 'WIZARD_STEPS' || k.keyword === 'STEP_CONFIG'
    )

    if (stepConfigKeyword?.metadata) {
        try {
            const meta = parseKeywordMetadata(stepConfigKeyword)
            if (Array.isArray(meta.steps)) {
                return meta.steps as WizardStepConfig[]
            }
        } catch {
            // Return empty if parsing fails
        }
    }

    // No fallback - steps must be configured in database
    return []
}

/**
 * Get fields for a wizard step
 */
export function getStepFields(
    config: ProductConfig,
    step: WizardStepConfig
): ProductKeyword[] {
    if (step.sections.length === 0) return []
    return getSectionFields(config, step.sections)
}
