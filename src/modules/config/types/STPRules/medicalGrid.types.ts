// ============================================================================
// Medical Grid Types — Parameter Sets & Medical Grid Lists
// ============================================================================
import type { IKeywordValueItem } from '../UW/uwRates.types'

// ============ Parameter Sets ============

export interface IMedicalParameter {
    medicalparameteruid: string
    dependencykeyword: string
    comparer: string
    datatype: string
    datasource: string
    inputoroutput: string
    keywordtype: string
}

export interface IMedicalParameterSet {
    medicalparametersetuid: string
    medicalparametercode: string
    medicalparameterdescription: string
    lob: string | null
    parameters: IMedicalParameter[]
    metadata: Record<string, unknown>[]
}

// ============ Medical Grid Lists ============

export interface IMedicalGridDependency {
    medicalgriddependencyuid: string
    medicalgriduid: string | null
    comparer: string
    dependencykeyword: string
    datatype: string | null
    metadata: Record<string, unknown>[]
}

export interface IMedicalGridTest {
    medicaltestuid: string
    groupcode: string
    testcode: string
}

export interface IMedicalGrid {
    medicalgriduid: string
    medicalgridcode: string
    medicalgriddescription: string
    lob: string | null
    showpreview: boolean
    dependencies: IMedicalGridDependency[]
    medicaltests?: IMedicalGridTest[]
}

// ============ Parameter Set Form ============

export interface IParameterRow {
    id: string
    inputOrOutput: string
    keyword: string
    datatype: string
    comparer: string
}

// ============ Dependency Fields Panel (shared between ParameterSet & MedicalGrid) ============

export interface IDependencyFieldsPanel {
    parameters: IParameterRow[]
    isSaving: boolean
    categoryOptions: { value: string; label: string }[]
    keywordOptions: {
        value: string
        label: string
        type?: string
        datatype?: string
    }[]
    dataTypeOptions: { value: string; label: string }[]
    comparerOptions: { value: string; label: string }[]
    handleRowChange: (
        id: string,
        field: keyof IParameterRow,
        value: string
    ) => void
    handleKeywordChange: (id: string, keyword: string) => void
    handleCategoryChange: (id: string, category: string) => void
    handleAddRow: () => void
    handleRemoveRow: (id: string) => void
    onSubmitCreateTable?: () => void
}

// ============ Value Table ============

export type MedicalDynamicControlType =
    | 'Text'
    | 'Number'
    | 'Dropdown'
    | 'Date'
    | 'DOB'

export interface IValueTableColumn {
    keyword: string
    label: string
    sequence: number
    controlType: MedicalDynamicControlType
    datatype: string
    comparer: string
    isRange: boolean
    datasource: string
    keywordtype: string
}

// ============ Panel Props ============

export interface ICreateParameterSetPanelProps {
    isOpen: boolean
    onClose: () => void
    lob: string
    editingSet?: IMedicalParameterSet | null
}

export interface ICreateMedicalGridPanelProps {
    isOpen: boolean
    onClose: () => void
    lob: string
    editingGrid?: IMedicalGrid | null
}

// ============ Medical Grid Headers (Preview) ============

export interface IMedicalGridHeader {
    caption: string
    controlid: string
    datatype: string
}

// ============ Medical Grid Create/Edit Flow ============

export type MedicalGridStep = 'define' | 'upload'

export interface IParamInputRow {
    id: string
    from: string
    to: string
}

export interface IGridParameter {
    keyword: string
    comparer: string
    inputs: IParamInputRow[]
}

export interface IMedicalRow {
    id: string
    value: string
    selectedValues: string[]
}

// ============ API Response ============

export interface IMedicalDetailsResponse {
    medicalparameter?: IMedicalParameterSet[]
    medicalgrid?: IMedicalGrid[]
}

export interface ISaveMedicalSetPayload {
    medicalparametersetuid: string | null
    medicalparametercode: string | null
    medicalparameterdescription: string | null
    lob: string
    parameters: {
        medicalparameteruid: string
        dependencykeyword: string
        comparer: string
        datatype: string
        datasource: string
        inputoroutput: string
        keywordtype: string
    }[]
    companycode: string
}

export interface ISaveMedicalGridPayload {
    grid: {
        medicalgriduid?: string | null
        medicalgridcode: string
        medicalgriddescription: string
        companycode: string
        lob: string
    }
    dependencies: {
        comparer: string
        dependencykeyword: string
        datatype: string
        data: { metadata: string }[]
    }[]
    tests: {
        groupcode: string
        testcode: string
    }[]
}

export interface IMedicalDependencyParam {
    keyword: string
    dependencykeyword: string
    keywordtype: string
    datatype: string
    comparer: string
    inputoroutput: string
    addeddate: string
    productkeywordvalues: unknown
}

export interface ParamInputRow {
    id: string
    from: string
    to: string
    _rowIndex: number
}

// ============ Medical Tests Panel ============

export interface IMedicalTestsPanelProps {
    isOpen: boolean
    onClose: () => void
    tests: IKeywordValueItem[]
    isLoading: boolean
    onSaveNewTest?: (testCode: string, testName: string) => Promise<void>
    isSavingTest?: boolean
    isAddModalOpen: boolean
    onOpenAddModal: () => void
    onCloseAddModal: () => void
}
