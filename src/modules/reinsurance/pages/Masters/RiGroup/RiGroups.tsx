/**
 * Reinsurance Groups Master Page
 * Combined view for Proportional and Non-Proportional RI Groups
 */
import type { RIGroup } from '@/types/reinsurance'
import { Briefcase, GitBranch, Info } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import type { Column, FilterGroup } from '../../shared'
import {
    ActiveBadge,
    deleteAction,
    editAction,
    RiDataTable,
    RiPageHeader,
} from '../../shared'
import { RiGroupDeleteModal, RiGroupEditModal } from './Components'
import { useRiGroups } from './hooks/useRiGroups'

export type CombinedGroup = RIGroup

export function RiGroups() {
    const { t } = useTranslation()
    const {
        data,
        isLoading,
        searchTerm,
        setSearchTerm,
        page,
        setPage,
        pageSize,
        setPageSize,
        typeFilter,
        setTypeFilter,
        lobFilter,
        setLobFilter,
        statusFilter,
        setStatusFilter,
        lobList,
        isLoadingLob,
        selectedGroup,
        isEditModalOpen,
        setIsEditModalOpen,
        isDeleteModalOpen,
        setIsDeleteModalOpen,
        formData,
        formErrors,
        isSaving,
        handleAdd,
        handleEdit,
        handleDeleteClick,
        handleUpdateField,
        handleSave,
        handleDeleteConfirm,
        loadData,
    } = useRiGroups()

    const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        })
    }

    const columns: Column<RIGroup>[] = [
        {
            key: 'code',
            header: t('reinsurance.common.code', 'Code'),
            width: '100px',
            sortable: true,
            render: (item) => (
                <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 rounded">
                    {item.groupCode}
                </span>
            ),
        },
        {
            key: 'name',
            header: t('reinsurance.tables.headers.groupName', 'Group Name'),
            sortable: true,
            render: (item) => (
                <div className="flex items-center gap-1">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {item.groupName}
                    </span>
                    {item.description && (
                        <div className="relative group/info self-start mt-0.5">
                            <Info className="w-3 h-3 text-slate-400 dark:text-slate-500 cursor-pointer hover:text-primary-500 dark:hover:text-primary-400 transition-colors" />
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 opacity-0 group-hover/info:opacity-100 transition-opacity pointer-events-none z-20">
                                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg overflow-hidden">
                                    <div className="px-3 py-2 bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
                                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                                            Description
                                        </span>
                                    </div>
                                    <div className="px-3 py-2 text-xs text-slate-700 dark:text-slate-300 whitespace-normal leading-relaxed">
                                        {item.description}
                                    </div>
                                </div>
                                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-200 dark:border-t-slate-700" />
                            </div>
                        </div>
                    )}
                </div>
            ),
        },
        {
            key: 'lob',
            header: t(
                'reinsurance.tables.headers.lineOfBusiness',
                'Line of Business'
            ),
            width: '180px',
            sortable: true,
            render: (item) => {
                const display =
                    lobList.find((l) => l.value === item.lobCode)?.label ||
                    item.lob ||
                    item.lobCode
                return (
                    <div className="flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500 shrink-0" />
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                            {display}
                        </span>
                    </div>
                )
            },
        },
        {
            key: 'groupType',
            header: t('reinsurance.common.type', 'Type'),
            width: '145px',
            render: (item) => {
                const isProportional = item.groupType === 'PROP'
                return (
                    <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            isProportional
                                ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                                : 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
                        }`}
                    >
                        {isProportional
                            ? t(
                                  'reinsurance.pages.riGroups.proportional',
                                  'Proportional'
                              )
                            : t(
                                  'reinsurance.pages.riGroups.nonProportional',
                                  'Non-Proportional'
                              )}
                    </span>
                )
            },
        },
        {
            key: 'effectivePeriod',
            header: t(
                'reinsurance.tables.headers.effectivePeriod',
                'Effective Period'
            ),
            render: (item) => {
                if (!item.effectiveFrom)
                    return (
                        <span className="text-gray-400 dark:text-gray-500">
                            -
                        </span>
                    )
                return (
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                        {formatDate(item.effectiveFrom)} -{' '}
                        {item.effectiveTo
                            ? formatDate(item.effectiveTo)
                            : t('reinsurance.common.ongoing', 'Ongoing')}
                    </div>
                )
            },
        },
        {
            key: 'isActive',
            header: t('reinsurance.common.status', 'Status'),
            width: '100px',
            render: (item) => <ActiveBadge isActive={item.isActive} />,
        },
    ]

    // Filter groups configuration
    const filterGroups: FilterGroup[] = useMemo(
        () => [
            {
                key: 'lob',
                label: t('reinsurance.common.lob', 'LOB'),
                options: lobList.map((lob) => ({
                    label: lob.label,
                    value: lob.value,
                })),
                value: lobFilter,
                onChange: setLobFilter,
                placeholder: t('reinsurance.filters.selectLob', 'Select LOB'),
                isLoading: isLoadingLob,
            },
            {
                key: 'type',
                label: t('reinsurance.common.type', 'Type'),
                options: [
                    {
                        label: t(
                            'reinsurance.pages.riGroups.proportional',
                            'Proportional'
                        ),
                        value: 'PROP',
                    },
                    {
                        label: t(
                            'reinsurance.pages.riGroups.nonProportional',
                            'Non-Proportional'
                        ),
                        value: 'NONPROP',
                    },
                ],
                value: typeFilter,
                onChange: setTypeFilter,
                placeholder: t('reinsurance.filters.selectType', 'Select Type'),
            },
            {
                key: 'status',
                label: t('reinsurance.common.status', 'Status'),
                options: [
                    {
                        label: t('reinsurance.common.active', 'Active'),
                        value: 'active',
                    },
                    {
                        label: t('reinsurance.common.inactive', 'Inactive'),
                        value: 'inactive',
                    },
                ],
                value: statusFilter,
                onChange: setStatusFilter,
                placeholder: t(
                    'reinsurance.filters.selectStatus',
                    'Select Status'
                ),
            },
        ],
        [
            t,
            lobList,
            lobFilter,
            setLobFilter,
            isLoadingLob,
            typeFilter,
            setTypeFilter,
            statusFilter,
            setStatusFilter,
        ]
    )

    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title={t('reinsurance.pages.riGroups.title', 'RI Groups')}
                subtitle={t(
                    'reinsurance.pages.riGroups.subtitle',
                    'Manage proportional and non-proportional reinsurance groups'
                )}
                icon={GitBranch}
                searchPlaceholder={t(
                    'reinsurance.pages.riGroups.searchPlaceholder',
                    'Search groups...'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                onAdd={handleAdd}
                addLabel={t('reinsurance.pages.riGroups.addNew', 'Add Group')}
                onRefresh={loadData}
                filterGroups={filterGroups}
            />

            <RiDataTable
                data={data.data}
                columns={columns}
                isLoading={isLoading}
                compact
                actionsVariant="inline"
                page={page}
                pageSize={pageSize}
                total={data.total}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                actions={[
                    editAction<RIGroup>(handleEdit),
                    deleteAction<RIGroup>(handleDeleteClick),
                ]}
                emptyMessage={t(
                    'reinsurance.pages.riGroups.noData',
                    'No RI groups found'
                )}
            />

            <RiGroupEditModal
                isOpen={isEditModalOpen}
                group={selectedGroup}
                formData={formData}
                formErrors={formErrors}
                isSaving={isSaving}
                onClose={() => setIsEditModalOpen(false)}
                onSave={handleSave}
                onUpdateField={handleUpdateField}
            />

            <RiGroupDeleteModal
                isOpen={isDeleteModalOpen}
                group={selectedGroup}
                isDeleting={isSaving}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleDeleteConfirm}
            />
        </div>
    )
}

export default RiGroups
