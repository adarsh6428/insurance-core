import { useCallback, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '@/lib/queryClient'
import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'

import type { ApiResponse } from '../../types'
import type { IKeywordValueItem } from '../../types/UW/uwRates.types'
import type {
    IMappingProductOption,
    IMappingTransactionOption,
    IMappingSummary,
    IRawProduct,
    IRawTransactionMaster,
    ISTPMappingRuleSet,
} from '../../types/STPRules/stpRuleDetail.types'
import { stpRulesService } from '../../services/STPRules/stpRulesService'

// ============================================================================
// Steps
// ============================================================================

const STEPS = [
    { id: 'sub-lob', label: 'Sub LOB' },
    { id: 'products', label: 'Products' },
    { id: 'rule-set', label: 'Rule Set' },
    { id: 'transactions', label: 'Transactions' },
] as const

type StepId = (typeof STEPS)[number]['id']

// ============================================================================
// Hook
// ============================================================================

export function useNewMappingPanel(
    isOpen: boolean,
    onClose: () => void,
    lob: string,
    editingItem?: ISTPMappingRuleSet | null,
    templateuid?: string | null,
    forceEditMode?: boolean
) {
    // ============ STEP STATE ============
    const [currentStep, setCurrentStep] = useState<StepId>('sub-lob')
    const [visitedSteps, setVisitedSteps] = useState<string[]>(['sub-lob'])

    // ============ SELECTION STATE ============
    const [selectedSubLob, setSelectedSubLob] = useState<string | null>(null)
    const [selectedProductId, setSelectedProductId] = useState<number | null>(
        null
    )
    const [selectedRuleSetUid, setSelectedRuleSetUid] = useState<string | null>(
        null
    )
    const [selectedTransactionCodes, setSelectedTransactionCodes] = useState<
        string[]
    >([])

    const isEditMode = !!editingItem || !!forceEditMode

    // ============ VIEW MODE ============
    const [viewMode, setViewMode] = useState<'stepper' | 'card'>(
        isEditMode ? 'card' : 'stepper'
    )

    // ============ RESET ON OPEN ============
    useEffect(() => {
        if (!isOpen) return

        if (editingItem) {
            setViewMode('card')
            const mappings = editingItem.productmappings || []
            const sublobs = [
                ...new Set(
                    mappings.map((m) => m.sublob).filter(Boolean) as string[]
                ),
            ]
            const productIds = [
                ...new Set(
                    mappings.map((m) => m.productid).filter(Boolean) as number[]
                ),
            ]
            const transactionCodes = [
                ...new Set(
                    mappings
                        .map((m) => m.transactioncode)
                        .filter(Boolean) as string[]
                ),
            ]

            setSelectedSubLob(sublobs[0] || null)
            setSelectedProductId(productIds[0] || null)
            setSelectedRuleSetUid(editingItem.validationrulesetuid)
            setSelectedTransactionCodes(transactionCodes)
            setCurrentStep('sub-lob')
            setVisitedSteps(['sub-lob', 'products', 'rule-set', 'transactions'])
        } else {
            setViewMode(forceEditMode ? 'card' : 'stepper')
            setCurrentStep('sub-lob')
            setVisitedSteps(
                forceEditMode
                    ? ['sub-lob', 'products', 'rule-set', 'transactions']
                    : ['sub-lob']
            )
            setSelectedSubLob(null)
            setSelectedProductId(null)
            setSelectedRuleSetUid(null)
            setSelectedTransactionCodes([])
        }
    }, [isOpen, editingItem, forceEditMode])

    // ============ DATA FETCHING ============

    // Sub LOB options
    const { data: subLobMasters = [] } = useQuery({
        queryKey: [
            ...queryKeys.configStpRules.all,
            'mappingSubLob',
            lob,
        ] as const,
        queryFn: async () => {
            const { companycode } = getSelectedConfig()
            const response = await apiClient.post<
                ApiResponse<IKeywordValueItem[]>
            >(API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES, {
                isfilterbybaseinput: true,
                keywordnames: ['SUBLOB'],
                lob: lob || null,
                companycode,
                param: { keywordname: 'SUBLOB' },
            })
            return response.data.response || []
        },
        staleTime: 60 * 60 * 1000,
        enabled: isOpen,
    })

    const subLobOptions = useMemo(() => {
        return subLobMasters
            .filter((item) => item.keyword === 'SUBLOB')
            .map((item) => ({
                value: item.keywordvalue,
                label: item.keyworddisplay,
            }))
    }, [subLobMasters])

    // Products for LOB
    const { data: products = [], isLoading: isLoadingProducts } = useQuery({
        queryKey: [
            ...queryKeys.configStpRules.all,
            'mappingProducts',
            lob,
        ] as const,
        queryFn: async () => {
            const { companycode } = getSelectedConfig()
            const response = await apiClient.post<
                ApiResponse<
                    { productmaster: IRawProduct; insuredcategory: unknown[] }[]
                >
            >(API_ENDPOINTS.PRODUCT_CONFIG.PRODUCT.GET_ALL_CONFIG, {
                filterparam: {},
                inforequired: { PRODUCTMASTER: '' },
                companycode,
            })
            const items = Array.isArray(response.data.response)
                ? response.data.response
                : []
            const seen = new Set<number>()
            return items
                .map((item) => item.productmaster)
                .filter((p): p is IRawProduct => {
                    if (!p) return false
                    if (p.prodtype !== 'PRODUCT') return false
                    if (seen.has(p.productid)) return false
                    seen.add(p.productid)
                    return true
                })
                .map(
                    (p): IMappingProductOption => ({
                        productid: p.productid,
                        productname: p.productname,
                        productcode: p.shortform || `PROD${p.productid}`,
                    })
                )
        },
        staleTime: 60 * 60 * 1000,
        enabled: isOpen,
    })

    // Rule sets for LOB
    const { data: ruleSets = [], isLoading: isLoadingRuleSets } = useQuery({
        queryKey: [
            ...queryKeys.configStpRules.all,
            'mappingRuleSets',
            lob,
        ] as const,
        queryFn: () => stpRulesService.getSTPRuleSets(lob),
        staleTime: 60 * 60 * 1000,
        enabled: isOpen,
    })

    // Transactions for LOB
    const { data: transactions = [], isLoading: isLoadingTransactions } =
        useQuery({
            queryKey: [
                ...queryKeys.configStpRules.all,
                'mappingTransactions',
                lob,
            ] as const,
            queryFn: async () => {
                const { companycode } = getSelectedConfig()
                const response = await apiClient.post<
                    ApiResponse<IRawTransactionMaster[]>
                >(API_ENDPOINTS.TRANSACTIONMASTER.GET_ALL, {
                    filterparam: {
                        NOOFRECORD: 5000,
                        LOB: lob || null,
                    },
                    inforequired: {},
                    companycode,
                })
                const raw = Array.isArray(response.data.response)
                    ? response.data.response
                    : []
                const seen = new Set<string>()
                return raw.reduce<IMappingTransactionOption[]>((acc, t) => {
                    if (t.transactioncode && !seen.has(t.transactioncode)) {
                        seen.add(t.transactioncode)
                        acc.push({
                            transactioncode: t.transactioncode,
                            transactionname:
                                t.transactionname || t.transactioncode,
                        })
                    }
                    return acc
                }, [])
            },
            staleTime: 60 * 60 * 1000,
            enabled: isOpen && currentStep === 'transactions',
        })

    // ============ SUMMARY ============
    const summary: IMappingSummary = useMemo(() => {
        const subLobLabel =
            subLobOptions.find((o) => o.value === selectedSubLob)?.label || '-'
        const selectedProduct = products.find(
            (p) => p.productid === selectedProductId
        )
        const productNames = selectedProduct
            ? [selectedProduct.productname]
            : []
        const ruleSetName =
            ruleSets.find(
                (rs) => rs.validationrulesetuid === selectedRuleSetUid
            )?.rulesetcode || '-'
        const transactionNames = transactions
            .filter((t) => selectedTransactionCodes.includes(t.transactioncode))
            .map((t) => `${t.transactionname} (${t.transactioncode})`)

        return { subLobLabel, productNames, ruleSetName, transactionNames }
    }, [
        subLobOptions,
        selectedSubLob,
        products,
        selectedProductId,
        ruleSets,
        selectedRuleSetUid,
        transactions,
        selectedTransactionCodes,
    ])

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
            case 'sub-lob':
                return selectedSubLob !== null
            case 'products':
                return selectedProductId !== null
            case 'rule-set':
                return selectedRuleSetUid !== null
            case 'transactions':
                return selectedTransactionCodes.length > 0
            default:
                return false
        }
    }, [
        currentStep,
        selectedSubLob,
        selectedProductId,
        selectedRuleSetUid,
        selectedTransactionCodes,
    ])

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

    const handleBackStep = useCallback(() => {
        const currentIdx = STEPS.findIndex((s) => s.id === currentStep)
        if (currentIdx > 0) {
            setCurrentStep(STEPS[currentIdx - 1].id)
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
    const handleSelectSubLob = useCallback((value: string) => {
        setSelectedSubLob(value)
    }, [])

    const handleSelectProduct = useCallback((productId: number) => {
        setSelectedProductId(productId)
    }, [])

    const handleSelectRuleSet = useCallback((uid: string) => {
        setSelectedRuleSetUid(uid)
    }, [])

    const handleToggleTransaction = useCallback((code: string) => {
        setSelectedTransactionCodes((prev) =>
            prev.includes(code)
                ? prev.filter((c) => c !== code)
                : [...prev, code]
        )
    }, [])

    const handleSelectAllTransactions = useCallback(
        (codes: string[]) => {
            setSelectedTransactionCodes(
                codes.length === selectedTransactionCodes.length ? [] : codes
            )
        },
        [selectedTransactionCodes.length]
    )

    // ============ SAVE ============
    const queryClient = useQueryClient()

    const saveMutation = useMutation({
        mutationFn: async () => {
            const config = getSelectedConfig()
            const ruleSetUid =
                isEditMode && editingItem
                    ? editingItem.validationrulesetuid
                    : selectedRuleSetUid

            // Edit mode: delete all old mappings first, then re-add selected ones
            if (isEditMode && editingItem) {
                const oldMappings = editingItem.productmappings || []
                const oldProductId =
                    oldMappings[0]?.productid || selectedProductId
                const deleteCondition = `validationrulesetuid = '${editingItem.validationrulesetuid}' AND productid = ${oldProductId} AND companycode = '${config.companycode}'`
                await stpRulesService.deleteRuleSetProductMapping(
                    deleteCondition
                )
            }

            // Add all currently selected transaction codes
            const columndata = selectedTransactionCodes.map(
                (transactioncode) => ({
                    validationrulesetuid: ruleSetUid,
                    productid: selectedProductId,
                    sublob: selectedSubLob || null,
                    transactioncode,
                    fromversionid: 1,
                    prodtype: 'PRODUCT',
                    propertycontext: 'TRANSACTION',
                    companycode: config.companycode,
                    ...(templateuid ? { templateuid } : {}),
                })
            )
            return stpRulesService.addRuleSetProductMapping(columndata)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: queryKeys.configStpRules.mappingDetail(lob),
            })
            onClose()
        },
    })

    const handleSave = useCallback(() => {
        saveMutation.mutate()
    }, [saveMutation])

    const handleClose = useCallback(() => {
        onClose()
    }, [onClose])

    const isSaving = saveMutation.isPending
    const isLastStep = currentStep === 'transactions'
    const isFirstStep = currentStep === 'sub-lob'

    return {
        // Steps
        steps,
        currentStep,
        visitedSteps,
        canContinue,
        isLastStep,
        isFirstStep,
        handleNextStep,
        handleBackStep,
        handleStepClick,

        // Sub LOB
        subLobOptions,
        selectedSubLob,
        handleSelectSubLob,

        // Products
        products,
        isLoadingProducts,
        selectedProductId,
        handleSelectProduct,

        // Rule Sets
        ruleSets,
        isLoadingRuleSets,
        selectedRuleSetUid,
        handleSelectRuleSet,

        // Transactions
        transactions,
        isLoadingTransactions,
        selectedTransactionCodes,
        handleToggleTransaction,
        handleSelectAllTransactions,

        // Summary
        summary,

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
