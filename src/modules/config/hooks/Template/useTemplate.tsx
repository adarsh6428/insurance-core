import { useQueryClient } from '@tanstack/react-query'
import React, { useMemo, useState, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Route, Package, FileText } from 'lucide-react'

import type { IDraggableColumn } from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig, getUser, useAuthStore } from '@/store/authStore'
import { toast } from '@/utils/toast'

import {
    deleteTemplateMaster,
    saveTemplateMaster,
    useGetTemplateMasterList,
} from '../../services/Template/templateService'
import { formatDate } from '../../utils/dateFormat'
import type {
    ITemplateRow,
    ITemplateTab,
} from '../../types/Template/template.types'

// ============ TAB CONFIGURATION ============

const TEMPLATE_TABS: ITemplateTab[] = [
    { key: 'JOUR', label: 'Journey', groupCode: 'JOUR' },
    {
        key: 'PRODACCESS',
        label: 'Product',
        groupCode: 'PRODACCESS',
        subTabs: [
            {
                key: 'PRODACCESS',
                label: 'Product Access',
                groupCode: 'PRODACCESS',
            },
            {
                key: 'PRODCONFIG',
                label: 'Product Config',
                groupCode: 'PRODCONFIG',
            },
            { key: 'PROPOSAL', label: 'Proposal', groupCode: 'PROPOSAL' },
        ],
    },
    { key: 'CONT', label: 'Content', groupCode: 'CONT' },
]

export const useTemplate = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const { companycode, regcode, appcode } = getSelectedConfig() ?? {}
    const user = getUser()

    // ============ TAB STATE ============
    const [activeTab, setActiveTab] = useState(TEMPLATE_TABS[0].key)

    const activeMainTab = useMemo(
        () =>
            TEMPLATE_TABS.find((tab) => tab.key === activeTab) ??
            TEMPLATE_TABS[0],
        [activeTab]
    )

    // ============ SUB-TAB STATE ============
    const hasSubTabs = (activeMainTab.subTabs?.length ?? 0) > 1
    const [activeSubTab, setActiveSubTab] = useState(
        activeMainTab.subTabs?.[0]?.key ?? ''
    )

    // Reset sub-tab when main tab changes
    const handleSetActiveTab = useCallback((tabKey: string) => {
        setActiveTab(tabKey)
        const tab = TEMPLATE_TABS.find((t) => t.key === tabKey)
        if (tab?.subTabs?.length) {
            setActiveSubTab(tab.subTabs[0].key)
        }
    }, [])

    // Resolve active group code: from sub-tab when present, otherwise from main tab
    const activeGroupCode = hasSubTabs
        ? (activeMainTab.subTabs?.find((st) => st.key === activeSubTab)
              ?.groupCode ?? activeMainTab.groupCode)
        : activeMainTab.groupCode

    // Sub-tabs formatted for Tabs component
    const subTabs = useMemo(
        () =>
            (activeMainTab.subTabs ?? []).map((st) => ({
                id: st.key,
                label: t(
                    `config.template.subTab.${st.key.toLowerCase()}`,
                    st.label
                ),
            })),
        [activeMainTab, t]
    )

    // ============ SEARCH STATE ============
    const [searchQuery, setSearchQuery] = useState('')

    // ============ FETCH TEMPLATES ============
    const { data: templateData, isLoading } = useGetTemplateMasterList(
        {
            companycode: companycode ?? '',
            fk_templategroupcode: activeGroupCode,
            fk_templatetypecode: null,
        },
        !!companycode
    )

    // Map API response to ITemplateRow[]
    const templates = useMemo<ITemplateRow[]>(() => {
        const raw = templateData?.data?.response
        if (!Array.isArray(raw)) return []
        return raw.filter((item: ITemplateRow) => !item.isdeleted)
    }, [templateData])

    // ============ TABLE COLUMNS ============
    const columns = useMemo<IDraggableColumn<ITemplateRow>[]>(
        () => [
            {
                key: 'templatename',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t('config.template.name', 'Template Name')}
                    </span>
                ),
                width: '55%',
                render: (item: ITemplateRow) => (
                    <span className="font-semibold text-slate-800 dark:text-slate-100 tracking-tight text-xs">
                        {item.templatename}
                    </span>
                ),
            },
            {
                key: 'updateddate',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t('config.template.lastEdited', 'Last Edited')}
                    </span>
                ),
                width: '30%',
                render: (item: ITemplateRow) => {
                    const date = item.updateddate || item.addeddate || ''
                    const formatted = date ? formatDate(String(date)) : '—'
                    return (
                        <span className="font-mono text-slate-500 dark:text-slate-400 text-xs">
                            {formatted}
                        </span>
                    )
                },
            },
        ],
        [t]
    )

    const searchKeys = useMemo<string[]>(() => ['templatename'], [])

    // ============ TABS CONFIG ============
    const TAB_ICONS: Record<string, React.ReactNode> = {
        JOUR: React.createElement(Route, { className: 'w-4 h-4' }),
        PRODACCESS: React.createElement(Package, { className: 'w-4 h-4' }),
        CONT: React.createElement(FileText, { className: 'w-4 h-4' }),
    }

    const tabs = useMemo(
        () =>
            TEMPLATE_TABS.map((tab) => ({
                id: tab.key,
                label: t(
                    `config.template.tab.${tab.key.toLowerCase()}`,
                    tab.label
                ),
                icon: TAB_ICONS[tab.key],
            })),
        [t]
    )

    // ============ ACTIVE TAB LABEL ============
    const activeTabLabel = useMemo(() => {
        if (hasSubTabs) {
            const subTab = activeMainTab.subTabs?.find(
                (st) => st.key === activeSubTab
            )
            return subTab?.label ?? activeMainTab.label
        }
        return activeMainTab.label
    }, [hasSubTabs, activeMainTab, activeSubTab])

    // ============ TEMPLATE OPTIONS FOR COPY FROM ============
    const templateOptions = useMemo(
        () =>
            templates.map((t) => ({
                label: t.templatename,
                value: t.templateuid,
            })),
        [templates]
    )

    // ============ ADD TEMPLATE ============
    const [isAddModalOpen, setIsAddModalOpen] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    const handleAddTemplate = useCallback(() => {
        setIsAddModalOpen(true)
    }, [])

    const handleCloseAddModal = useCallback(() => {
        setIsAddModalOpen(false)
    }, [])

    const handleSaveTemplate = useCallback(
        async (templateName: string, copyFromTemplateUid?: string) => {
            setIsSaving(true)
            try {
                await saveTemplateMaster({
                    fktemplatecombinationuid: null,
                    templatename: templateName,
                    appcode: 'DEFAULT',
                    parentproductid: null,
                    metadata: null,
                    appliedregcode: regcode ?? '',
                    fk_templategroupcode: activeGroupCode,
                    fk_templatetypecode: null,
                    templatevariationlevel: null,
                    addedby: user?.email ?? 'System',
                    companycode: companycode ?? '',
                    referencetemplateuid: copyFromTemplateUid ?? null,
                })

                toast.success(
                    t(
                        'config.template.saveSuccess',
                        'Template created successfully'
                    )
                )
                queryClient.invalidateQueries({
                    queryKey: ['template-master'],
                })
                handleCloseAddModal()
            } catch (error: unknown) {
                const err = error as {
                    response?: {
                        data?: { statusMsg?: string; message?: string }
                    }
                    message?: string
                }
                toast.error(
                    err?.response?.data?.statusMsg ||
                        err?.response?.data?.message ||
                        err?.message ||
                        'Failed to create template'
                )
            } finally {
                setIsSaving(false)
            }
        },
        [
            appcode,
            regcode,
            activeGroupCode,
            companycode,
            user,
            queryClient,
            t,
            handleCloseAddModal,
        ]
    )

    // ============ DELETE TEMPLATE ============
    const [deletingTemplate, setDeletingTemplate] =
        useState<ITemplateRow | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)

    const handleDelete = useCallback((template: ITemplateRow) => {
        setDeletingTemplate(template)
    }, [])

    const handleCloseDelete = useCallback(() => {
        setDeletingTemplate(null)
    }, [])

    const handleConfirmDelete = useCallback(async () => {
        if (!deletingTemplate) return

        setIsDeleting(true)
        try {
            await deleteTemplateMaster({
                templateuid: deletingTemplate.templateuid,
                deletedby: user?.email ?? 'System',
            })

            toast.success(
                t(
                    'config.template.deleteSuccess',
                    'Template deleted successfully'
                )
            )
            queryClient.invalidateQueries({
                queryKey: ['template-master', activeGroupCode],
            })
            handleCloseDelete()
        } catch (error: unknown) {
            const err = error as {
                response?: {
                    data?: { statusMsg?: string; message?: string }
                }
                message?: string
            }
            toast.error(
                err?.response?.data?.statusMsg ||
                    err?.response?.data?.message ||
                    err?.message ||
                    'Failed to delete template'
            )
        } finally {
            setIsDeleting(false)
        }
    }, [
        deletingTemplate,
        user,
        activeGroupCode,
        queryClient,
        t,
        handleCloseDelete,
    ])

    // ============ ROW CLICK (navigate) ============
    const handleRowClick = useCallback(
        (template: ITemplateRow) => {
            // Store templateuid in selectedConfig for use in detail page APIs
            useAuthStore.getState().setSelectedConfig({
                ...getSelectedConfig(),
                templateuid: template.templateuid,
            })

            // Route based on active sub-tab
            let basePath: string
            if (activeGroupCode === 'PRODACCESS') {
                basePath = `/config/template/product/${activeGroupCode}/${template.templateuid}`
            } else if (activeGroupCode === 'PRODCONFIG') {
                basePath = `/config/template/productconfig/${activeGroupCode}/${template.templateuid}`
            } else if (activeGroupCode === 'PROPOSAL') {
                basePath = `/config/template/proposal/${activeGroupCode}/${template.templateuid}`
            } else if (activeGroupCode === 'CONT') {
                basePath = `/config/template/content/${template.templateuid}`
            } else {
                basePath = `/config/template/${activeGroupCode}/${template.templateuid}`
            }

            navigate(basePath, {
                state: {
                    template,
                    subTabKey: hasSubTabs ? activeSubTab : null,
                    groupCode: activeGroupCode,
                },
            })
            if (template.templateuid && template.templatename) {
                sessionStorage.setItem(
                    `template-name-${template.templateuid}`,
                    template.templatename
                )
            }
        },
        [navigate, hasSubTabs, activeSubTab, activeGroupCode]
    )

    return {
        t,
        // Tabs
        tabs,
        activeTab,
        setActiveTab: handleSetActiveTab,
        // Sub-tabs
        hasSubTabs,
        subTabs,
        activeSubTab,
        setActiveSubTab,
        // Search
        searchQuery,
        setSearchQuery,
        // Table
        templates,
        columns,
        searchKeys,
        isLoading,
        // Add modal
        activeTabLabel,
        isAddModalOpen,
        isSaving,
        templateOptions,
        handleAddTemplate,
        handleCloseAddModal,
        handleSaveTemplate,
        // Row click
        handleRowClick,
        // Delete
        deletingTemplate,
        isDeleting,
        handleDelete,
        handleCloseDelete,
        handleConfirmDelete,
    }
}
