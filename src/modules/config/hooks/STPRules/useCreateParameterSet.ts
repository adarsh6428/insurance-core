import { useCallback, useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { getSelectedConfig } from '@/utils/apiClient'
import type { IDraggableColumn } from '@/components/ui/DraggableTable/types'

import {
    parameterSetSchema,
    type ParameterSetFormData,
} from '../../schemas/medicalParameterSet.schema'
import type {
    IMedicalParameterSet,
    IParameterRow,
    IValueTableColumn,
    MedicalDynamicControlType,
    IMedicalDependencyParam,
} from '../../types/STPRules/medicalGrid.types'
import type { IValidationRuleMasterOption } from '../../types/Validations/ValidationRuleMaster.types'

import { useConfigFieldMasters } from '../useConfigFieldMasters'
import {
    useMedicalDependencyParams,
    useSaveMedicalSetAndParameters,
    useSaveMedicalParameterData,
} from './useMedicalGrid'

// ============================================================================
// Dynamic control type resolution (from dynamiccontrolproperties config)
// ============================================================================

function resolveControlType(
    param: IMedicalDependencyParam
): MedicalDynamicControlType {
    const ktype = param.keywordtype?.toLowerCase() || ''
    const dtype = param.datatype?.toLowerCase() || ''

    if (ktype === 'list' || dtype === 'list') return 'Dropdown'
    if (dtype === 'string') return 'Text'
    if (dtype === 'integer' || dtype === 'decimal' || dtype === 'number')
        return 'Number'
    if (dtype === 'date') return 'Date'
    if (dtype === 'dob') return 'DOB'
    return 'Text'
}

function resolveCaption(keyword: string): string {
    if (keyword === 'VALIDVALUE') return 'AMOUNT'
    if (keyword === 'MAXVALIDVALUE') return 'MAX_AMOUNT'
    return keyword
}

// ============ Row Factory ============

let rowIdCounter = 0
const createEmptyRow = (): IParameterRow => ({
    id: `row-${++rowIdCounter}`,
    inputOrOutput: 'input',
    keyword: '',
    datatype: '',
    comparer: '',
})

const DEFAULT_VALUES: ParameterSetFormData = {
    setName: '',
}

// ============ Hook ============

export function useCreateParameterSet(
    lob: string,
    isOpen: boolean,
    onClose: () => void,
    editingSet?: IMedicalParameterSet | null
) {
    const isEditMode = !!editingSet
    // ============ Form (Zod + RHF) ============
    const form = useForm<ParameterSetFormData>({
        resolver: zodResolver(parameterSetSchema),
        defaultValues: DEFAULT_VALUES,
    })

    // ============ Parameters State (non-RHF, dynamic rows) ============
    const [parameters, setParameters] = useState<IParameterRow[]>([
        createEmptyRow(),
    ])
    const [isTableCreated, setIsTableCreated] = useState(false)
    const [savedSetUid, setSavedSetUid] = useState<string | null>(null)

    // ============ Mutations ============
    const saveMutation = useSaveMedicalSetAndParameters()

    // ============ Fetch dependency params from API (after create) ============
    const { data: dependencyParams = [] } = useMedicalDependencyParams(
        savedSetUid,
        lob,
        isTableCreated && !!savedSetUid
    )

    // ============ Save parameter data (value table rows) ============
    const saveDataMutation = useSaveMedicalParameterData()

    const handleSaveValueTable = useCallback(
        async (rows: Record<string, string>[]) => {
            if (!savedSetUid) return
            // Strip _id from rows before saving
            const metadata = rows.map((row) => {
                const { _id, ...rest } = row
                return rest
            })
            await saveDataMutation.mutateAsync({
                medicalparametersetuid: savedSetUid,
                metadata,
            })
        },
        [savedSetUid, saveDataMutation]
    )

    // ============ Masters ============
    const { data: masters = [] } = useConfigFieldMasters(isOpen)

    const {
        categoryOptions,
        keywordOptions,
        dataTypeOptions,
        comparerOptions,
    } = useMemo(() => {
        const findMaster = (code: string) =>
            masters.find((m) => m.mastertypecode === code)?.validoptions || []

        const inputTypeOptions = findMaster('INPUTTYPE')
        const rtkdOptions = findMaster('RTKD')
        const rtntkeywordtypeOptions = findMaster('RTNTKEYWORDTYPE')
        const rtcdOptions = findMaster('RTCD')

        return {
            categoryOptions: inputTypeOptions.map(
                (o: IValidationRuleMasterOption) => ({
                    value: String(o.code ?? '').toLowerCase(),
                    label: String(o.display ?? ''),
                })
            ),
            keywordOptions: rtkdOptions.map(
                (o: IValidationRuleMasterOption) => ({
                    value: String(o.keyword ?? ''),
                    label: String(o.keyword ?? ''),
                    type: String(o.keywordtype ?? ''),
                    datatype: String(o.keyworddatatype ?? ''),
                })
            ),
            dataTypeOptions: rtntkeywordtypeOptions.map(
                (o: IValidationRuleMasterOption) => ({
                    value: String(o.code ?? ''),
                    label: String(o.display ?? ''),
                })
            ),
            comparerOptions: rtcdOptions.map(
                (o: IValidationRuleMasterOption) => ({
                    value: String(o.keywordvalue ?? ''),
                    label: String(o.keyworddisplay ?? ''),
                })
            ),
        }
    }, [masters])

    // ============ Reset / pre-fill on open ============
    useEffect(() => {
        if (isOpen) {
            if (editingSet) {
                // Edit mode — pre-fill from existing data
                form.reset({
                    setName: editingSet.medicalparametercode || '',
                })
                setParameters(
                    editingSet.parameters.map((p) => ({
                        id: `row-${++rowIdCounter}`,
                        inputOrOutput:
                            p.inputoroutput?.toLowerCase() || 'input',
                        keyword: p.dependencykeyword,
                        datatype: p.datatype,
                        comparer: p.comparer,
                    }))
                )
                setSavedSetUid(editingSet.medicalparametersetuid)
                setIsTableCreated(true)
            } else {
                // Create mode — reset
                form.reset(DEFAULT_VALUES)
                setParameters([createEmptyRow()])
                setIsTableCreated(false)
                setSavedSetUid(null)
            }
        }
    }, [isOpen, form, editingSet])

    // ============ Row handlers ============
    const handleRowChange = useCallback(
        (id: string, field: keyof IParameterRow, value: string) => {
            setParameters((prev) =>
                prev.map((row) =>
                    row.id === id ? { ...row, [field]: value } : row
                )
            )
        },
        []
    )

    const handleKeywordChange = useCallback(
        (id: string, keyword: string) => {
            const selected = keywordOptions.find((k) => k.value === keyword)
            setParameters((prev) =>
                prev.map((row) =>
                    row.id === id
                        ? {
                              ...row,
                              keyword,
                              datatype: selected?.datatype || row.datatype,
                          }
                        : row
                )
            )
        },
        [keywordOptions]
    )

    const handleCategoryChange = useCallback((id: string, category: string) => {
        setParameters((prev) =>
            prev.map((row) =>
                row.id === id ? { ...row, inputOrOutput: category } : row
            )
        )
    }, [])

    const handleAddRow = useCallback(() => {
        setParameters((prev) => [...prev, createEmptyRow()])
    }, [])

    const handleRemoveRow = useCallback((id: string) => {
        setParameters((prev) => {
            if (prev.length <= 1) return [createEmptyRow()]
            return prev.filter((row) => row.id !== id)
        })
    }, [])

    const handleCreateTable = useCallback(
        async (data: ParameterSetFormData) => {
            try {
                const config = getSelectedConfig()
                const uid = await saveMutation.mutateAsync({
                    medicalparametersetuid:
                        editingSet?.medicalparametersetuid || null,
                    medicalparametercode: data.setName,
                    medicalparameterdescription: data.setName,
                    lob,
                    parameters: parameters.map((row) => ({
                        medicalparameteruid: '',
                        dependencykeyword: row.keyword,
                        comparer: row.comparer,
                        datatype: row.datatype,
                        datasource: '',
                        inputoroutput: row.inputOrOutput,
                        keywordtype: '',
                    })),
                    companycode: config.companycode,
                })
                setSavedSetUid(
                    uid || editingSet?.medicalparametersetuid || null
                )
                setIsTableCreated(true)
            } catch {
                // Error handled by mutation onError
            }
        },
        [saveMutation, lob, parameters, editingSet]
    )

    const onSubmitCreateTable = form.handleSubmit(handleCreateTable)

    // ============ Dynamic Value Table Columns (from API) ============
    // Same pattern as RuleSetupTab.tsx rateTableDraggableColumns
    const { valueTableColumns, draggableColumns } = useMemo(() => {
        if (!dependencyParams.length)
            return {
                valueTableColumns: [] as IValueTableColumn[],
                draggableColumns: [] as IDraggableColumn<
                    Record<string, string>
                >[],
            }

        const vtCols: IValueTableColumn[] = dependencyParams.map(
            (param: IMedicalDependencyParam, index: number) => ({
                keyword: param.keyword,
                label: resolveCaption(param.dependencykeyword),
                sequence: index + 1,
                controlType: resolveControlType(param),
                datatype: param.datatype,
                comparer: param.comparer,
                isRange: param.comparer === 'BET',
                datasource: '',
                keywordtype: param.keywordtype,
            })
        )

        // Build IDraggableColumn[] matching validation pattern (cellType + inputType)
        const dgCols: IDraggableColumn<Record<string, string>>[] = vtCols.map(
            (col) => {
                const header = `${col.label} (${col.datatype})`

                switch (col.controlType) {
                    case 'Dropdown':
                        return {
                            key: col.label,
                            header,
                            cellType: 'select' as const,
                            options: [],
                        }
                    case 'Number':
                        return {
                            key: col.label,
                            header,
                            cellType: 'input' as const,
                            inputType: 'number' as const,
                        }
                    case 'Date':
                    case 'DOB':
                    case 'Text':
                    default:
                        return {
                            key: col.label,
                            header,
                            cellType: 'input' as const,
                            inputType: 'text' as const,
                        }
                }
            }
        )

        return { valueTableColumns: vtCols, draggableColumns: dgCols }
    }, [dependencyParams])

    return {
        // Form
        form,
        isEditMode,
        parameters,
        isSaving: saveMutation.isPending,
        isTableCreated,
        savedSetUid,
        valueTableColumns,
        draggableColumns,

        // Options
        categoryOptions,
        keywordOptions,
        dataTypeOptions,
        comparerOptions,

        // Handlers
        handleRowChange,
        handleKeywordChange,
        handleCategoryChange,
        handleAddRow,
        handleRemoveRow,
        onSubmitCreateTable,
        handleSaveValueTable,
        handleClose: onClose,
    }
}
