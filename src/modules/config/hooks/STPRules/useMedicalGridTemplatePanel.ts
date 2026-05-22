import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

import { stpRulesService } from '../../services/STPRules/stpRulesService'

// ============================================================================
// Steps
// ============================================================================

const STEPS = [
    { id: 'parameter-set', label: 'Parameter Set' },
    { id: 'medical-grid', label: 'Medical Grid' },
] as const

type StepId = (typeof STEPS)[number]['id']

// ============================================================================
// Hook
// ============================================================================

export function useMedicalGridTemplatePanel(
    isOpen: boolean,
    onClose: () => void,
    lob: string,
    templateuid?: string | null,
    editData?: {
        medicalgriduid: string
        medicalparametersetuid: string
        medicalparametersetgridmappinguid: string
    } | null,
    forceEditMode?: boolean
) {
    const { t } = useTranslation()

    // ============ MODE ============
    const isEditMode = !!editData || !!forceEditMode
    const [viewMode, setViewMode] = useState<'stepper' | 'card'>(
        isEditMode ? 'card' : 'stepper'
    )

    // ============ STEP STATE ============
    const [currentStep, setCurrentStep] = useState<StepId>('parameter-set')
    const [visitedSteps, setVisitedSteps] = useState<string[]>([
        'parameter-set',
    ])

    // ============ SELECTION STATE ============
    const [selectedParameterSetUid, setSelectedParameterSetUid] = useState<
        string | null
    >(null)
    const [selectedMedicalGridUid, setSelectedMedicalGridUid] = useState<
        string | null
    >(null)

    // ============ SEARCH STATE ============
    const [parameterSetSearch, setParameterSetSearch] = useState('')
    const [medicalGridSearch, setMedicalGridSearch] = useState('')

    // ============ RESET ON OPEN ============
    useEffect(() => {
        if (!isOpen) return
        setParameterSetSearch('')
        setMedicalGridSearch('')

        if (editData) {
            setViewMode('card')
            setSelectedParameterSetUid(editData.medicalparametersetuid)
            setSelectedMedicalGridUid(editData.medicalgriduid)
            setCurrentStep('parameter-set')
            setVisitedSteps(['parameter-set', 'medical-grid'])
        } else {
            setViewMode(forceEditMode ? 'card' : 'stepper')
            setCurrentStep('parameter-set')
            setVisitedSteps(
                forceEditMode
                    ? ['parameter-set', 'medical-grid']
                    : ['parameter-set']
            )
            setSelectedParameterSetUid(null)
            setSelectedMedicalGridUid(null)
        }
    }, [isOpen, editData, forceEditMode])

    // ============ DATA FETCHING ============

    const { data: parameterSets = [], isLoading: isLoadingParameterSets } =
        useQuery({
            queryKey: [
                ...queryKeys.configStpRules.all,
                'templatePanel',
                'parameterSets',
                lob,
            ] as const,
            queryFn: () => stpRulesService.getTemplateParameterSets(lob),
            ...CACHE_TIMES.STATIC,
            enabled: isOpen,
        })

    const { data: medicalGrids = [], isLoading: isLoadingMedicalGrids } =
        useQuery({
            queryKey: [
                ...queryKeys.configStpRules.all,
                'templatePanel',
                'medicalGridLists',
                lob,
            ] as const,
            queryFn: () => stpRulesService.getTemplateMedicalGridLists(lob),
            ...CACHE_TIMES.STATIC,
            enabled: isOpen,
        })

    // ============ FILTERED DATA ============
    const filteredParameterSets = useMemo(() => {
        if (!parameterSetSearch.trim()) return parameterSets
        const term = parameterSetSearch.toLowerCase()
        return parameterSets.filter(
            (ps) =>
                ps.medicalparametercode.toLowerCase().includes(term) ||
                ps.medicalparameterdescription?.toLowerCase().includes(term)
        )
    }, [parameterSets, parameterSetSearch])

    const filteredMedicalGrids = useMemo(() => {
        if (!medicalGridSearch.trim()) return medicalGrids
        const term = medicalGridSearch.toLowerCase()
        return medicalGrids.filter(
            (g) =>
                g.medicalgridcode.toLowerCase().includes(term) ||
                g.medicalgriddescription?.toLowerCase().includes(term)
        )
    }, [medicalGrids, medicalGridSearch])

    // ============ STEP CONFIG ============
    const steps = useMemo(
        () =>
            STEPS.map((s, idx) => {
                const currentIdx = STEPS.findIndex(
                    (st) => st.id === currentStep
                )
                return {
                    ...s,
                    isComplete: idx < currentIdx,
                }
            }),
        [currentStep]
    )

    // ============ NAVIGATION ============
    const canContinue = useMemo(() => {
        switch (currentStep) {
            case 'parameter-set':
                return selectedParameterSetUid !== null
            case 'medical-grid':
                return selectedMedicalGridUid !== null
            default:
                return false
        }
    }, [currentStep, selectedParameterSetUid, selectedMedicalGridUid])

    const handleNextStep = useCallback(() => {
        const currentIdx = STEPS.findIndex((s) => s.id === currentStep)
        if (currentIdx < STEPS.length - 1) {
            const nextStep = STEPS[currentIdx + 1].id
            setVisitedSteps((prev) =>
                prev.includes(nextStep) ? prev : [...prev, nextStep]
            )
            setCurrentStep(nextStep)
        }
    }, [currentStep])

    const handleStepClick = useCallback(
        (stepId: string) => {
            if (visitedSteps.includes(stepId)) {
                setCurrentStep(stepId as StepId)
            }
        },
        [visitedSteps]
    )

    // ============ SELECTION HANDLERS ============
    const handleSelectParameterSet = useCallback((uid: string) => {
        setSelectedParameterSetUid(uid)
    }, [])

    const handleSelectMedicalGrid = useCallback((uid: string) => {
        setSelectedMedicalGridUid(uid)
    }, [])

    // ============ SAVE ============
    const [isSavingState, setIsSavingState] = useState(false)

    const handleSave = useCallback(async () => {
        if (!selectedParameterSetUid || !selectedMedicalGridUid) return
        if (isSavingState) return
        setIsSavingState(true)
        try {
            await stpRulesService.saveTemplateMedicalGridMapping(
                selectedParameterSetUid,
                selectedMedicalGridUid,
                lob,
                templateuid || null,
                isEditMode,
                editData?.medicalparametersetgridmappinguid || null
            )
            toast.success(
                t(
                    'config.stp.template.mappingSavedSuccess',
                    'Mapping saved successfully'
                )
            )
            onClose()
        } catch {
            toast.error(
                t(
                    'config.stp.template.mappingSaveError',
                    'Failed to save mapping'
                )
            )
        } finally {
            setIsSavingState(false)
        }
    }, [
        selectedParameterSetUid,
        selectedMedicalGridUid,
        lob,
        templateuid,
        isEditMode,
        editData,
        isSavingState,
        onClose,
        t,
    ])

    // ============ CLOSE ============
    const handleClose = useCallback(() => {
        onClose()
    }, [onClose])

    const isLastStep = currentStep === 'medical-grid'
    const isSaving = isSavingState

    return {
        // Steps
        steps,
        currentStep,
        visitedSteps,
        canContinue,
        isLastStep,
        handleNextStep,
        handleStepClick,

        // Parameter Sets
        filteredParameterSets,
        isLoadingParameterSets,
        selectedParameterSetUid,
        handleSelectParameterSet,
        parameterSetSearch,
        setParameterSetSearch,

        // Medical Grids
        filteredMedicalGrids,
        isLoadingMedicalGrids,
        selectedMedicalGridUid,
        handleSelectMedicalGrid,
        medicalGridSearch,
        setMedicalGridSearch,

        // Mode
        isEditMode,
        viewMode,
        setViewMode,

        // Actions
        handleSave,
        handleClose,
        isSaving,
    }
}
