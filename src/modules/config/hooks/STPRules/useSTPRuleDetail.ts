import { useMemo, useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

import type {
    ISTPRule,
    ISTPRuleSet,
} from '../../types/STPRules/stpRuleDetail.types'
import type { IValidationRuleRaw } from '../../types/Validations/ValidationRule.types'

import { stpRulesService } from '../../services/STPRules/stpRulesService'
import { useRuleGroupActions } from './useRuleGroupActions'
import {
    useSTPRulesConfig,
    useSTPRuleGroups,
    useSTPRuleSets,
    useDeleteSTPRule,
    useDeleteSTPRuleSet,
    useSaveSTPRuleSequence,
    useSTPRuleDetailQuery,
} from './useSTPRules'

/**
 * Page-level hook for STPRuleDetail.
 * Mirrors useValidationRuleList — encapsulates tabs, search, state, handlers.
 */
export function useSTPRuleDetail() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { lobCode = '' } = useParams<{ lobCode: string }>()

    // ============ TAB STATE ============
    const [activeTab, setActiveTab] = useState('all-rules')
    const [searchTerm, setSearchTerm] = useState('')

    // ============ SEQUENCE STATE ============
    const [isSequenceDirty, setIsSequenceDirty] = useState(false)
    const [reorderedRules, setReorderedRules] = useState<ISTPRule[]>([])

    // ============ DELETE STATE ============
    const [deletingRule, setDeletingRule] = useState<ISTPRule | null>(null)

    // ============ ADD NEW RULE STATE ============
    const [isAddRuleOpen, setIsAddRuleOpen] = useState(false)

    // ============ ADD RULE GROUP PANEL STATE ============
    const [isAddRuleGroupOpen, setIsAddRuleGroupOpen] = useState(false)

    // ============ ADD RULE SET PANEL STATE ============
    const [isAddRuleSetOpen, setIsAddRuleSetOpen] = useState(false)
    const [editingRuleSet, setEditingRuleSet] = useState<ISTPRuleSet | null>(
        null
    )
    const [ruleSetPanelMode, setRuleSetPanelMode] = useState<
        'add' | 'edit' | 'add-group'
    >('add')
    const [deletingRuleSet, setDeletingRuleSet] = useState<ISTPRuleSet | null>(
        null
    )

    // ============ RULE SETUP DETAIL (sidebar) ============
    const [setupDetailRuleUid, setSetupDetailRuleUid] = useState<string | null>(
        null
    )
    const [setupDetailRule, setSetupDetailRule] =
        useState<IValidationRuleRaw | null>(null)
    const [isRuleSetupDetailOpen, setIsRuleSetupDetailOpen] = useState(false)

    // Fetch full rule detail from STP-specific endpoint
    const { data: fetchedRuleDetail } = useSTPRuleDetailQuery(
        setupDetailRuleUid ?? undefined,
        isRuleSetupDetailOpen && !!setupDetailRuleUid
    )

    // ============ DATA ============
    const decodedLob = decodeURIComponent(lobCode)
    const { data: allRulesRaw = [], isLoading: isLoadingRules } =
        useSTPRulesConfig(decodedLob)
    const { data: ruleGroups = [], isLoading: isLoadingGroups } =
        useSTPRuleGroups(decodedLob)

    const { data: ruleSets = [], isLoading: isLoadingSets } =
        useSTPRuleSets(decodedLob)

    // ============ RULE GROUP ACTIONS ============
    const ruleGroupActions = useRuleGroupActions()

    // ============ MUTATIONS ============
    const deleteMutation = useDeleteSTPRule(decodedLob)
    const deleteSetMutation = useDeleteSTPRuleSet()
    const sequenceMutation = useSaveSTPRuleSequence(decodedLob)

    // ============ DERIVED ============
    const lobDisplay = decodedLob || t('config.stp.allLob', 'ALL LOB')

    const filteredRules = useMemo(() => {
        if (!searchTerm) return allRulesRaw
        const term = searchTerm.toLowerCase()
        return allRulesRaw.filter(
            (rule) =>
                rule.validationcode.toLowerCase().includes(term) ||
                rule.validationkeyword.toLowerCase().includes(term)
        )
    }, [allRulesRaw, searchTerm])

    // ============ TAB HANDLERS ============
    const handleTabChange = useCallback((tab: string) => {
        setActiveTab(tab)
        setSearchTerm('')
        setIsSequenceDirty(false)
    }, [])

    // ============ REORDER HANDLERS ============
    const handleRulesReorder = useCallback((items: ISTPRule[]) => {
        setReorderedRules(items)
        setIsSequenceDirty(true)
    }, [])

    const handleSaveSequence = useCallback(async () => {
        if (reorderedRules.length === 0) return
        const sequenceData = reorderedRules.map((rule, index) => ({
            validationruleuid: rule.validationruleuid,
            ruleseq: index + 1,
        }))
        await sequenceMutation.mutateAsync(sequenceData)
        setIsSequenceDirty(false)
        setReorderedRules([])
    }, [reorderedRules, sequenceMutation])

    // ============ CRUD HANDLERS ============
    const handleEdit = useCallback((rule: ISTPRule) => {
        setSetupDetailRule(rule)
        setSetupDetailRuleUid(rule.validationruleuid)
        setIsRuleSetupDetailOpen(true)
    }, [])

    const handleDelete = useCallback((rule: ISTPRule) => {
        setDeletingRule(rule)
    }, [])

    const handleConfirmDelete = useCallback(async () => {
        if (!deletingRule) return
        await deleteMutation.mutateAsync({
            validationruleuid: deletingRule.validationruleuid,
            rulecategory: deletingRule.rulecategory,
        })
        setDeletingRule(null)
    }, [deletingRule, deleteMutation])

    const handleCloseDelete = useCallback(() => {
        setDeletingRule(null)
    }, [])

    const handleAddNewRule = useCallback(() => {
        setIsAddRuleOpen(true)
    }, [])

    const handleCloseAddRule = useCallback(() => {
        setIsAddRuleOpen(false)
    }, [])

    const handleRuleCreated = useCallback((rule: IValidationRuleRaw) => {
        setSetupDetailRule(rule)
        setSetupDetailRuleUid(rule.validationruleuid)
        setIsRuleSetupDetailOpen(true)
    }, [])

    const handleCloseRuleSetupDetail = useCallback(() => {
        setIsRuleSetupDetailOpen(false)
        setSetupDetailRule(null)
        setSetupDetailRuleUid(null)
    }, [])

    const handleOpenAddRuleGroup = useCallback(() => {
        setIsAddRuleGroupOpen(true)
    }, [])

    const handleCloseAddRuleGroup = useCallback(() => {
        setIsAddRuleGroupOpen(false)
    }, [])

    const handleOpenAddRuleSet = useCallback(() => {
        setRuleSetPanelMode('add')
        setEditingRuleSet(null)
        setIsAddRuleSetOpen(true)
    }, [])

    const handleCloseAddRuleSet = useCallback(() => {
        setIsAddRuleSetOpen(false)
        setEditingRuleSet(null)
        setRuleSetPanelMode('add')
    }, [])

    const handleAddSetGroup = useCallback((ruleSet: ISTPRuleSet) => {
        setRuleSetPanelMode('add-group')
        setEditingRuleSet(ruleSet)
        setIsAddRuleSetOpen(true)
    }, [])

    const handleEditSet = useCallback((ruleSet: ISTPRuleSet) => {
        setRuleSetPanelMode('edit')
        setEditingRuleSet(ruleSet)
        setIsAddRuleSetOpen(true)
    }, [])

    const handleDeleteSet = useCallback((ruleSet: ISTPRuleSet) => {
        setDeletingRuleSet(ruleSet)
    }, [])

    const handleConfirmDeleteSet = useCallback(async () => {
        if (!deletingRuleSet || deleteSetMutation.isPending) return
        try {
            await deleteSetMutation.mutateAsync(
                deletingRuleSet.validationrulesetuid
            )

            // Delete group-set mapping after rule set is deleted
            await stpRulesService.deleteGroupSetMapping(
                deletingRuleSet.validationrulesetuid
            )

            toast.success(
                t(
                    'config.stp.toast.ruleSetDeleted',
                    'Rule set deleted successfully'
                )
            )
            setDeletingRuleSet(null)
        } catch (error: unknown) {
            const message =
                error instanceof Error
                    ? error.message
                    : 'Failed to delete rule set'
            toast.error(message)
        }
    }, [deletingRuleSet, deleteSetMutation])

    const handleCloseDeleteSet = useCallback(() => {
        setDeletingRuleSet(null)
    }, [])

    const handleBack = useCallback(() => {
        navigate('/config/stp-rules/rules')
    }, [navigate])

    return {
        // Params
        lobCode: decodedLob,
        lobDisplay,

        // Tab state
        activeTab,
        handleTabChange,
        searchTerm,
        setSearchTerm,

        // Data
        allRules: filteredRules,
        ruleGroups,
        ruleSets,
        isLoadingRules,
        isLoadingGroups,
        isLoadingSets,

        // Sequence
        isSequenceDirty,
        isSavingSequence: sequenceMutation.isPending,
        handleRulesReorder,
        handleSaveSequence,

        // CRUD
        deletingRule,
        isDeleting: deleteMutation.isPending,
        handleEdit,
        handleDelete,
        handleConfirmDelete,
        handleCloseDelete,
        handleAddNewRule,

        // Add rule modal
        isAddRuleOpen,
        handleCloseAddRule,
        handleRuleCreated,

        // Rule setup detail (sidebar)
        isRuleSetupDetailOpen,
        setupDetailRule: fetchedRuleDetail ?? setupDetailRule,
        handleCloseRuleSetupDetail,

        // Add rule group panel
        isAddRuleGroupOpen,
        handleOpenAddRuleGroup,
        handleCloseAddRuleGroup,

        // Add rule set panel
        isAddRuleSetOpen,
        ruleSetPanelMode,
        editingRuleSet,
        deletingRuleSet,
        handleOpenAddRuleSet,
        handleCloseAddRuleSet,
        handleAddSetGroup,
        handleEditSet,
        handleDeleteSet,
        handleConfirmDeleteSet,
        handleCloseDeleteSet,
        isDeletingSet: deleteSetMutation.isPending,

        // Rule group actions
        ...ruleGroupActions,

        // Navigation
        handleBack,
    }
}
