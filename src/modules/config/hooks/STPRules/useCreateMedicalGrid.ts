import { useCallback, useEffect, useMemo, useState } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { getSelectedConfig } from '@/utils/apiClient'
import { exportFile } from '@/utils/exportUtils'
import { fileToBase64 } from '@/services/bulkUploadService'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

import {
    medicalGridSchema,
    type MedicalGridFormData,
} from '../../schemas/medicalGrid.schema'
import type {
    IMedicalGrid,
    MedicalGridStep,
    IMedicalRow,
} from '../../types/STPRules/medicalGrid.types'
import type { UploadValidationPhase } from '../../types/RateTable/RateTableServices.types'
import {
    useSaveMedicalGridAndDependencies,
    useDownloadMedicalGridTemplate,
    useValidateMedicalGridFile,
    useCheckMedicalGridUploadStatus,
    useSaveMedicalGridFile,
    useMedicalGridKeywords,
    useMedicalGridComparerOptions,
    useMedicalTestOptions,
} from './useMedicalGrid'

// ============ Row Factories ============

let paramInputCounter = 0
const createEmptyParamInput = () => ({
    id: `pi-${++paramInputCounter}`,
    from: '',
    to: '',
})

let medicalRowCounter = 0
const createEmptyMedicalRow = (): IMedicalRow => ({
    id: `med-${++medicalRowCounter}`,
    value: '',
    selectedValues: [],
})

// ============ Form defaults ============

const DEFAULT_VALUES: MedicalGridFormData = {
    gridCode: '',
    gridDescription: '',
    param1: { keyword: '', comparer: '', inputs: [createEmptyParamInput()] },
    param2: { keyword: '', comparer: '', inputs: [createEmptyParamInput()] },
}

// ============ Hook ============

export function useCreateMedicalGrid(
    lob: string,
    isOpen: boolean,
    onClose: () => void,
    editingGrid?: IMedicalGrid | null
) {
    const { t } = useTranslation()
    const isEditMode = !!editingGrid

    // ============ Form (Zod + RHF) ============
    const form = useForm<MedicalGridFormData>({
        resolver: zodResolver(medicalGridSchema),
        defaultValues: DEFAULT_VALUES,
    })

    // ============ Field arrays for param inputs ============
    const param1Inputs = useFieldArray({
        control: form.control,
        name: 'param1.inputs',
    })
    const param2Inputs = useFieldArray({
        control: form.control,
        name: 'param2.inputs',
    })

    // ============ Step Navigation ============
    const [activeStep, setActiveStep] = useState<MedicalGridStep>('define')
    const [savedGridUid, setSavedGridUid] = useState<string | null>(null)

    // ============ Medicals rows (non-RHF) ============
    const [medicalRows, setMedicalRows] = useState<IMedicalRow[]>([
        createEmptyMedicalRow(),
    ])

    // ============ Upload State ============
    const [selectedFile, setSelectedFile] = useState<File | null>(null)
    const [isDragging, setIsDragging] = useState(false)
    const [uploadPhase, setUploadPhase] =
        useState<UploadValidationPhase>('idle')
    const [batchId, setBatchId] = useState<string | null>(null)
    const [fileBase64, setFileBase64] = useState<string | null>(null)

    // ============ Mutations ============
    const saveMutation = useSaveMedicalGridAndDependencies(lob)
    const downloadMutation = useDownloadMedicalGridTemplate()
    const validateMutation = useValidateMedicalGridFile()
    const checkStatusMutation = useCheckMedicalGridUploadStatus()
    const saveFileMutation = useSaveMedicalGridFile()

    // ============ Masters (medical grid specific) ============
    const { data: keywordMasters = [] } = useMedicalGridKeywords(lob, isOpen)
    const { data: comparerMasters = [] } = useMedicalGridComparerOptions(isOpen)
    const { data: medicalTestMasters = [] } = useMedicalTestOptions(isOpen)

    const keywordOptions = useMemo(
        () =>
            keywordMasters.map((item) => ({
                value: item.keyword,
                label: item.keywordcaption || item.keyword,
            })),
        [keywordMasters]
    )

    const comparerOptions = useMemo(
        () =>
            comparerMasters.map((item) => ({
                value: String(item.keywordvalue ?? ''),
                label: String(item.keyworddisplay ?? item.keywordvalue ?? ''),
            })),
        [comparerMasters]
    )

    const medicalSelectOptions = useMemo(() => {
        const allOptions: { value: string; label: string }[] = []
        for (const master of medicalTestMasters) {
            const opts = master.validoptions || []
            for (const o of opts) {
                allOptions.push({
                    value: String(o.keywordvalue ?? ''),
                    label: String(o.keyworddisplay ?? o.keywordvalue ?? ''),
                })
            }
        }
        return allOptions
    }, [medicalTestMasters])

    // ============ Reset / pre-fill on open ============
    useEffect(() => {
        if (isOpen) {
            if (editingGrid) {
                const deps = editingGrid.dependencies || []

                const buildParamData = (dep: (typeof deps)[0] | undefined) => {
                    if (!dep)
                        return {
                            keyword: '',
                            comparer: '',
                            inputs: [createEmptyParamInput()],
                        }

                    const kw = dep.dependencykeyword
                    const kwLower = kw.toLowerCase()
                    const metadata = dep.metadata || []

                    let inputs = [createEmptyParamInput()]
                    if (metadata.length > 0) {
                        inputs = metadata.map((meta) => {
                            let fromVal = ''
                            let toVal = ''
                            for (const key of Object.keys(meta)) {
                                const keyLower = key.toLowerCase()
                                if (keyLower === `from${kwLower}`) {
                                    fromVal = String(meta[key] ?? '')
                                } else if (keyLower === `to${kwLower}`) {
                                    toVal = String(meta[key] ?? '')
                                } else if (keyLower === kwLower) {
                                    fromVal = String(meta[key] ?? '')
                                }
                            }
                            return {
                                id: `pi-${++paramInputCounter}`,
                                from: fromVal,
                                to: toVal,
                            }
                        })
                    }

                    return {
                        keyword: kw || '',
                        comparer: dep.comparer || '',
                        inputs,
                    }
                }

                form.reset({
                    gridCode: editingGrid.medicalgridcode || '',
                    gridDescription: editingGrid.medicalgriddescription || '',
                    param1: buildParamData(deps[0]),
                    param2: buildParamData(deps[1]),
                })
                setSavedGridUid(editingGrid.medicalgriduid)
                setActiveStep('define')

                // Bind medicaltests
                const tests = editingGrid.medicaltests || []
                if (tests.length > 0) {
                    setMedicalRows(
                        tests.map((test) => ({
                            id: `med-${++medicalRowCounter}`,
                            value: test.groupcode || '',
                            selectedValues: test.testcode
                                ? test.testcode
                                      .split(',')
                                      .map((s) => s.trim())
                                      .filter(Boolean)
                                : [],
                        }))
                    )
                } else {
                    setMedicalRows([createEmptyMedicalRow()])
                }
            } else {
                form.reset(DEFAULT_VALUES)
                setSavedGridUid(null)
                setActiveStep('define')
                setMedicalRows([createEmptyMedicalRow()])
            }
            setSelectedFile(null)
            setUploadPhase('idle')
            setBatchId(null)
            setFileBase64(null)
        }
    }, [isOpen, form, editingGrid])

    // ============ Param input add/remove (via useFieldArray) ============
    const handleAddParamInput = useCallback(
        (paramIndex: 0 | 1) => {
            const fieldArray = paramIndex === 0 ? param1Inputs : param2Inputs
            fieldArray.append(createEmptyParamInput())
        },
        [param1Inputs, param2Inputs]
    )

    const handleRemoveParamInput = useCallback(
        (paramIndex: 0 | 1, rowIndex: number) => {
            const fieldArray = paramIndex === 0 ? param1Inputs : param2Inputs
            if (fieldArray.fields.length > 1) {
                fieldArray.remove(rowIndex)
            } else {
                // Last row — clear values instead of removing
                fieldArray.update(0, createEmptyParamInput())
            }
        },
        [param1Inputs, param2Inputs]
    )

    // ============ Medical row handlers (non-RHF) ============
    const handleMedicalRowChange = useCallback(
        (
            id: string,
            field: 'value' | 'selectedValues',
            value: string | string[]
        ) => {
            setMedicalRows((prev) =>
                prev.map((row) =>
                    row.id === id ? { ...row, [field]: value } : row
                )
            )
        },
        []
    )

    const handleAddMedicalRow = useCallback(() => {
        setMedicalRows((prev) => [...prev, createEmptyMedicalRow()])
    }, [])

    const handleRemoveMedicalRow = useCallback((id: string) => {
        setMedicalRows((prev) =>
            prev.length > 1 ? prev.filter((r) => r.id !== id) : prev
        )
    }, [])

    // ============ Build Save Payload ============
    const buildSavePayload = useCallback(
        (data: MedicalGridFormData) => {
            const config = getSelectedConfig()

            const buildDepData = (param: MedicalGridFormData['param1']) => {
                const kwLower = param.keyword.toLowerCase()
                const isRange = param.comparer === 'BET'

                return {
                    comparer: param.comparer,
                    dependencykeyword: param.keyword,
                    datatype: 'String',
                    data: param.inputs.map((input) => {
                        const metaObj: Record<string, string> = {}
                        if (isRange) {
                            metaObj[`from${kwLower}`] = input.from
                            metaObj[`to${kwLower}`] = input.to
                        } else {
                            metaObj[kwLower] = input.from
                        }
                        return {
                            metadata: JSON.stringify([metaObj]),
                        }
                    }),
                }
            }

            const dependencies = [data.param1, data.param2]
                .filter((p) => p.keyword)
                .map((p) => buildDepData(p))

            const tests = medicalRows
                .filter((r) => r.value || r.selectedValues.length > 0)
                .map((r) => ({
                    groupcode: r.value,
                    testcode: r.selectedValues.join(','),
                }))

            return {
                grid: {
                    medicalgriduid: editingGrid?.medicalgriduid || null,
                    medicalgridcode: data.gridCode,
                    medicalgriddescription: data.gridDescription,
                    companycode: config.companycode,
                    lob,
                },
                dependencies,
                tests,
            }
        },
        [lob, editingGrid, medicalRows]
    )

    // ============ Save Grid ============
    const handleSaveGrid = useCallback(
        async (data: MedicalGridFormData) => {
            try {
                const payload = buildSavePayload(data)
                const uid = await saveMutation.mutateAsync(payload)
                const gridUid = uid || editingGrid?.medicalgriduid || null
                setSavedGridUid(gridUid)
                return gridUid
            } catch {
                return null
            }
        },
        [buildSavePayload, saveMutation, editingGrid]
    )

    // ============ Save & Download Format ============
    const handleSaveAndDownload = useCallback(
        async (data: MedicalGridFormData) => {
            const gridUid = await handleSaveGrid(data)
            if (!gridUid) return

            try {
                const base64Data = await downloadMutation.mutateAsync({
                    lob,
                    typeuid: gridUid,
                })
                if (base64Data) {
                    exportFile(
                        base64Data,
                        `${data.gridCode || 'medical_grid'}.xlsx`
                    )
                    toast.success(
                        t(
                            'config.stp.toast.templateDownloaded',
                            'Template downloaded successfully'
                        )
                    )
                    setActiveStep('upload')
                }
            } catch {
                // Error handled by mutation onError
            }
        },
        [handleSaveGrid, downloadMutation, lob]
    )

    const onSubmitSaveAndDownload = form.handleSubmit(handleSaveAndDownload)

    // ============ Next (just change step) ============
    const handleNext = useCallback(() => {
        setActiveStep('upload')
    }, [])

    const onSubmitNext = form.handleSubmit(handleNext)

    // ============ File Upload handlers ============
    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(true)
    }, [])

    const handleDragLeave = useCallback(() => {
        setIsDragging(false)
    }, [])

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)
        const file = e.dataTransfer?.files[0]
        if (
            file &&
            (file.name.endsWith('.xlsx') ||
                file.name.endsWith('.csv') ||
                file.name.endsWith('.xls'))
        ) {
            setSelectedFile(file)
        }
    }, [])

    const handleFileChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0]
            if (file) {
                setSelectedFile(file)
            }
        },
        []
    )

    // ============ Upload & Validate ============
    const handleUploadAndValidate = useCallback(async () => {
        if (!selectedFile || !savedGridUid) return

        try {
            setUploadPhase('uploading')
            const base64 = await fileToBase64(selectedFile)
            setFileBase64(base64)

            const returnedBatchId = await validateMutation.mutateAsync({
                typeuid: savedGridUid,
                fileBase64: base64,
                fileName: selectedFile.name,
            })

            setBatchId(returnedBatchId)
            setUploadPhase('validating')
            toast.success(
                t(
                    'config.stp.toast.fileUploaded',
                    'File uploaded. Click Validate to check results.'
                )
            )
        } catch {
            setUploadPhase('error')
            toast.error(
                t(
                    'config.stp.toast.fileUploadFailed',
                    'File upload failed. Please try again.'
                )
            )
        }
    }, [selectedFile, savedGridUid, validateMutation])

    // ============ Check Status ============
    const handleCheckStatus = useCallback(async () => {
        if (!batchId) return

        try {
            setUploadPhase('checking')
            const statusResponse =
                await checkStatusMutation.mutateAsync(batchId)

            const statusLower = (statusResponse.status || '')
                .toLowerCase()
                .replace(/\s+/g, '')
            const isProcessing =
                statusLower.includes('inprocess') ||
                statusLower.includes('inprogress') ||
                statusLower.includes('processing')

            if (isProcessing) {
                setUploadPhase('validating')
                toast.info(
                    t(
                        'config.stp.toast.fileProcessing',
                        'File is being processed. Click Validate again in a moment.'
                    )
                )
            } else {
                setUploadPhase('stats')
                toast.success(
                    statusResponse.status ||
                        t(
                            'config.stp.toast.validationComplete',
                            'Validation complete'
                        )
                )
            }
        } catch {
            setUploadPhase('error')
            toast.error(
                t(
                    'config.stp.toast.statusCheckFailed',
                    'Status check failed. Please try again.'
                )
            )
        }
    }, [batchId, checkStatusMutation])

    // ============ Save File (Uploadfile) ============
    const handleSaveFile = useCallback(async () => {
        if (!fileBase64 || !selectedFile || !savedGridUid) return

        try {
            await saveFileMutation.mutateAsync({
                typeuid: savedGridUid,
                fileBase64,
                fileName: selectedFile.name,
            })
            setUploadPhase('saved')
            toast.success(
                t(
                    'config.stp.toast.dataSaved',
                    'Medical grid data saved successfully.'
                )
            )
        } catch {
            toast.error(
                t(
                    'config.stp.toast.saveFailed',
                    'Failed to save. Please try again.'
                )
            )
        }
    }, [fileBase64, selectedFile, savedGridUid, saveFileMutation])

    // ============ Reupload ============
    const handleReupload = useCallback(() => {
        setSelectedFile(null)
        setBatchId(null)
        setFileBase64(null)
        setUploadPhase('idle')
    }, [])

    const formatFileSize = useCallback((bytes: number) => {
        if (bytes === 0) return '0 Bytes'
        const k = 1024
        const sizes = ['Bytes', 'KB', 'MB', 'GB']
        const i = Math.floor(Math.log(bytes) / Math.log(k))
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    }, [])

    return {
        // Form
        form,
        isEditMode,
        isSaving: saveMutation.isPending,

        // Field arrays
        param1Inputs,
        param2Inputs,

        // Step navigation
        activeStep,
        setActiveStep,
        savedGridUid,

        // Param input handlers
        handleAddParamInput,
        handleRemoveParamInput,

        // Medicals
        medicalRows,
        handleMedicalRowChange,
        handleAddMedicalRow,
        handleRemoveMedicalRow,
        // Options
        keywordOptions,
        comparerOptions,
        medicalSelectOptions,

        // Step 1 actions
        onSubmitSaveAndDownload,
        onSubmitNext,
        isTemplateDownloading: downloadMutation.isPending,

        // Step 2: File upload + validate flow
        selectedFile,
        isDragging,
        uploadPhase,
        handleDragOver,
        handleDragLeave,
        handleDrop,
        handleFileChange,
        handleUploadAndValidate,
        handleCheckStatus,
        handleSaveFile,
        handleReupload,
        formatFileSize,
        isSavingFile: saveFileMutation.isPending,

        // Close
        handleClose: onClose,
    }
}
