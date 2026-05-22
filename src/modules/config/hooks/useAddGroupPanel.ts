import { useCallback, useMemo, useState } from 'react'

import type { SelectOption } from '@/components/ui/form-inputs/Select'
import { useTranslation } from '@/context/LanguageContext'
import {
    useFormulasForGroupPanel,
    useSaveFormula,
    formulaQueryKeys,
} from '@/modules/config/hooks/useFormulas'
import {
    useMultipleFieldValueCodeOptions,
    buildFieldValueCodeSelectOptions,
} from '@/modules/config/hooks/useKeywords'
import type {
    IGetAllFormulaParams,
    ICalculationFormula,
    IVariesOnItem,
    FormulaTabKey,
    IFormulaRow,
    AddGroupStepId,
} from '@/modules/config/types'
import { getSelectedConfig } from '@/store/authStore'
import { buildFieldsToMatch } from '@/modules/config/utils/buildFieldsToMatch'
import toast from '@/utils/toast'
import { useQueryClient } from '@tanstack/react-query'

export type { IFormulaRow, AddGroupStepId } from '@/modules/config/types'

// ============================================================================
// Constants
// ============================================================================

const ADD_GROUP_FIELD_VALUE_CODES = ['RTKD']

const DEFAULT_VARIES_ON: IVariesOnItem = {
    keyword: '',
    direction: 'Straight',
    zeroise: false,
}

// ============================================================================
// Hook
// ============================================================================

export function useAddGroupPanel(
    _apiParams: IGetAllFormulaParams,
    isOpen: boolean,
    onClose: () => void,
    activeTab: FormulaTabKey = 'generic'
) {
    const { t } = useTranslation()
    const config = getSelectedConfig()
    const queryClient = useQueryClient()

    // ── Step navigation ──
    const [currentStep, setCurrentStep] = useState<AddGroupStepId>('varies-on')
    const [visitedSteps, setVisitedSteps] = useState<string[]>(['varies-on'])

    // ── Step 1: VariesOn state ──
    const [variesOnItems, setVariesOnItems] = useState<IVariesOnItem[]>([
        { ...DEFAULT_VARIES_ON },
    ])

    // ── Step 2: Formula selection state ──
    const [selectedFormulaIds, setSelectedFormulaIds] = useState<Set<string>>(
        new Set()
    )

    // ── Build filter from config for RTKD VariesOn keyword dropdown ──
    const masterFilter = useMemo(
        () => ({
            productid: config.productid ?? '',
            fieldsToMatch: null,
            riderid: config.riderid != null ? String(config.riderid) : null,
            lob: config.lob ?? '',
            transactioncode: config.transactioncode ?? '',
            calcstep: config.calcstep ?? '',
            sublob: config.sublob ?? '',
            prodtype: config.prodtype ?? 'PRODUCT',
            companycode: config.companycode,
            versionid: config.versionid ?? '1',
            keywordsection: null,
            keywordgroupid: null,
            isdependacy: false,
            keyword: null,
        }),
        [config]
    )

    const { data: masterOptions = {} } = useMultipleFieldValueCodeOptions(
        ADD_GROUP_FIELD_VALUE_CODES,
        masterFilter
    )

    const variesOnKeywordOptions = useMemo<SelectOption[]>(
        () =>
            buildFieldValueCodeSelectOptions(
                masterOptions['RTKD'] ?? [],
                'keyword',
                'keyword'
            ),
        [masterOptions]
    )

    // ── Fetch all formulas via GetAllFormula (reads config internally) ──
    const { data: tabbedData, isLoading: isLoadingFormulas } =
        useFormulasForGroupPanel(isOpen && !!config.productid, {
            withrefformula: false,
            isformuladata: false,
        })
    // Flatten formulas, filter by iseditable === true and dependentarray is null/empty
    const formulaRows = useMemo<IFormulaRow[]>(() => {
        if (!tabbedData) return []

        // With isformuladata=false, API returns a flat array of formulas
        const allFormulas: ICalculationFormula[] = Array.isArray(tabbedData)
            ? (tabbedData as unknown as ICalculationFormula[])
            : []

        return allFormulas
            .filter((f) => {
                if (!f.calculationformulaid || f.isdeleted) return false
                // Only show editable formulas
                if (f.iseditable === false) return false
                // Show formula only if dependentarray is null/undefined/empty
                const dep = f.dependentarray
                return (
                    dep === null ||
                    dep === undefined ||
                    dep === '' ||
                    dep === 'null'
                )
            })
            .map((f) => ({
                id: f.calculationformulaid,
                keyword: f.formulakeyword,
                formula: f.formulasetup || '',
            }))
    }, [tabbedData])

    // Total formula count = count of formulas shown in table (dependentarray is null)
    const totalFormulaCount = formulaRows.length

    // ── Save mutation ──
    const saveFormula = useSaveFormula()
    const isSaving = saveFormula.isPending

    // ── Step definitions ──
    const steps = useMemo(
        () => [
            {
                id: 'varies-on' as const,
                label: t('config.formula.variesOn', 'Varies On'),
                isComplete: currentStep === 'select-formulas',
            },
            {
                id: 'select-formulas' as const,
                label: t('config.formula.selectFormulas', 'Select Formulas'),
            },
        ],
        [t, currentStep]
    )

    // ── Handlers ──
    const handleStepClick = useCallback((stepId: string) => {
        setCurrentStep(stepId as AddGroupStepId)
        setVisitedSteps((prev) =>
            prev.includes(stepId) ? prev : [...prev, stepId]
        )
    }, [])

    const handleNext = useCallback(() => {
        if (currentStep === 'varies-on') {
            setCurrentStep('select-formulas')
            setVisitedSteps((prev) =>
                prev.includes('select-formulas')
                    ? prev
                    : [...prev, 'select-formulas']
            )
        }
    }, [currentStep])

    const handleBack = useCallback(() => {
        if (currentStep === 'select-formulas') {
            setCurrentStep('varies-on')
        }
    }, [currentStep])

    const handleToggleFormula = useCallback((id: string) => {
        setSelectedFormulaIds((prev) => {
            const next = new Set(prev)
            if (next.has(id)) {
                next.delete(id)
            } else {
                next.add(id)
            }
            return next
        })
    }, [])

    const handleToggleAll = useCallback(
        (checked: boolean) => {
            if (checked) {
                setSelectedFormulaIds(new Set(formulaRows.map((r) => r.id)))
            } else {
                setSelectedFormulaIds(new Set())
            }
        },
        [formulaRows]
    )

    // ── Save: calls SaveFormula API with selected formulas + variesOn ──
    const handleSave = useCallback(async () => {
        const filledVariesOn = variesOnItems.filter((i) => i.keyword)
        const selectedFormulas = formulaRows.filter((r) =>
            selectedFormulaIds.has(r.id)
        )

        if (selectedFormulas.length === 0) {
            toast.error(
                t(
                    'config.formula.selectAtLeastOneFormula',
                    'Please select at least one formula'
                )
            )
            return
        }

        if (filledVariesOn.length === 0) {
            toast.error(
                t(
                    'config.formula.selectAtLeastOneVariesOn',
                    'Please add at least one varies on keyword'
                )
            )
            return
        }

        try {
            // Build dependentarray JSON from step-1 variesOn
            const varieson = filledVariesOn.map((item) => ({
                keyword: item.keyword,
                isreverse: item.direction === 'Reverse',
                initiateformula: item.zeroise,
            }))
            const dependentarrayValue = JSON.stringify({ varieson })

            // Each selected formula gets the same dependentarray + iseditable
            const formulalist = selectedFormulas.map((f) => ({
                calculationformulaid: f.id,
                dependentarray: dependentarrayValue,
                iseditable: true,
            }))

            const payload = {
                productid: String(config.productid ?? ''),
                lob: config.lob ?? '',
                sublob: config.sublob ?? '',
                transactioncode: config.transactioncode ?? '',
                calcstep: config.calcstep ?? '',
                companycode: config.companycode,
                regcode: config.regcode,
                prodtype: config.prodtype ?? 'PRODUCT',
                riderid: config.riderid ?? null,
                versionid: config.versionid ?? '1',
                fieldsToMatch: buildFieldsToMatch(),
                withrefformula: false,
                formulalist,
                param: {
                    saveRequest: formulalist,
                },
            }

            await saveFormula.mutateAsync(payload as never)

            // Refresh both the group-panel list and the main formula list
            queryClient.invalidateQueries({
                queryKey: formulaQueryKeys.all,
            })

            toast.success(
                t(
                    'config.formula.groupAdded',
                    'Formula group added successfully'
                )
            )
            handleReset()
            onClose()
        } catch (error: unknown) {
            const message =
                error instanceof Error
                    ? error.message
                    : t('common.somethingWentWrong', 'Something went wrong')
            toast.error(
                `${t('config.formula.failedToSaveGroup', 'Failed to save group')}: ${message}`
            )
        }
    }, [
        variesOnItems,
        formulaRows,
        selectedFormulaIds,
        config,
        saveFormula,
        queryClient,
        t,
        onClose,
    ])

    const handleReset = useCallback(() => {
        setCurrentStep('varies-on')
        setVisitedSteps(['varies-on'])
        setVariesOnItems([{ ...DEFAULT_VARIES_ON }])
        setSelectedFormulaIds(new Set())
    }, [])

    return {
        steps,
        currentStep,
        visitedSteps,
        handleStepClick,
        handleNext,
        handleBack,
        variesOnItems,
        setVariesOnItems,
        variesOnKeywordOptions,
        formulaRows,
        selectedFormulaIds,
        handleToggleFormula,
        handleToggleAll,
        isLoadingFormulas,
        totalFormulaCount,
        handleSave,
        isSaving,
        handleReset,
        t,
    }
}
