import type { RefObject } from 'react'
import type { UseFormSetValue } from 'react-hook-form'

import type { ICodeEditorHandle } from '@/components/ui/CodeEditor'

import type { IKeywordLookups } from '../formula/formulaEditor.types'
import type { ICategorizedKeywords } from '../formula/formulaKeyword.types'
import type {
    IInterimRuleRow,
    IValidationRuleRaw,
} from './ValidationRule.types'

// ============================================================================
// Variance Types (when multipleParameters === 'yes')
// ============================================================================

export interface IVarianceDependencyField {
    id: string
    validationdependencyuid?: string | null
    category: 'input' | 'custom' | 'output'
    fieldName: string
    dataType: string
    requirement: 'mandatory' | 'optional'
    conditionType: string
    isNullable: boolean
    prioritySequence: number
    priorityScore: number
}

export interface IVarianceCaptureField {
    id: string
    validationdependencyuid?: string | null
    category: 'input' | 'custom' | 'output'
    fieldName: string
    dataType: string
    requirement: 'mandatory' | 'optional'
}

// ============================================================================
// Dependency Field Row
// ============================================================================

export interface IDependencyFieldRowProps {
    dep: IVarianceDependencyField
    index: number
    isLast: boolean
    isEditing: boolean
    maxMatch: boolean
    gridCols: string
    updateDependency: (
        id: string,
        field: keyof IVarianceDependencyField,
        value: unknown
    ) => void
    removeDependency: (id: string) => void
    handleCategoryChange: (
        id: string,
        category: IVarianceDependencyField['category']
    ) => void
    handleKeywordChange: (id: string, keyword: string) => void
    KEYWORD_OPTIONS: { value: string; label: string; datatype?: string }[]
    DATA_TYPE_OPTIONS: { value: string; label: string }[]
    COMPARER_OPTIONS: { value: string; label: string }[]
    CATEGORY_OPTIONS: { value: string; label: string }[]
    STRATEGY_OPTIONS: { value: string; label: string }[]
}

// ============================================================================
// Capture Field Row
// ============================================================================

export interface ICaptureFieldRowProps {
    field: IVarianceCaptureField
    index: number
    isLast: boolean
    updateCaptureField: (
        id: string,
        field: keyof IVarianceCaptureField,
        value: unknown
    ) => void
    removeCaptureField: (id: string) => void
    handleCategoryChange: (
        id: string,
        category: IVarianceCaptureField['category']
    ) => void
    handleKeywordChange: (id: string, keyword: string) => void
    KEYWORD_OPTIONS: { value: string; label: string; datatype?: string }[]
    DATA_TYPE_OPTIONS: { value: string; label: string }[]
    CATEGORY_OPTIONS: { value: string; label: string }[]
    STRATEGY_OPTIONS: { value: string; label: string }[]
    gridCols: string
}

// ============================================================================
// Dependency Fields Table
// ============================================================================

export interface IDependencyFieldsTableProps {
    dependencies: IVarianceDependencyField[]
    addDependency: () => void
    removeDependency: (id: string) => void
    updateDependency: (
        id: string,
        field: keyof IVarianceDependencyField,
        value: unknown
    ) => void
    handleCategoryChange: (
        id: string,
        category: IVarianceDependencyField['category']
    ) => void
    handleKeywordChange: (id: string, keyword: string) => void
    KEYWORD_OPTIONS: { value: string; label: string; datatype?: string }[]
    DATA_TYPE_OPTIONS: { value: string; label: string }[]
    COMPARER_OPTIONS: { value: string; label: string }[]
    CATEGORY_OPTIONS: { value: string; label: string }[]
    STRATEGY_OPTIONS: { value: string; label: string }[]
    maxMatch: boolean
    handleSaveRuleSetup?: () => void
    isSaving?: boolean
    isVarianceDirty?: boolean
}

// ============================================================================
// Capture Fields Table
// ============================================================================

export interface ICaptureFieldsTableProps {
    captureFields: IVarianceCaptureField[]
    addCaptureField: () => void
    removeCaptureField: (id: string) => void
    updateCaptureField: (
        id: string,
        field: keyof IVarianceCaptureField,
        value: unknown
    ) => void
    handleCategoryChange: (
        id: string,
        category: IVarianceCaptureField['category']
    ) => void
    handleKeywordChange: (id: string, keyword: string) => void
    KEYWORD_OPTIONS: { value: string; label: string; datatype?: string }[]
    DATA_TYPE_OPTIONS: { value: string; label: string }[]
    CATEGORY_OPTIONS: { value: string; label: string }[]
    STRATEGY_OPTIONS: { value: string; label: string }[]
}

// ============================================================================
// Rule Setup Detail Panel
// ============================================================================

export interface IRuleSetupDetailPanelProps {
    isOpen: boolean
    onClose: () => void
    rule: IValidationRuleRaw | null
    productId: number | string | null
    version: number
    ruleSetupLabel?: string
}

export interface IRuleSetupFormData {
    // Tab 1: Rule Setup
    multipleParameters: 'no' | 'yes'
    selectValue: string
    maximumValue: string
    hasAdditionalConditions: boolean
    additionalCondition: string
    hasInterval: boolean
    interval: string
    customRule: string

    // Variance (when multipleParameters === 'yes')
    varianceAdditionalCondition: string

    // Tab 2: Errors & Applicability
    applicabilityFormula: string
    applicableFrom: string
    applicableUpto: string
    fromVersionId: string
    toVersionId: string
    country: string
    state: string
    errorMessage: string
    errorCode: string
    validationRuleType: string
    onError: string
    additionalResponseKeys: string
}

// ============================================================================
// Rule Setup Detail Sub-Component Props
// ============================================================================

export interface ReferencesPanelProps {
    categorizedData: ICategorizedKeywords | undefined
}

export interface InterimKeywordsSectionProps {
    interimRules: IInterimRuleRow[]
    interimDataTypeOptions: { value: string; label: string }[]
    addInterimRow: () => void
    removeInterimRow: (index: number) => void
    updateInterimRow: (
        index: number,
        field: keyof IInterimRuleRow,
        value: string
    ) => void
}

export interface CustomExpressionsSectionProps {
    customRule: string
    customRuleRef: RefObject<ICodeEditorHandle | null>
    insertCustomRuleOperator: (op: string) => void
    keywordLookups: IKeywordLookups
    categorizedData: ICategorizedKeywords | undefined
    interimRules: IInterimRuleRow[]
    interimDataTypeOptions: { value: string; label: string }[]
    addInterimRow: () => void
    removeInterimRow: (index: number) => void
    updateInterimRow: (
        index: number,
        field: keyof IInterimRuleRow,
        value: string
    ) => void
    handleSaveCustomExpressions: () => void
    isSaving: boolean
    isCustomExpressionsDirty: boolean
    setValue: (field: 'customRule', value: string) => void
}

export interface VarianceSectionProps {
    // Dependency fields
    varianceDependencies: IVarianceDependencyField[]
    addVarianceDependency: () => void
    removeVarianceDependency: (id: string) => void
    updateVarianceDependency: (
        id: string,
        field: keyof IVarianceDependencyField,
        value: unknown
    ) => void
    handleVarianceDependencyCategoryChange: (
        id: string,
        category: IVarianceDependencyField['category']
    ) => void
    handleVarianceDependencyKeywordChange: (id: string, keyword: string) => void
    // Capture fields
    varianceCaptureFields: IVarianceCaptureField[]
    addVarianceCaptureField: () => void
    removeVarianceCaptureField: (id: string) => void
    updateVarianceCaptureField: (
        id: string,
        field: keyof IVarianceCaptureField,
        value: unknown
    ) => void
    handleVarianceCaptureCategoryChange: (
        id: string,
        category: IVarianceCaptureField['category']
    ) => void
    handleVarianceCaptureKeywordChange: (id: string, keyword: string) => void
    // Options
    KEYWORD_OPTIONS: {
        value: string
        label: string
        type?: string
        datatype?: string
    }[]
    DATA_TYPE_OPTIONS: { value: string; label: string }[]
    COMPARER_OPTIONS: { value: string; label: string }[]
    CATEGORY_OPTIONS: { value: string; label: string }[]
    STRATEGY_OPTIONS: { value: string; label: string }[]
    // MaxMatch
    maxMatch: boolean
    handleMaxMatchToggle: (checked: boolean) => void
    // Additional conditions
    hasVarianceAdditionalConditions: boolean
    handleVarianceAdditionalConditionsToggle: (checked: boolean) => void
    // Save handler for variance dependencies
    handleSaveRuleSetup: () => void
    isSaving: boolean
    isVarianceDirty: boolean
    // Define parameters toggle
    defineParameters: boolean
    handleDefineParametersToggle: (checked: boolean) => void
    // Values to capture toggle
    captureValues: boolean
    handleCaptureValuesToggle: (checked: boolean) => void
    // Rules for an array
    rulesForArray: boolean
    handleRulesForArrayToggle: (checked: boolean) => void
    selectedDependantArray: string
    handleSelectedDependantArrayChange: (value: string) => void
    // Variance interval (visible only when input + number keyword)
    isIntervalVisible: boolean
    hasVarianceInterval: boolean
    handleVarianceIntervalToggle: (checked: boolean) => void
    varianceInterval: string
    handleVarianceIntervalChange: (value: string) => void
    // Refer rate from existing rule
    referRateType: '' | 'no' | 'yes'
    handleReferRateTypeChange: (value: string) => void
    selectedReferRule: string
    handleSelectedReferRuleChange: (value: string) => void
    ruleOptions: { value: string; label: string }[]
}

export interface RuleSetupTabProps {
    multipleParameters: string
    multipleParametersOptions: { value: string; label: string }[]
    handleMultipleParametersChange: (val: string) => void
    handleSaveRuleSetup: () => void
    isSaving: boolean
    comparerType: string
    selectValue: string
    maximumValue: string
    keywordOptions: { value: string; label: string }[]
    hasAdditionalConditions: boolean
    handleAdditionalConditionsToggle: (checked: boolean) => void
    additionalCondition: string
    additionalConditionRef: RefObject<ICodeEditorHandle | null>
    insertOperator: (op: string) => void
    hasInterval: boolean
    handleIntervalToggle: (checked: boolean) => void
    interval: string
    keywordLookups: IKeywordLookups
    categorizedData: ICategorizedKeywords | undefined
    setValue: UseFormSetValue<IRuleSetupFormData>
    // Custom Expressions
    isCustomComparer: boolean
    customRule: string
    customRuleRef: RefObject<ICodeEditorHandle | null>
    insertCustomRuleOperator: (op: string) => void
    interimRules: IInterimRuleRow[]
    interimDataTypeOptions: { value: string; label: string }[]
    addInterimRow: () => void
    removeInterimRow: (index: number) => void
    updateInterimRow: (
        index: number,
        field: keyof IInterimRuleRow,
        value: string
    ) => void
    handleSaveCustomExpressions: () => void
    // Dirty state for save button enable/disable
    isFormDirty: boolean
    isCustomExpressionsDirty: boolean
    // Variance (when multipleParameters === 'yes')
    varianceSectionProps: VarianceSectionProps | null
    // Rate table data
    rateTableColumns: {
        key: string
        caption: string
        datatype: string
        keywordtype: string
        comparer: string
        isListType: boolean
        isMultiSelect: boolean
        controlType: 'select' | 'number' | 'date' | 'text'
        options: { value: string; label: string }[]
    }[]
    rateTableRows: Record<string, string>[]
    handleSaveRateTable: (rows: Record<string, string>[]) => void
    hasRateTableData: boolean
}

export interface ErrorsApplicabilityTabProps {
    handleSaveErrorDetails: () => void
    isSaving: boolean
    isFormDirty: boolean
    applicabilityFormula: string
    applicabilityFormulaRef: RefObject<ICodeEditorHandle | null>
    insertApplicabilityOperator: (op: string) => void
    keywordLookups: IKeywordLookups
    categorizedData: ICategorizedKeywords | undefined
    applicableFrom: string
    applicableUpto: string
    state: string
    errorMessage: string
    errorCode: string
    additionalResponseKeys: string
    versionOptions: { value: string; label: string }[]
    countryOptions: { value: string; label: string }[]
    ruleTypeOptions: { value: string; label: string }[]
    onErrorOptions: { value: string; label: string }[]
    setValue: UseFormSetValue<IRuleSetupFormData>
}
