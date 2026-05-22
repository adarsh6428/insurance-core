/**
 * Partner Configuration List Page
 * Displays and manages partner (insurance broker) configuration
 */

import { useState, useMemo, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
    Plus,
    Edit3,
    Trash2,
    Users,
    Settings2,
    Power,
    PowerOff,
    CheckCircle2,
    Shield,
    AlertTriangle,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { IconButton, Tooltip } from '@/components/ui'
import { ConfirmModal } from '@/components/ui/Modal'
import { DraggableTable } from '@/components/ui/DraggableTable'
import type {
    IDraggableColumn,
    IDraggableTableConfig,
    IDraggablePaginationConfig,
} from '@/components/ui/DraggableTable'
import { ListingHeader } from '@/components/ui/ListingHeader'
import type { ListingAction } from '@/components/ui/ListingHeader'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'
import { getSelectedConfig } from '@/store/authStore'
import {
    usePartnerList,
    useDeletePartner,
    useActivatePartner,
    partnerQueryKeys,
} from '../hooks/usePartnerConfig'
import {
    useGetTemplateAssignments,
    useSaveUpdateTemplateAssignment,
    deleteTemplateAssignment,
} from '../services/Source/sourceService'
import { SourceTemplateModal } from '../components/Source/SourceTemplateModal'
import { TEMPLATE_SECTIONS } from '../hooks/Source/useSourceConfig'
import type {
    ISaveUpdateTemplateAssignmentPayload,
    IDeleteTemplateAssignmentPayload,
    ITemplateAssignmentItem,
    ITemplateMasterItem,
} from '../types/Source/source.types'
import type { IPartnerMaster } from '../types/partner.types'
import { PartnerEditor } from '../components/PartnerEditor'

// ============================================================================
// Table Config
// ============================================================================

const TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enableExpandableRows: false,
    enablePagination: true,
}

const PAGINATION_CONFIG: IDraggablePaginationConfig = {
    type: 'arrowpage',
    pageSize: 10,
}

// ============================================================================
// Status Badge Component
// ============================================================================

const StatusBadge: React.FC<{ isActive: boolean }> = ({ isActive }) => {
    const { t } = useTranslation()
    return (
        <span
            className={clsx(
                'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium',
                isActive
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
            )}
        >
            {isActive ? (
                <>
                    <Power className="w-3 h-3" />
                    {t('common.active', 'Active')}
                </>
            ) : (
                <>
                    <PowerOff className="w-3 h-3" />
                    {t('common.inactive', 'Inactive')}
                </>
            )}
        </span>
    )
}

const SetupBadge: React.FC<{ isCompleted: boolean }> = ({ isCompleted }) => {
    const { t } = useTranslation()
    return (
        <span
            className={clsx(
                'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium',
                isCompleted
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                    : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
            )}
        >
            {isCompleted ? (
                <>
                    <CheckCircle2 className="w-3 h-3" />
                    {t('common.complete', 'Complete')}
                </>
            ) : (
                <>
                    <Shield className="w-3 h-3" />
                    {t('common.pending', 'Pending')}
                </>
            )}
        </span>
    )
}

// ============================================================================
// Table Columns Hook
// ============================================================================

function usePartnerColumns(
    handleEdit: (item: IPartnerMaster) => void,
    handleDelete: (item: IPartnerMaster) => void,
    handleAttributes: (item: IPartnerMaster) => void,
    handleToggleActive: (item: IPartnerMaster) => void,
    handleMapTemplate: (item: IPartnerMaster) => void,
    templateCounts: Record<string, number>
): IDraggableColumn<IPartnerMaster>[] {
    const { t } = useTranslation()

    return useMemo(
        () => [
            {
                key: 'partnername',
                header: t('config.partner.colName', 'Partner'),
                render: (item) => (
                    <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center shrink-0">
                            <Users className="w-3 h-3 text-primary-600 dark:text-primary-400" />
                        </div>
                        <span className="text-sm font-medium text-gray-900 dark:text-white truncate">
                            {item.partnername}
                        </span>
                        <span className="text-2xs text-gray-400 dark:text-gray-500 shrink-0">
                            {item.partnercode}
                        </span>
                    </div>
                ),
            },
            {
                key: 'partnerkey',
                header: t('config.partner.colKey', 'Partner Key'),
                width: '140px',
                render: (item) => (
                    <span className="text-sm text-gray-600 dark:text-gray-400 font-mono">
                        {item.partnerkey || '-'}
                    </span>
                ),
            },
            // {
            //     key: 'channeltype',
            //     header: t('config.partner.colChannel', 'Channel'),
            //     width: '120px',
            //     render: (item) => (
            //         <span className="text-sm text-gray-600 dark:text-gray-400">
            //             {item.channeltype || '-'}
            //         </span>
            //     ),
            //     hideOnMobile: true,
            // },
            {
                key: 'isactive',
                header: t('config.partner.colStatus', 'Status'),
                width: '120px',
                render: (item) => <StatusBadge isActive={item.isactive} />,
            },
            {
                key: 'issetupcompleted',
                header: t('config.partner.colSetup', 'Setup'),
                width: '140px',
                render: (item) => (
                    <SetupBadge isCompleted={item.issetupcompleted} />
                ),
                hideOnMobile: true,
            },
            // {
            //     key: 'template',
            //     header: t('config.source.template', 'Template'),
            //     width: '120px',
            //     render: (item) => {
            //         const count = templateCounts[item.partnerid] ?? 0
            //         return (
            //             <span
            //                 className="inline-flex items-center gap-1.5 cursor-pointer"
            //                 onClick={() => handleMapTemplate(item)}
            //             >
            //                 {count > 0 ? (
            //                     <>
            //                         <span className="text-sm font-bold text-primary-600">
            //                             {count}
            //                         </span>
            //                         <span className="text-2xs text-slate-400 font-medium">
            //                             {t('config.source.mapped', 'mapped')}
            //                         </span>
            //                     </>
            //                 ) : (
            //                     <>
            //                         <Map className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
            //                         <span className="text-xs font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300">
            //                             {t('common.map', 'Map')}
            //                         </span>
            //                     </>
            //                 )}
            //             </span>
            //         )
            //     },
            //     hideOnMobile: true,
            // },
            {
                key: 'actions',
                header: t('common.actions', 'Actions'),
                align: 'right',
                width: '180px',
                render: (item) => (
                    <div className="flex items-center justify-end gap-1">
                        <Tooltip
                            content={t(
                                'config.partner.viewPartner',
                                'View partner'
                            )}
                        >
                            <IconButton
                                icon={<Settings2 className="w-4 h-4" />}
                                onClick={() => handleAttributes(item)}
                                variant="ghost"
                                size="sm"
                                aria-label={t(
                                    'config.partner.viewPartner',
                                    'View partner'
                                )}
                                className="text-slate-400 hover:text-blue-500"
                            />
                        </Tooltip>
                        <Tooltip
                            content={t(
                                'config.partner.activateDeactivate',
                                'Activate/Deactivate Partner'
                            )}
                        >
                            <IconButton
                                icon={
                                    item.isactive ? (
                                        <PowerOff className="w-4 h-4" />
                                    ) : (
                                        <Power className="w-4 h-4" />
                                    )
                                }
                                onClick={() => handleToggleActive(item)}
                                variant="ghost"
                                size="sm"
                                aria-label={t(
                                    'config.partner.activateDeactivate',
                                    'Activate/Deactivate Partner'
                                )}
                                className={clsx(
                                    item.isactive
                                        ? 'text-slate-400 hover:text-amber-500'
                                        : 'text-slate-400 hover:text-emerald-500'
                                )}
                            />
                        </Tooltip>
                        <Tooltip content={t('common.edit', 'Edit')}>
                            <IconButton
                                icon={<Edit3 className="w-4 h-4" />}
                                onClick={() => handleEdit(item)}
                                variant="ghost"
                                size="sm"
                                aria-label={t('common.edit', 'Edit')}
                                className="text-slate-400 hover:text-primary-500"
                            />
                        </Tooltip>
                        <Tooltip content={t('common.delete', 'Delete')}>
                            <IconButton
                                icon={<Trash2 className="w-4 h-4" />}
                                onClick={() => handleDelete(item)}
                                variant="ghost"
                                size="sm"
                                aria-label={t('common.delete', 'Delete')}
                                className="text-slate-400 hover:text-red-500"
                            />
                        </Tooltip>
                    </div>
                ),
            },
        ],
        [
            t,
            handleEdit,
            handleDelete,
            handleAttributes,
            handleToggleActive,
            handleMapTemplate,
            templateCounts,
        ]
    )
}

// ============================================================================
// Main Component
// ============================================================================

export function PartnerConfigList() {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedbackContext()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const { companycode } = getSelectedConfig()

    // Filter state
    const [searchTerm, setSearchTerm] = useState('')
    const [activeFilter, setActiveFilter] = useState<string>('all')

    // Editor state
    const [showEditor, setShowEditor] = useState(false)
    const [editingPartner, setEditingPartner] = useState<IPartnerMaster | null>(
        null
    )

    // Delete state
    const [deletingPartner, setDeletingPartner] =
        useState<IPartnerMaster | null>(null)

    // Template modal state
    const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false)
    const [mappingPartner, setMappingPartner] = useState<IPartnerMaster | null>(
        null
    )
    const [pendingMap, setPendingMap] = useState<Record<string, string | null>>(
        {}
    )
    const [activatedSections, setActivatedSections] = useState<Set<string>>(
        new Set()
    )
    const [searchMap, setSearchMap] = useState<Record<string, string>>({})
    const [editingSections, setEditingSections] = useState<Set<string>>(
        new Set()
    )
    const [hasSyncedAssignments, setHasSyncedAssignments] = useState(false)
    // Track mapped template counts per partner (partnerId -> count)
    const [templateCounts, setTemplateCounts] = useState<
        Record<string, number>
    >({})

    const mappingPartnerId = mappingPartner?.partnerid ?? ''
    const isModalEnabled = isTemplateModalOpen && !!mappingPartner

    // Query
    const { data: partners, isLoading } = usePartnerList()
    const deleteMutation = useDeletePartner()
    const activateMutation = useActivatePartner()

    // ============ Template Assignment Queries ============
    const jourQuery = useGetTemplateAssignments(
        {
            companycode,
            filterparam: {
                referencetype: 'partner',
                referenceid: mappingPartnerId,
                templatetypecode: null,
                templategroupcode: TEMPLATE_SECTIONS[0].groupCode,
            },
            templateids: [],
        },
        isModalEnabled
    )
    const prodAccessQuery = useGetTemplateAssignments(
        {
            companycode,
            filterparam: {
                referencetype: 'partner',
                referenceid: mappingPartnerId,
                templatetypecode: null,
                templategroupcode: TEMPLATE_SECTIONS[1].groupCode,
            },
            templateids: [],
        },
        isModalEnabled
    )
    const prodConfigQuery = useGetTemplateAssignments(
        {
            companycode,
            filterparam: {
                referencetype: 'partner',
                referenceid: mappingPartnerId,
                templatetypecode: null,
                templategroupcode: TEMPLATE_SECTIONS[2].groupCode,
            },
            templateids: [],
        },
        isModalEnabled
    )
    const proposalQuery = useGetTemplateAssignments(
        {
            companycode,
            filterparam: {
                referencetype: 'partner',
                referenceid: mappingPartnerId,
                templatetypecode: null,
                templategroupcode: TEMPLATE_SECTIONS[3].groupCode,
            },
            templateids: [],
        },
        isModalEnabled
    )
    const contentQuery = useGetTemplateAssignments(
        {
            companycode,
            filterparam: {
                referencetype: 'partner',
                referenceid: mappingPartnerId,
                templatetypecode: null,
                templategroupcode: TEMPLATE_SECTIONS[4].groupCode,
            },
            templateids: [],
        },
        isModalEnabled
    )

    const sectionQueries = useMemo(
        () => [
            jourQuery,
            prodAccessQuery,
            prodConfigQuery,
            proposalQuery,
            contentQuery,
        ],
        [
            jourQuery,
            prodAccessQuery,
            prodConfigQuery,
            proposalQuery,
            contentQuery,
        ]
    )
    const isLoadingAssignments = sectionQueries.some((q) => q.isLoading)

    const { savedMap, savedIdMap } = useMemo(() => {
        const nameMap: Record<string, string | null> = {}
        const idMap: Record<string, string | null> = {}
        TEMPLATE_SECTIONS.forEach((section, idx) => {
            const items: ITemplateAssignmentItem[] =
                sectionQueries[idx]?.data?.data?.response ?? []
            if (Array.isArray(items) && items.length > 0) {
                nameMap[section.key] = items[0].templatename
                idMap[section.key] = items[0].fktemplateid
            } else {
                nameMap[section.key] = null
                idMap[section.key] = null
            }
        })
        return { savedMap: nameMap, savedIdMap: idMap }
    }, [sectionQueries])

    const hasChanged = useMemo(() => {
        for (const s of TEMPLATE_SECTIONS) {
            const pendingVal = pendingMap[s.key] || null
            const savedVal = savedMap[s.key] || null
            if (pendingVal !== savedVal) return true
        }
        return false
    }, [pendingMap, savedMap])

    const mappedCount = useMemo(
        () => TEMPLATE_SECTIONS.filter((s) => !!pendingMap[s.key]).length,
        [pendingMap]
    )

    const activateSection = useCallback((key: string) => {
        setActivatedSections((prev) => {
            if (prev.has(key)) return prev
            const next = new Set(prev)
            next.add(key)
            return next
        })
    }, [])

    const handleDropdownSelect = useCallback(
        (sectionKey: string) => (value: string) => {
            setPendingMap((prev) => ({ ...prev, [sectionKey]: value || null }))
            if (value) {
                setEditingSections((prev) => {
                    if (!prev.has(sectionKey)) return prev
                    const next = new Set(prev)
                    next.delete(sectionKey)
                    return next
                })
            }
        },
        []
    )

    const handleStartEdit = useCallback(
        (key: string) => {
            activateSection(key)
            setEditingSections((prev) => {
                const next = new Set(prev)
                next.add(key)
                return next
            })
        },
        [activateSection]
    )

    const handleSearchTemplate = useCallback((key: string, term: string) => {
        setSearchMap((prev) => ({ ...prev, [key]: term }))
    }, [])

    // Sync pendingMap when savedMap loads
    useEffect(() => {
        if (
            !isTemplateModalOpen ||
            !mappingPartner ||
            isLoadingAssignments ||
            hasSyncedAssignments
        )
            return
        setPendingMap({ ...savedMap })
        const hasAny = Object.values(savedMap).some((v) => !!v)
        setActivatedSections(
            hasAny ? new Set(TEMPLATE_SECTIONS.map((s) => s.key)) : new Set()
        )
        // Record fetched count for this partner
        const count = Object.values(savedMap).filter((v) => !!v).length
        setTemplateCounts((prev) => ({
            ...prev,
            [mappingPartner.partnerid]: count,
        }))
        setHasSyncedAssignments(true)
    }, [
        isTemplateModalOpen,
        mappingPartner,
        savedMap,
        isLoadingAssignments,
        hasSyncedAssignments,
    ])

    // Reset UI state on modal open/close
    useEffect(() => {
        if (!isTemplateModalOpen) {
            setHasSyncedAssignments(false)
            return
        }
        setSearchMap({})
        setEditingSections(new Set())
        queryClient.removeQueries({ queryKey: ['template-master'] })
    }, [isTemplateModalOpen, queryClient])

    // Save template mutation
    const { saveUpdateTemplateAssignment, isPending: isSavingTemplate } =
        useSaveUpdateTemplateAssignment({
            onSuccess: () => {
                if (mappingPartner) {
                    setTemplateCounts((prev) => ({
                        ...prev,
                        [mappingPartner.partnerid]: mappedCount,
                    }))
                }
                showSuccess(
                    t(
                        'config.source.templateMappedSuccess',
                        'Template mapped successfully'
                    )
                )
                setIsTemplateModalOpen(false)
                setMappingPartner(null)
            },
        })

    const handleTemplateSave = useCallback(async () => {
        if (!mappingPartner) return

        const savePayloads: ISaveUpdateTemplateAssignmentPayload[] = []
        const deletePayloads: IDeleteTemplateAssignmentPayload[] = []

        for (const section of TEMPLATE_SECTIONS) {
            const pendingVal = pendingMap[section.key] || null
            const savedVal = savedMap[section.key] || null
            const savedId = savedIdMap[section.key] || null

            if (!pendingVal && savedVal && savedId) {
                deletePayloads.push({
                    req: {
                        tablename: 'templateassignment',
                        conditions: `templateid = '${savedId}'`,
                        databasename: 'buysellconfig',
                    },
                    methodname: 'DeleteData',
                    // this is removed beacuse we dont need pass now.
                    // param: {
                    //     servicecode: 'BUYSELLCONFIG',
                    //     wherecondition: `templateid = '${savedId}'`,
                    // },
                })
                continue
            }

            if (pendingVal && pendingVal !== savedVal) {
                const cacheData = queryClient.getQueryData([
                    'template-master',
                    section.groupCode,
                    section.templatetypecode ?? null,
                ]) as
                    | { data?: { response?: ITemplateMasterItem[] } }
                    | undefined
                const templates = Array.isArray(cacheData?.data?.response)
                    ? cacheData.data.response.filter(
                          (item: ITemplateMasterItem) => !item.isdeleted
                      )
                    : []
                const template = templates.find(
                    (tmpl: ITemplateMasterItem) =>
                        tmpl.templatename === pendingVal
                )
                if (!template) continue

                savePayloads.push({
                    templateid: template.templateuid,
                    companycode,
                    fktemplatetypecode: null,
                    fktemplategroupcode: section.groupCode,
                    references: [
                        {
                            referencetype: 'partner',
                            referenceid: mappingPartnerId,
                        },
                    ],
                })
            }
        }

        if (savePayloads.length === 0 && deletePayloads.length === 0) {
            setIsTemplateModalOpen(false)
            setMappingPartner(null)
            return
        }

        try {
            if (deletePayloads.length > 0) {
                await Promise.all(
                    deletePayloads.map((p) => deleteTemplateAssignment(p))
                )
            }
            if (savePayloads.length > 0) {
                saveUpdateTemplateAssignment(savePayloads)
                return
            }
            queryClient.invalidateQueries({
                queryKey: ['template-assignments'],
            })
            queryClient.invalidateQueries({ queryKey: partnerQueryKeys.all })
            if (mappingPartner) {
                setTemplateCounts((prev) => ({
                    ...prev,
                    [mappingPartner.partnerid]: mappedCount,
                }))
            }
            showSuccess(
                t(
                    'config.source.templateMappingUpdated',
                    'Template mapping updated successfully'
                )
            )
            setIsTemplateModalOpen(false)
            setMappingPartner(null)
        } catch {
            showError(
                t(
                    'config.source.templateAssignmentFailed',
                    'Failed to update template assignment. Please try again.'
                )
            )
        }
    }, [
        mappingPartner,
        mappingPartnerId,
        pendingMap,
        savedMap,
        savedIdMap,
        companycode,
        queryClient,
        saveUpdateTemplateAssignment,
        showSuccess,
        showError,
        t,
    ])

    // Filtered data (text search handled by DraggableTable)
    const filteredPartners = useMemo(() => {
        const all = partners || []
        if (activeFilter === 'active') return all.filter((p) => p.isactive)
        if (activeFilter === 'inactive') return all.filter((p) => !p.isactive)
        return all
    }, [partners, activeFilter])

    // Handlers
    const handleAdd = useCallback(() => {
        setEditingPartner(null)
        setShowEditor(true)
    }, [])

    const handleEdit = useCallback((item: IPartnerMaster) => {
        setEditingPartner(item)
        setShowEditor(true)
    }, [])

    const handleDelete = useCallback((item: IPartnerMaster) => {
        setDeletingPartner(item)
    }, [])

    const handleAttributes = useCallback(
        (item: IPartnerMaster) => {
            navigate(`/config/partner-config/${item.partnerid}/attributes`)
        },
        [navigate]
    )

    const handleToggleActive = useCallback(
        async (item: IPartnerMaster) => {
            try {
                await activateMutation.mutateAsync({
                    partnerid: item.partnerid,
                    isactive: !item.isactive,
                    partnerkey: item.partnerkey ?? '',
                    channeltype: item.channeltype ?? '',
                    companycode: companycode ?? '',
                })
                showSuccess(
                    item.isactive
                        ? t(
                              'config.partner.deactivateSuccess',
                              'Partner deactivated'
                          )
                        : t(
                              'config.partner.activateSuccess',
                              'Partner activated'
                          )
                )
            } catch {
                showError(
                    t(
                        'config.partner.toggleError',
                        'Failed to update partner status'
                    )
                )
            }
        },
        [activateMutation, showSuccess, showError, t]
    )

    const handleMapTemplate = useCallback((item: IPartnerMaster) => {
        setMappingPartner(item)
        setIsTemplateModalOpen(true)
    }, [])

    const confirmDelete = async () => {
        if (!deletingPartner) return
        try {
            await deleteMutation.mutateAsync(deletingPartner.partnerid)
            showSuccess(
                t(
                    'config.partner.deleteSuccess',
                    'Partner deleted successfully'
                )
            )
            setDeletingPartner(null)
        } catch {
            showError(
                t('config.partner.deleteError', 'Failed to delete partner')
            )
        }
    }

    const columns = usePartnerColumns(
        handleEdit,
        handleDelete,
        handleAttributes,
        handleToggleActive,
        handleMapTemplate,
        templateCounts
    )

    // Listing actions
    const actions: ListingAction[] = [
        {
            key: 'add',
            label: t('config.partner.addPartner', 'Add Partner'),
            icon: <Plus className="w-4 h-4" />,
            onClick: handleAdd,
            variant: 'primary',
        },
    ]

    // Tab groups
    const tabGroups = [
        {
            key: 'status',
            tabs: [
                {
                    id: 'all',
                    label: t('common.all', 'All'),
                    count: partners?.length || 0,
                },
                {
                    id: 'active',
                    label: t('common.active', 'Active'),
                    count: partners?.filter((p) => p.isactive).length || 0,
                },
                {
                    id: 'inactive',
                    label: t('common.inactive', 'Inactive'),
                    count: partners?.filter((p) => !p.isactive).length || 0,
                },
            ],
            activeTab: activeFilter,
            onTabChange: setActiveFilter,
        },
    ]

    return (
        <div className="space-y-4">
            <ListingHeader
                title={t('config.partner.title', 'Partner Configuration')}
                subtitle={t(
                    'config.partner.subtitle',
                    'Manage insurance broker partners, their attributes, and activation status'
                )}
                icon={Users}
                actions={actions}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder={t(
                    'config.partner.searchPlaceholder',
                    'Search partners by name, code, or key...'
                )}
                tabGroups={tabGroups}
            />

            {/* Content */}
            <DraggableTable
                columns={columns}
                data={filteredPartners}
                keyExtractor={(item) => item.partnerid}
                config={TABLE_CONFIG}
                pagination={PAGINATION_CONFIG}
                searchTerm={searchTerm}
                searchKeys={['partnername', 'partnercode', 'partnerkey']}
                emptyMessage={t(
                    'config.partner.noPartners',
                    'No partners configured yet.'
                )}
                loading={isLoading}
            />

            {/* Partner Editor */}
            <PartnerEditor
                isOpen={showEditor}
                onClose={() => setShowEditor(false)}
                onSave={() => setShowEditor(false)}
                editPartner={editingPartner}
            />

            {/* Delete Confirmation */}
            <ConfirmModal
                isOpen={!!deletingPartner}
                onClose={() => setDeletingPartner(null)}
                onConfirm={confirmDelete}
                loading={deleteMutation.isPending}
                title={t('config.partner.deleteTitle', 'Delete Partner')}
                message={t(
                    'config.partner.deleteMessage',
                    'Are you sure you want to delete this partner? This action cannot be undone.'
                )}
                variant="danger"
                icon={<AlertTriangle className="w-5 h-5" />}
                confirmText={t('common.delete', 'Delete')}
                cancelText={t('common.cancel', 'Cancel')}
                closeOnBackdropClick
                confirmationName={deletingPartner?.partnername ?? ''}
            />

            {/* Map Template Modal */}
            <SourceTemplateModal
                isOpen={isTemplateModalOpen}
                onClose={() => {
                    setIsTemplateModalOpen(false)
                    setMappingPartner(null)
                }}
                onSave={handleTemplateSave}
                source={
                    mappingPartner
                        ? ({ sourceName: mappingPartner.partnername } as never)
                        : null
                }
                companycode={companycode}
                pendingMap={pendingMap}
                activatedSections={activatedSections}
                searchMap={searchMap}
                editingSections={editingSections}
                savedMap={savedMap}
                hasChanged={hasChanged}
                mappedCount={mappedCount}
                isLoadingAssignments={isLoadingAssignments}
                isSavingTemplate={isSavingTemplate}
                activateSection={activateSection}
                handleDropdownSelect={handleDropdownSelect}
                handleStartEdit={handleStartEdit}
                handleSearch={handleSearchTemplate}
            />
        </div>
    )
}

export default PartnerConfigList
