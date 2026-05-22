import { useMemo, useState, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

import { useAuthStore } from '@/store'

import type { IValidationRuleRaw } from '../../types'

import {
    useProductRulesConfig,
    useIndividualRiderRules,
    useAggregatorRiderRules,
    useValidationRuleTypes,
    useDeleteValidationRule,
    useSaveRuleSequence,
} from './useValidationRules'
import { filterValidationRules } from './useValidationRuleColumns'

/**
 * Page-level hook for ValidationRuleList.
 * Encapsulates all data fetching, filtering, state, and handlers.
 */
export function useValidationRuleList() {
    const { selectedConfig } = useAuthStore()
    const [searchParams] = useSearchParams()
    const mode = searchParams.get('mode')
    const isRiderMode = mode === 'rider'
    const isGenericMode = mode === 'generic'
    const isSTPMode = mode === 'stp'
    const isUWMode = mode === 'uw'

    const [searchTerm, setSearchTerm] = useState('')
    const [activeTab, setActiveTab] = useState(
        isRiderMode ? 'individual-riders' : 'product-rules'
    )

    // Editor state
    const [isEditorOpen, setIsEditorOpen] = useState(false)
    const [editingRule, setEditingRule] = useState<IValidationRuleRaw | null>(
        null
    )

    // Delete state
    const [deletingRule, setDeletingRule] = useState<IValidationRuleRaw | null>(
        null
    )

    // Rule Setup panel state
    const [isRuleSetupOpen, setIsRuleSetupOpen] = useState(false)
    const [ruleSetupRiderId, setRuleSetupRiderId] = useState<number | null>(
        null
    )
    const [ruleSetupGroupName, setRuleSetupGroupName] = useState<string | null>(
        null
    )

    // Add Rule Group popup state
    const [isAddRuleGroupOpen, setIsAddRuleGroupOpen] = useState(false)

    // Rule Setup Detail panel state
    const [isRuleSetupDetailOpen, setIsRuleSetupDetailOpen] = useState(false)
    const [setupDetailRule, setSetupDetailRule] =
        useState<IValidationRuleRaw | null>(null)

    // Sequence reorder tracking
    const [isSequenceDirty, setIsSequenceDirty] = useState(false)
    const [reorderedRules, setReorderedRules] = useState<IValidationRuleRaw[]>(
        []
    )

    const productId = selectedConfig?.productid ?? null
    const version = Number(selectedConfig?.versionid) || 1
    const rulecategory = isRiderMode ? 'STANDARD' : 'CUSTOM'
    const editableby = isUWMode ? 'UW' : undefined

    // Tab visibility: rider mode hides product-rules; generic mode shows only product-rules + validation-rule-group
    const showProductRules = !isRiderMode
    const showIndividualRiders = !isGenericMode
    const showAggregatorRiders = !isGenericMode
    const showRuleTypeGroups = true // visible in all modes

    // Data fetching — only call APIs for visible tabs
    const { data: productRulesRaw = [], isLoading: isLoadingProductRules } =
        useProductRulesConfig(
            productId,
            version,
            showProductRules,
            rulecategory,
            editableby
        )
    const { data: riderGroups = [], isLoading: isLoadingRiders } =
        useIndividualRiderRules(
            productId,
            version,
            showIndividualRiders,
            rulecategory,
            editableby
        )
    const { data: aggregatorRulesRaw = [], isLoading: isLoadingAggregator } =
        useAggregatorRiderRules(
            productId,
            version,
            showAggregatorRiders,
            rulecategory,
            editableby
        )
    const { data: ruleTypeGroups = [], isLoading: isLoadingRuleTypes } =
        useValidationRuleTypes(
            productId,
            version,
            showRuleTypeGroups,
            rulecategory,
            editableby
        )

    const deleteMutation = useDeleteValidationRule()
    const saveSequenceMutation = useSaveRuleSequence()

    // Filtered data — only apply search to the active tab
    const productRules = useMemo(
        () =>
            activeTab === 'product-rules'
                ? filterValidationRules(productRulesRaw, searchTerm)
                : productRulesRaw,
        [productRulesRaw, searchTerm, activeTab]
    )

    const aggregatorRules = useMemo(
        () =>
            activeTab === 'aggregator-rider-rule'
                ? filterValidationRules(aggregatorRulesRaw, searchTerm)
                : aggregatorRulesRaw,
        [aggregatorRulesRaw, searchTerm, activeTab]
    )

    // Tab change resets dirty state and search
    const handleTabChange = useCallback((tab: string) => {
        setActiveTab(tab)
        setSearchTerm('')
        setIsSequenceDirty(false)
    }, [])

    // Reorder handlers
    const handleProductRulesReorder = useCallback(
        (items: IValidationRuleRaw[]) => {
            setReorderedRules(items)
            setIsSequenceDirty(true)
        },
        []
    )

    const handleAggregatorReorder = useCallback(
        (items: IValidationRuleRaw[]) => {
            setReorderedRules(items)
            setIsSequenceDirty(true)
        },
        []
    )

    const handleRiderReorder = useCallback(
        (riderId: number, items: IValidationRuleRaw[]) => {
            void riderId
            void items
            setIsSequenceDirty(true)
        },
        []
    )

    const handleGroupReorder = useCallback(
        (ruleTypeUid: string, items: IValidationRuleRaw[]) => {
            void ruleTypeUid
            void items
            setIsSequenceDirty(true)
        },
        []
    )

    const handleSaveSequence = useCallback(async () => {
        if (reorderedRules.length === 0) return
        const rules = reorderedRules.map((rule, index) => ({
            validationruleuid: rule.validationruleuid,
            ruleseq: index,
        }))
        await saveSequenceMutation.mutateAsync(rules)
        setIsSequenceDirty(false)
        setReorderedRules([])
    }, [reorderedRules, saveSequenceMutation])

    // Edit/Delete handlers
    const handleEditRawRule = useCallback((rule: IValidationRuleRaw) => {
        setSetupDetailRule(rule)
        setIsRuleSetupDetailOpen(true)
    }, [])

    const handleDeleteRawRule = useCallback((rule: IValidationRuleRaw) => {
        setDeletingRule(rule)
    }, [])

    const handleAddRiderRule = useCallback((riderId: number) => {
        setRuleSetupRiderId(riderId)
        setIsRuleSetupOpen(true)
    }, [])

    const handleAddGroupRule = useCallback((groupName: string) => {
        setRuleSetupGroupName(groupName)
        setIsRuleSetupOpen(true)
    }, [])

    const handleOpenEditor = useCallback(() => {
        setEditingRule(null)
        setIsEditorOpen(true)
    }, [])

    const handleCloseEditor = useCallback(() => {
        setIsEditorOpen(false)
        setEditingRule(null)
    }, [])

    const handleConfirmDelete = useCallback(async () => {
        if (!deletingRule) return
        try {
            await deleteMutation.mutateAsync({
                productId,
                validationruleuid: deletingRule.validationruleuid,
                version,
                rulecategory,
            })
            setDeletingRule(null)
        } catch {
            // Error handled by mutation
        }
    }, [deletingRule, deleteMutation, productId, version, rulecategory])

    const handleCloseDelete = useCallback(() => {
        setDeletingRule(null)
    }, [])

    const handleOpenRuleSetup = useCallback(() => {
        setRuleSetupRiderId(null)
        setRuleSetupGroupName(null)
        setIsRuleSetupOpen(true)
    }, [])

    const handleCloseRuleSetup = useCallback(() => {
        setIsRuleSetupOpen(false)
    }, [])

    const handleRuleCreated = useCallback((rule: IValidationRuleRaw) => {
        setSetupDetailRule(rule)
        setIsRuleSetupDetailOpen(true)
    }, [])

    const handleCloseRuleSetupDetail = useCallback(() => {
        setIsRuleSetupDetailOpen(false)
        setSetupDetailRule(null)
    }, [])

    const handleOpenAddRuleGroup = useCallback(() => {
        setIsAddRuleGroupOpen(true)
    }, [])

    const handleCloseAddRuleGroup = useCallback(() => {
        setIsAddRuleGroupOpen(false)
    }, [])

    return {
        // IDs
        productId,
        version,

        // State
        searchTerm,
        setSearchTerm,
        activeTab,
        handleTabChange,
        isRiderMode,
        isGenericMode,
        isSTPMode,
        isUWMode,
        isEditorOpen,
        editingRule,
        deletingRule,
        isSequenceDirty,
        isRuleSetupOpen,
        ruleSetupRiderId,
        ruleSetupGroupName,
        isRuleSetupDetailOpen,
        setupDetailRule,
        isAddRuleGroupOpen,

        // Data
        productRules,
        aggregatorRules,
        riderGroups,
        ruleTypeGroups,
        productRulesRawCount: productRulesRaw.length,
        aggregatorRulesRawCount: aggregatorRulesRaw.length,

        // Loading
        isLoadingProductRules,
        isLoadingRiders,
        isLoadingAggregator,
        isLoadingRuleTypes,
        isDeleting: deleteMutation.isPending,
        isSavingSequence: saveSequenceMutation.isPending,

        // Handlers
        handleProductRulesReorder,
        handleAggregatorReorder,
        handleRiderReorder,
        handleGroupReorder,
        handleSaveSequence,
        handleEditRawRule,
        handleDeleteRawRule,
        handleAddRiderRule,
        handleAddGroupRule,
        handleOpenEditor,
        handleCloseEditor,
        handleConfirmDelete,
        handleCloseDelete,
        handleOpenRuleSetup,
        handleCloseRuleSetup,
        handleRuleCreated,
        handleCloseRuleSetupDetail,
        handleOpenAddRuleGroup,
        handleCloseAddRuleGroup,
    }
}
