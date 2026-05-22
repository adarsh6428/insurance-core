import { RateTableConfig } from '..'
import {
    DependencyField,
    FetchField,
    StepComponentProps,
} from './RateTableStepper.types'

export interface SelectTemplateStepProps extends StepComponentProps {
    editingRateTable?: RateTableConfig | null
    onJumpToUpload?: (
        ratetabletypeuid: string,
        ratetabledetailuid?: string | null
    ) => void
}

export interface MasterValidOption {
    code: string
    display: string
    keyword?: string
    description?: string
    keywordtype?: string
    keyworddatatype?: string
    type?: string
    datatype?: string
    keywordvalue?: string
    keyworddisplay?: string
}

export interface RawRateTableDependency {
    keyword: string
    filterorfetch: 'FILTER' | 'FETCH'
    datatype: string
    keywordtype: string
    regcode: string
    addedby: string
    updatedby: string | null
    addeddate: string
    updateddate: string
    colindex: number
    ratetabledependencyuid: string
    fkratetabletypeuid: string
    columnname: string
    comparer: string
    companycode: string
    inputorcustom: 'INPUT' | 'CUSTOM' | 'OUTPUT'
    ismandatory: boolean
    metadata: Record<string, unknown> | null
    prioritysequence: number
    priorityscore: number
    ratetabletype: Record<string, unknown> | null
    isnullable: boolean
}

export interface KeywordOption {
    value: string
    label: string
    type?: string
    datatype?: string
}

export interface MetaOptions {
    CATEGORY_OPTIONS: { value: 'input' | 'custom' | 'output'; label: string }[]
    CONDITION_OPTIONS: { value: string; label: string }[]
    DATA_TYPE_OPTIONS: { value: string; label: string }[]
    STRATEGY_OPTIONS: { value: 'mandatory' | 'optional'; label: string }[]
    KEYWORD_OPTIONS: KeywordOption[]
    initialDependency: () => DependencyField
    initialFetch: () => FetchField
}

export interface IDependencyFieldsTableProps {
    dependencies: DependencyField[]
    maxMatch: boolean
    isFieldsDisabled: boolean
    CATEGORY_OPTIONS: MetaOptions['CATEGORY_OPTIONS']
    KEYWORD_OPTIONS: KeywordOption[]
    DATA_TYPE_OPTIONS: MetaOptions['DATA_TYPE_OPTIONS']
    STRATEGY_OPTIONS: MetaOptions['STRATEGY_OPTIONS']
    CONDITION_OPTIONS: MetaOptions['CONDITION_OPTIONS']
    updateDependency: (
        id: string,
        field: keyof DependencyField,
        value: unknown
    ) => void
    handleCategoryChange: (
        id: string,
        category: DependencyField['category']
    ) => void
    handleKeywordChange: (id: string, keyword: string) => void
    addDependency: () => void
    removeDependency: (id: string) => void
}

export interface IFetchFieldsTableProps {
    fetchFields: FetchField[]
    isFieldsDisabled: boolean
    DATA_TYPE_OPTIONS: MetaOptions['DATA_TYPE_OPTIONS']
    updateFetch: (id: string, field: keyof FetchField, value: unknown) => void
    addFetch: () => void
    removeFetch: (id: string) => void
}

export interface MasterCodeDisplay {
    code: string
    display: string
}

export interface MasterCondition {
    keywordvalue: string
    keyworddisplay: string
}

export interface MasterKeyword {
    keyword: string
    description: string
    keywordtype: string
    keyworddatatype: string
}
