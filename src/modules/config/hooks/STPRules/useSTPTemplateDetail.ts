import { useCallback, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'

import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { useTranslation } from '@/context/LanguageContext'
import { getUser } from '@/store/authStore'
import { getSelectedConfig } from '@/utils/apiClient'
import { toast } from '@/utils/toast'

import type { ITemplateMasterItem } from '../../types/Source/source.types'
import type { ISTPMappingRuleSet } from '../../types/STPRules/stpRuleDetail.types'
import {
    stpRulesService,
    type ITemplateMappingRow,
} from '../../services/STPRules/stpRulesService'

export type STPTemplateTab = 'stp-rule' | 'medical-grid'

export function useSTPTemplateDetail() {
    const { lobCode = '' } = useParams<{ lobCode: string }>()
    const decodedLob = decodeURIComponent(lobCode)
    const { t } = useTranslation()

    const [activeTab, setActiveTab] = useState<STPTemplateTab>('stp-rule')
    const [searchTerm, setSearchTerm] = useState('')

    const handleTabChange = useCallback((tab: string) => {
        setActiveTab(tab as STPTemplateTab)
        setSearchTerm('')
    }, [])

    const handleSearchChange = useCallback((value: string) => {
        setSearchTerm(value)
    }, [])

    // ============ DATA FETCHING ============

    const {
        data: ruleSetMappings = [],
        isLoading: isLoadingRuleSets,
        refetch: refetchRuleSets,
    } = useQuery({
        queryKey: [
            ...queryKeys.configStpRules.all,
            'templateRuleSets',
            decodedLob,
        ],
        queryFn: () => stpRulesService.getSTPTemplateMaster('STPRULE'),
        ...CACHE_TIMES.STATIC,
        enabled: !!decodedLob,
    })

    const {
        data: medicalGrids = [],
        isLoading: isLoadingMedicalGrids,
        refetch: refetchMedicalGrids,
    } = useQuery({
        queryKey: [
            ...queryKeys.configStpRules.all,
            'templateMedicalGrids',
            decodedLob,
        ],
        queryFn: () => stpRulesService.getSTPTemplateMaster('MEDICALGRID'),
        ...CACHE_TIMES.STATIC,
        enabled: !!decodedLob,
    })

    // ============ FILTERED DATA ============

    const filteredRuleSets = useMemo(() => {
        if (!searchTerm.trim()) return ruleSetMappings
        const term = searchTerm.toLowerCase()
        return ruleSetMappings.filter((item) =>
            item.templatename?.toLowerCase().includes(term)
        )
    }, [ruleSetMappings, searchTerm])

    const filteredMedicalGrids = useMemo(() => {
        if (!searchTerm.trim()) return medicalGrids
        const term = searchTerm.toLowerCase()
        return medicalGrids.filter((item) =>
            item.templatename?.toLowerCase().includes(term)
        )
    }, [medicalGrids, searchTerm])

    // ============ ADD TEMPLATE ============
    const [isAddOpen, setIsAddOpen] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    const handleOpenAdd = useCallback(() => setIsAddOpen(true), [])
    const handleCloseAdd = useCallback(() => setIsAddOpen(false), [])

    const handleAddTemplate = useCallback(
        async (templateName: string) => {
            setIsSaving(true)
            try {
                const templatetypecode =
                    activeTab === 'stp-rule' ? 'STPRULE' : 'MEDICALGRID'
                await stpRulesService.saveSTPTemplateMaster(
                    templateName,
                    templatetypecode
                )
                if (activeTab === 'stp-rule') {
                    await refetchRuleSets()
                } else {
                    await refetchMedicalGrids()
                }
                toast.success(
                    t(
                        'config.stp.template.addSuccess',
                        'Template added successfully'
                    )
                )
                setIsAddOpen(false)
            } catch {
                toast.error(
                    t('config.stp.template.addError', 'Failed to add template')
                )
            } finally {
                setIsSaving(false)
            }
        },
        [activeTab, refetchRuleSets, refetchMedicalGrids, t]
    )

    // ============ DELETE ============
    const [deletingItem, setDeletingItem] =
        useState<ITemplateMasterItem | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)

    const handleDelete = useCallback(
        (item: ITemplateMasterItem) => setDeletingItem(item),
        []
    )

    const handleCloseDelete = useCallback(() => setDeletingItem(null), [])

    const handleConfirmDelete = useCallback(async () => {
        if (!deletingItem) return
        setIsDeleting(true)
        try {
            const user = getUser()
            await stpRulesService.deleteSTPTemplateMaster(
                deletingItem.templateuid,
                user?.email ?? 'System'
            )
            if (activeTab === 'stp-rule') {
                await refetchRuleSets()
            } else {
                await refetchMedicalGrids()
            }
            toast.success(
                t(
                    'config.stp.template.deleteSuccess',
                    'Template deleted successfully'
                )
            )
        } catch {
            toast.error(
                t(
                    'config.stp.template.deleteError',
                    'Failed to delete template'
                )
            )
        } finally {
            setIsDeleting(false)
            setDeletingItem(null)
        }
    }, [deletingItem, activeTab, refetchRuleSets, refetchMedicalGrids, t])

    // ============ EDITING TEMPLATE ITEM (shared across panels) ============
    const [editingTemplateItem, setEditingTemplateItem] =
        useState<ITemplateMasterItem | null>(null)

    // ============ STP MAPPING PANEL ============
    const [isMappingOpen, setIsMappingOpen] = useState(false)
    const [editingMapping, setEditingMapping] =
        useState<ISTPMappingRuleSet | null>(null)
    const [isForceEditMode, setIsForceEditMode] = useState(false)

    const handleCloseMapping = useCallback(() => {
        setIsMappingOpen(false)
        setEditingTemplateItem(null)
        setEditingMapping(null)
        setIsForceEditMode(false)
    }, [])

    // ============ MEDICAL GRID PANEL ============
    const [isMedicalGridPanelOpen, setIsMedicalGridPanelOpen] = useState(false)
    const [editingMedicalGridData, setEditingMedicalGridData] =
        useState<ITemplateMappingRow | null>(null)

    const handleCloseMedicalGridPanel = useCallback(() => {
        setIsMedicalGridPanelOpen(false)
        setEditingTemplateItem(null)
        setEditingMedicalGridData(null)
    }, [])

    // Smart open — fetches existing data; if found, binds it (edit mode), else opens create new
    const handleOpenPanel = useCallback(
        async (item: ITemplateMasterItem) => {
            setEditingTemplateItem(item)
            setEditingMedicalGridData(null)
            setEditingMapping(null)

            const config = getSelectedConfig()
            const currentLob =
                decodedLob === 'All' ? null : decodedLob || config.lob || null

            if (activeTab === 'stp-rule') {
                // Fetch VALIDATIONRULESETMAPPING filtered by templateuid
                try {
                    const mappings =
                        await stpRulesService.getSTPRuleSetMappings(
                            currentLob || '',
                            item.templateuid
                        )
                    const existing = mappings[0] || null
                    setEditingMapping(existing)
                    setIsForceEditMode(!!existing)
                } catch {
                    setEditingMapping(null)
                    setIsForceEditMode(false)
                }
                setIsMappingOpen(true)
            } else {
                // Fetch medicalparametersetgridmapping — API filters by templateuid + companycode
                let mappingRow: ITemplateMappingRow | null = null
                try {
                    const mappingRows =
                        await stpRulesService.getTemplateMappingData(
                            item.templateuid
                        )
                    mappingRow = mappingRows[0] || null
                } catch {
                    mappingRow = null
                }
                setEditingMedicalGridData(mappingRow)
                setIsForceEditMode(!!mappingRow)
                setIsMedicalGridPanelOpen(true)
            }
        },
        [activeTab, decodedLob]
    )

    // ============ TAB CONFIG ============
    const activeTabLabel =
        activeTab === 'stp-rule'
            ? t('config.stp.template.stpRule', 'STP Rule')
            : t('config.stp.template.medicalGrid', 'Medical Grid')

    const tabGroups = useMemo(
        () => [
            {
                key: 'template-tabs',
                tabs: [
                    {
                        id: 'stp-rule',
                        label: t('config.stp.template.stpRule', 'STP Rule'),
                    },
                    {
                        id: 'medical-grid',
                        label: t(
                            'config.stp.template.medicalGrid',
                            'Medical Grid'
                        ),
                    },
                ],
                activeTab,
                onTabChange: handleTabChange,
            },
        ],
        [t, activeTab, handleTabChange]
    )

    // ============ ACTIVE TABLE DATA ============
    const activeData =
        activeTab === 'stp-rule' ? filteredRuleSets : filteredMedicalGrids
    const isLoading =
        activeTab === 'stp-rule' ? isLoadingRuleSets : isLoadingMedicalGrids
    const emptyMessage =
        activeTab === 'stp-rule'
            ? t('config.stp.template.noRuleSets', 'No STP rule templates found')
            : t(
                  'config.stp.template.noMedicalGrids',
                  'No medical grid templates found'
              )

    // ============ TEMPLATE OPTIONS FOR COPY FROM ============
    const templateOptions = useMemo(
        () =>
            activeData.map((item) => ({
                label: item.templatename ?? '',
                value: item.templateuid,
            })),
        [activeData]
    )

    return {
        lobCode: decodedLob,
        activeTab,
        searchTerm,
        onSearchChange: handleSearchChange,
        tabGroups,
        activeTabLabel,
        activeData,
        isLoading,
        emptyMessage,

        // Add
        isAddOpen,
        isSaving,
        templateOptions,
        handleOpenAdd,
        handleCloseAdd,
        handleAddTemplate,

        // Delete
        deletingItem,
        isDeleting,
        handleDelete,
        handleCloseDelete,
        handleConfirmDelete,

        // Open panel (auto-detects existing data)
        handleOpenPanel,

        // STP Mapping Panel
        isMappingOpen,
        handleCloseMapping,
        editingMapping,
        isForceEditMode,

        // Medical Grid Panel
        isMedicalGridPanelOpen,
        handleCloseMedicalGridPanel,
        editingTemplateItem,
        editingMedicalGridData,
    }
}
