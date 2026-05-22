import type {
    DependencyField,
    FetchField,
    RateTableFormData,
} from '../../types/RateTable/RateTableStepper.types'

export const createInitialDependency = (): DependencyField => ({
    id: Math.random().toString(16).slice(2, 11),
    category: 'input',
    fieldName: '',
    dataType: '',
    requirement: 'mandatory',
    conditionType: '',
    isNullable: false,
    prioritySequence: 0,
    priorityScore: 0,
})

export const createInitialFetch = (): FetchField => ({
    id: Math.random().toString(16).slice(2, 11),
    fieldName: '',
    dataType: 'String',
    comparer: '',
    ismandatory: true,
    isnullable: false,
    inputorcustom: 'INPUT',
})

export const INITIAL_FORM_DATA: RateTableFormData = {
    ratetablename: '',
    saveAsTemplate: false,
    maxMatch: false,
    editableByUW: false,
    dependencies: [createInitialDependency()],
    fetchFields: [createInitialFetch()],
    templateMode: null,
    selectedTemplateTypeUid: null,
}
