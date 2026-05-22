import { useState, useCallback, useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig } from '@/utils/apiClient'
import { toast } from '@/utils/toast'

import {
    useSaveRateTableBulk,
    useUpdateRateTableDependencySequence,
} from '../../hooks'
import type {
    SaveRateTableData,
    SaveRateTableDependencyData,
} from '../../types/RateTable/RateTableServices.types'
import type { RateTableFormProps } from '../../types/RateTable/RateTableStepper.types'
import {
    rateTableSidePanelSchema,
    type RateTableSidePanelFormData,
} from '../../schemas/rateTableSidePanel.schema'

import {
    createInitialDependency,
    createInitialFetch,
    INITIAL_FORM_DATA,
} from './rateTableDefaults'
import { STEPS } from './stepsConstant'

export function useRateTableSidePanel({
    onClose,
    editingRateTable,
    panelMode = 'add',
    source,
}: Pick<
    RateTableFormProps,
    'onClose' | 'editingRateTable' | 'panelMode' | 'source'
>) {
    const { t } = useTranslation()
    const saveRateTableBulkMutation = useSaveRateTableBulk()
    const updateSequenceMutation = useUpdateRateTableDependencySequence()
    const isEditMode = !!editingRateTable && panelMode !== 'copy'

    // Determine the initial step based on panelMode
    const isUploadMode = (mode: typeof panelMode) =>
        mode === 'upload' || mode === 'bulkReplace'

    const getInitialStep = (mode: typeof panelMode) => {
        if (mode === 'view' || isUploadMode(mode)) return 'upload-data'
        return STEPS[0].id
    }

    const getInitialVisitedSteps = (mode: typeof panelMode) => {
        if (mode === 'view' || isUploadMode(mode) || mode === 'edit')
            return STEPS.map((s) => s.id)
        return [STEPS[0].id]
    }

    const form = useForm<RateTableSidePanelFormData>({
        resolver: zodResolver(rateTableSidePanelSchema),
        defaultValues: { ...INITIAL_FORM_DATA },
    })

    const [currentStep, setCurrentStep] = useState(getInitialStep(panelMode))
    const ptPptMasterRateTableTypeUid = 'e105bed6-06e5-11f0-b721-57b9893627c8'
    const [savedRateTableId, setSavedRateTableId] = useState<
        number | string | null
    >(
        source === 'ptpptmaster'
            ? ptPptMasterRateTableTypeUid
            : (editingRateTable?.ratetableid ?? null)
    )
    const [step2RefreshKey, setStep2RefreshKey] = useState(0)
    const [step3RefreshKey, setStep3RefreshKey] = useState(0)
    const [visitedSteps, setVisitedSteps] = useState<string[]>(
        getInitialVisitedSteps(panelMode)
    )
    const [isDataPanelOpen, setIsDataPanelOpen] = useState(false)
    const [showViewRateTable, setShowViewRateTable] = useState(false)
    const [uploadDetailUid, setUploadDetailUid] = useState<string | null>(null)
    const [uploadOnly, setUploadOnly] = useState(isUploadMode(panelMode))
    const [viewMode, setViewMode] = useState<'stepper' | 'card'>(
        panelMode === 'edit' ? 'card' : 'stepper'
    )
    const [completedSteps, setCompletedSteps] = useState<string[]>([])

    // Populate form data and set initial step when panel opens or mode changes
    const updateFormDataAndStep = useCallback(() => {
        if (editingRateTable) {
            form.reset({
                ratetablename:
                    panelMode === 'copy'
                        ? `${editingRateTable.ratetablename || ''} (Copy)`
                        : editingRateTable.ratetablename || '',
                saveAsTemplate: editingRateTable.istemplate || false,
                maxMatch: editingRateTable.ismaxmatch || false,
                editableByUW: editingRateTable.editableby === 'UW',
                dependencies: [createInitialDependency()],
                fetchFields: [createInitialFetch()],
                templateMode:
                    panelMode === 'copy'
                        ? null
                        : editingRateTable.istemplate
                          ? 'sameAsTemplate'
                          : 'customize',
                selectedTemplateTypeUid: null,
            })
            setSavedRateTableId(
                panelMode === 'copy'
                    ? null
                    : (editingRateTable.ratetableid ?? null)
            )
        } else {
            form.reset({
                ...INITIAL_FORM_DATA,
                templateMode: null,
                selectedTemplateTypeUid: null,
            })
            setSavedRateTableId(null)
        }

        setCurrentStep(getInitialStep(panelMode))
        setVisitedSteps(getInitialVisitedSteps(panelMode))
        setUploadOnly(isUploadMode(panelMode))
        setViewMode(panelMode === 'edit' ? 'card' : 'stepper')
    }, [editingRateTable, panelMode])

    // Reset form and step when editingRateTable or panelMode changes
    useEffect(() => {
        updateFormDataAndStep()
    }, [editingRateTable, panelMode])

    // Jump directly to upload step
    const handleJumpToUpload = useCallback(
        (ratetabletypeuid: string, ratetabledetailuid?: string | null) => {
            setSavedRateTableId(ratetabletypeuid)
            if (ratetabledetailuid) setUploadDetailUid(ratetabledetailuid)
            setStep3RefreshKey((prev) => prev + 1)
            setVisitedSteps(STEPS.map((s) => s.id))
            setCurrentStep('upload-data')
            setUploadOnly(true)
        },
        []
    )

    // Steps visible in the StepIndicator
    const visibleSteps = useMemo(() => {
        const base = uploadOnly
            ? STEPS.filter((s) => s.id === 'upload-data')
            : STEPS
        return base.map((s) => ({
            ...s,
            isComplete: completedSteps.includes(s.id),
        }))
    }, [uploadOnly, completedSteps])

    // Ensure steps are marked as visited when navigating directly
    const updateVisitedSteps = useCallback(
        (stepId: string) => {
            setVisitedSteps((prev) => {
                if (!prev.includes(stepId)) return [...prev, stepId]
                return prev
            })
        },
        [currentStep]
    )

    useEffect(() => {
        updateVisitedSteps(currentStep)
    }, [currentStep])

    const currentIndex = STEPS.findIndex((s) => s.id === currentStep)
    const isLastStep = currentIndex === STEPS.length - 1

    const validateStep = useCallback(
        async (stepId: string): Promise<boolean> => {
            if (stepId === 'select-template') {
                return form.trigger('ratetablename')
            }
            return true
        },
        [form]
    )

    const handleNext = async () => {
        if (!(await validateStep(currentStep))) return
        if (currentIndex < STEPS.length - 1) {
            setCurrentStep(STEPS[currentIndex + 1].id)
        }
    }

    const buildSavePayload = () => {
        const formData = form.getValues()
        const rateType =
            source === 'ptpptmaster' ? 'ptpptmaster' : formData.ratetablename
        const isFromTemplate = !!formData.isFromBrowseTemplate
        const payload: SaveRateTableData = {
            ratetablename: formData.ratetablename,
            fromeffectivedate: new Date().toISOString(),
            ismaxmatch: formData.maxMatch,
            istemplate: formData.saveAsTemplate,
        }
        const editableby = formData.editableByUW ? 'UW' : null

        const fetchDeps: SaveRateTableDependencyData[] = formData.fetchFields
            .filter((data) => data.fieldName)
            .map((data) => ({
                keyword: data.fieldName,
                comparer: data.comparer || '',
                datatype: data.dataType,
                filterorfetch: 'FETCH' as const,
                validationratetype: rateType,
                inputorcustom: data.inputorcustom || 'INPUT',
                ismandatory: data.ismandatory ?? true,
                isnullable: data.isnullable ?? false,
                editableby,
                ...(isEditMode &&
                    !isFromTemplate && { ratetabledependencyuid: data.id }),
            }))

        const filterDeps: SaveRateTableDependencyData[] = formData.dependencies
            .filter((data) => data.fieldName)
            .map((data) => ({
                keyword: data.fieldName,
                comparer: data.conditionType,
                datatype: data.dataType,
                filterorfetch: 'FILTER' as const,
                validationratetype: rateType,
                inputorcustom:
                    data.category === 'input'
                        ? 'INPUT'
                        : data.category === 'custom'
                          ? 'CUSTOM'
                          : 'OUTPUT',
                ismandatory: data.requirement === 'mandatory',
                isnullable: data.isNullable,
                prioritysequence: data.prioritySequence,
                priorityscore: data.priorityScore,
                editableby,
                ...(isEditMode &&
                    !isFromTemplate && { ratetabledependencyuid: data.id }),
            }))

        const dependencies: SaveRateTableDependencyData[] = [
            ...fetchDeps,
            ...filterDeps,
        ]
        return { payload, dependencies, isFromTemplate }
    }

    const handleSaveAndContinue = async (forStepId?: string) => {
        const stepId = forStepId ?? currentStep
        const stepIndex = STEPS.findIndex((s) => s.id === stepId)
        const isLast = stepIndex === STEPS.length - 1

        if (!(await validateStep(stepId))) return
        if (isLast) return

        const { productid: configProductId } = getSelectedConfig()
        const productId = configProductId ?? null
        const formData = form.getValues()

        try {
            if (stepId === 'select-template') {
                if (
                    formData.templateMode === 'sameAsTemplate' &&
                    formData.selectedTemplateTypeUid
                ) {
                    setSavedRateTableId(formData.selectedTemplateTypeUid)
                    setStep2RefreshKey((prev) => prev + 1)
                    setStep3RefreshKey((prev) => prev + 1)
                    setCompletedSteps((prev) =>
                        prev.includes(stepId) ? prev : [...prev, stepId]
                    )
                    setVisitedSteps(STEPS.map((s) => s.id))
                    setCurrentStep('upload-data')
                    toast.success(
                        t(
                            'config.rateTables.toast.templateSelected',
                            'Template selected — proceed with upload'
                        )
                    )
                    return
                }

                const { payload, dependencies, isFromTemplate } =
                    buildSavePayload()
                const result = await saveRateTableBulkMutation.mutateAsync({
                    productId,
                    data:
                        isEditMode && !isFromTemplate
                            ? {
                                  ...payload,
                                  ratetableid: editingRateTable?.ratetableid,
                              }
                            : payload,
                    dependencies,
                })

                const newRateTableId =
                    source === 'ptpptmaster'
                        ? ptPptMasterRateTableTypeUid
                        : (result?.ratetabletypeuid ?? null)
                setSavedRateTableId(newRateTableId)
                setCompletedSteps((prev) =>
                    prev.includes(stepId) ? prev : [...prev, stepId]
                )
                setStep2RefreshKey((prev) => prev + 1)
                setCurrentStep(STEPS[stepIndex + 1].id)
                toast.success(
                    t(
                        'config.rateTables.toast.rateTableSaved',
                        'Rate table saved successfully'
                    )
                )
            } else if (stepId === 'sequence-fields') {
                const rtId = savedRateTableId ?? editingRateTable?.ratetableid
                if (!rtId) {
                    toast.error(
                        t(
                            'config.rateTables.toast.saveStep1First',
                            'Please save the rate table in Step 1 first.'
                        )
                    )
                    return
                }

                const { companycode } = getSelectedConfig()
                const sequenceOrder = formData.sequenceOrder

                if (!isEditMode || sequenceOrder?.length) {
                    const sequenceData = (sequenceOrder ?? []).map((item) => ({
                        fkratetabletypeuid: String(rtId),
                        ratetabledependencyuid: item.ratetabledependencyuid,
                        colindex: item.colindex,
                        companycode,
                    }))
                    await updateSequenceMutation.mutateAsync(sequenceData)
                }

                setCompletedSteps((prev) =>
                    prev.includes(stepId) ? prev : [...prev, stepId]
                )
                setStep3RefreshKey((prev) => prev + 1)
                setCurrentStep(STEPS[stepIndex + 1].id)
                toast.success(
                    t(
                        'config.rateTables.toast.sequenceUpdated',
                        'Sequence updated successfully'
                    )
                )
            }
        } catch (error) {
            console.error('Save failed:', error)
        }
    }

    const handleStepClick = async (stepId: string) => {
        const targetIndex = STEPS.findIndex((s) => s.id === stepId)

        if (targetIndex < currentIndex || visitedSteps.includes(stepId)) {
            if (stepId === 'upload-data') {
                setStep3RefreshKey((prev) => prev + 1)
                setShowViewRateTable(false)
            }
            setCurrentStep(stepId)
        } else if (targetIndex === currentIndex + 1) {
            await handleNext()
        }
    }

    const rateTableId = savedRateTableId ?? editingRateTable?.ratetableid

    const handleClose = () => {
        setCurrentStep(STEPS[0].id)
        setVisitedSteps([STEPS[0].id])
        form.reset({ ...INITIAL_FORM_DATA })
        setSavedRateTableId(
            source === 'ptpptmaster' ? ptPptMasterRateTableTypeUid : null
        )
        setStep2RefreshKey(0)
        setStep3RefreshKey(0)
        setIsDataPanelOpen(false)
        setShowViewRateTable(false)
        setUploadDetailUid(null)
        setCompletedSteps([])
        setUploadOnly(false)
        setViewMode('stepper')
        onClose()
    }

    const isSaving =
        saveRateTableBulkMutation.isPending || updateSequenceMutation.isPending

    return {
        t,
        form,
        isEditMode,
        currentStep,
        savedRateTableId,
        step2RefreshKey,
        step3RefreshKey,
        visitedSteps,
        isDataPanelOpen,
        setIsDataPanelOpen,
        showViewRateTable,
        setShowViewRateTable,
        uploadDetailUid,
        setUploadDetailUid,
        uploadOnly,
        viewMode,
        setViewMode,
        visibleSteps,
        currentIndex,
        isLastStep,
        isSaving,
        rateTableId,
        handleNext,
        handleSaveAndContinue,
        handleStepClick,
        handleJumpToUpload,
        handleClose,
    }
}
