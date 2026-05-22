/**
 * Reinsurance Treaties Page
 * Displays proportional and non-proportional treaties
 */
import type { Treaty } from '@/types/reinsurance'
import {
    ChevronLeft,
    ChevronRight,
    Edit,
    Eye,
    FileText,
    Trash2,
} from 'lucide-react'
import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from '@/context/LanguageContext'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { getMasterKeywordValues } from '@/services/masterDataService'
import { RiPageHeader, RiStatusBadge } from '../../shared'
import {
    useTreatiesList,
    useTreatyActions,
    type TreatyStatusFilter,
} from './hooks'
import { AddTreatyModal } from './TreatyDetail/components/AddTreatyModal'
import { ViewTreatyModal } from './TreatyDetail/components/ViewTreatyModal'
import { formatTreatyDate } from './utils'

export function Treaties() {
    const { t } = useTranslation()

    const {
        data,
        isLoading,
        searchTerm,
        setSearchTerm,
        page,
        setPage,
        pageSize,
        statusFilter,
        setStatusFilter,
        refresh,
        activeCount,
        inactiveCount,
        draftCount,
        treatyTypeMasters: treatyTypeMastersForModal,
    } = useTreatiesList()

    const {
        handleView,
        handleEdit,
        handleDelete,
        handleAdd,
        isViewModalOpen,
        setIsViewModalOpen,
        viewFormData,
        viewTreatyStatus,
        viewTreatyTypeMasters,
        isLoadingView,
        handleViewToEdit,
        isEditModalOpen,
        setIsEditModalOpen,
        selectedTreaty,
        initialFormData,
        isSaving,
        reinsurerMasters,
        brokerMasters,
        handleSave,
    } = useTreatyActions({
        onDeleteSuccess: refresh,
        onSaveSuccess: refresh,
    })

    const { data: statusMasterData } = useQuery({
        queryKey: [...queryKeys.masterData.all, 'REINSURANCESTATUS'],
        queryFn: () => getMasterKeywordValues(['REINSURANCESTATUS']),
        ...CACHE_TIMES.LONG,
    })

    const getStatusLabel = (status: string) =>
        statusMasterData
            ?.getValues('REINSURANCESTATUS')
            .find((v) => v.keywordvalue === status)?.keyworddisplay

    const STATUS_BADGE_MAP: Record<string, string> = {
        ACTV: 'active',
        INACTV: 'inactive',
        DRAFT: 'draft',
    }

    const tabs = useMemo(
        () => [
            { id: 'all', label: 'ALL', color: 'slate' },
            {
                id: 'ACTV',
                label: 'ACTIVE',
                count: activeCount,
                color: 'emerald',
            },
            {
                id: 'INACTV',
                label: 'INACTIVE',
                count: inactiveCount,
                color: 'gray',
            },
            { id: 'DRAFT', label: 'DRAFT', count: draftCount, color: 'amber' },
        ],
        [activeCount, inactiveCount, draftCount]
    )

    const start = (page - 1) * pageSize + 1
    const end = Math.min(page * pageSize, data.total)

    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title={t('reinsurance.pages.treaties.title', 'Treaties')}
                subtitle={t(
                    'reinsurance.pages.treaties.subtitle',
                    'Manage reinsurance treaties'
                )}
                icon={FileText}
                searchPlaceholder={t(
                    'reinsurance.pages.treaties.searchPlaceholder',
                    'Search treaties...'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                onAdd={handleAdd}
                addLabel={t('reinsurance.pages.treaties.addNew', 'New Treaty')}
                onRefresh={refresh}
            />

            {/* Status Tabs */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700/50 rounded-lg p-1 w-fit mb-3">
                {tabs.map((tab) => {
                    const isActive = statusFilter === tab.id
                    const badgeColors: Record<string, string> = {
                        emerald: isActive
                            ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                            : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400',
                        amber: isActive
                            ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                            : 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400',
                        gray: isActive
                            ? 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                            : 'bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400',
                        slate: isActive
                            ? 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            : 'bg-slate-200 dark:bg-slate-600 text-slate-500 dark:text-slate-400',
                    }
                    const tabTextColors: Record<string, string> = {
                        emerald: isActive
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400',
                        amber: isActive
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400',
                        gray: isActive
                            ? 'text-gray-700 dark:text-gray-200'
                            : 'text-slate-500 dark:text-slate-400 hover:text-gray-600 dark:hover:text-gray-300',
                        slate: isActive
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300',
                    }
                    return (
                        <button
                            key={tab.id}
                            onClick={() => {
                                setStatusFilter(tab.id as TreatyStatusFilter)
                                setPage(1)
                            }}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                                isActive
                                    ? 'bg-white dark:bg-slate-800 shadow-sm'
                                    : ''
                            } ${tabTextColors[tab.color]}`}
                        >
                            {tab.label}
                            {tab.count !== undefined && (
                                <span
                                    className={`px-1.5 py-0.5 rounded-full text-xs font-medium leading-none ${badgeColors[tab.color]}`}
                                >
                                    {tab.count}
                                </span>
                            )}
                        </button>
                    )
                })}
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50">
                                {[
                                    'Treaty',
                                    'Period',
                                    'Category',
                                    'Status',
                                    '',
                                ].map((h, i) => (
                                    <th
                                        key={i}
                                        className={`text-left px-3 py-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider ${i === 4 ? 'w-20' : ''}`}
                                    >
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-xs">
                            {isLoading ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-4 py-8 text-center"
                                    >
                                        <div className="flex items-center justify-center gap-2 text-slate-500 dark:text-slate-400 text-xs">
                                            <div className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                                            {t('common.loading', 'Loading...')}
                                        </div>
                                    </td>
                                </tr>
                            ) : data.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-4 py-8 text-center"
                                    >
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {t(
                                                'reinsurance.pages.treaties.noData',
                                                'No treaties found'
                                            )}
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                data.data.map((item: Treaty) => (
                                    <tr
                                        key={item.id}
                                        onClick={() => handleView(item)}
                                        className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer"
                                    >
                                        {/* Treaty */}
                                        <td className="px-3 py-1.5">
                                            <div className="font-medium text-slate-900 dark:text-white leading-tight">
                                                {item.treatyName}
                                            </div>
                                            <div className="text-slate-500 dark:text-slate-400 leading-tight">
                                                {item.treatyCode}
                                            </div>
                                        </td>
                                        {/* Period */}
                                        <td className="px-3 py-1.5">
                                            <div className="text-slate-900 dark:text-white leading-tight whitespace-nowrap">
                                                <span className="text-slate-500 dark:text-slate-400">
                                                    Effective:{' '}
                                                </span>
                                                {item.effectiveFrom
                                                    ? formatTreatyDate(
                                                          item.effectiveFrom
                                                      )
                                                    : '—'}
                                                {item.effectiveTo
                                                    ? ` – ${formatTreatyDate(item.effectiveTo)}`
                                                    : ''}
                                            </div>
                                            {(item.uwFrom || item.uwTo) && (
                                                <div className="text-slate-500 dark:text-slate-400 leading-tight whitespace-nowrap">
                                                    <span>UW: </span>
                                                    {item.uwFrom
                                                        ? formatTreatyDate(
                                                              item.uwFrom
                                                          )
                                                        : '—'}
                                                    {item.uwTo
                                                        ? ` – ${formatTreatyDate(item.uwTo)}`
                                                        : ''}
                                                </div>
                                            )}
                                        </td>
                                        {/* Category */}
                                        <td className="px-3 py-1.5">
                                            {item.treatyType ===
                                            'proportional' ? (
                                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                                                    Proportional
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300">
                                                    Non-Proportional
                                                </span>
                                            )}
                                        </td>
                                        {/* Status */}
                                        <td className="px-3 py-1.5">
                                            <RiStatusBadge
                                                status={
                                                    STATUS_BADGE_MAP[
                                                        item.status
                                                    ] ?? item.status
                                                }
                                                label={getStatusLabel(
                                                    item.status
                                                )}
                                                size="sm"
                                            />
                                        </td>
                                        {/* Actions */}
                                        <td
                                            className="px-2 py-1.5"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <div className="flex items-center gap-1">
                                                <button
                                                    onClick={() =>
                                                        handleView(item)
                                                    }
                                                    className="p-1 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors rounded"
                                                    title="View"
                                                >
                                                    <Eye className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    onClick={() =>
                                                        handleEdit(item)
                                                    }
                                                    className="p-1 text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 transition-colors rounded"
                                                    title="Edit"
                                                >
                                                    <Edit className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    onClick={() =>
                                                        handleDelete(item)
                                                    }
                                                    className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors rounded"
                                                    title="Delete"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {data.total > 0 && (
                    <div className="flex items-center justify-between px-3 py-2 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/30">
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            {start}–{end} of {data.total} treaties
                        </span>
                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => setPage(page - 1)}
                                disabled={page === 1}
                                className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setPage(page + 1)}
                                disabled={page >= data.totalPages}
                                className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <ViewTreatyModal
                isOpen={isViewModalOpen}
                formData={viewFormData}
                treatyStatus={viewTreatyStatus}
                treatyTypeMasters={viewTreatyTypeMasters}
                isLoading={isLoadingView}
                onClose={() => setIsViewModalOpen(false)}
                onEdit={handleViewToEdit}
            />

            <AddTreatyModal
                isOpen={isEditModalOpen}
                treaty={selectedTreaty}
                initialFormData={initialFormData}
                isSaving={isSaving}
                treatyTypeMasters={treatyTypeMastersForModal}
                reinsurerMasters={reinsurerMasters}
                brokerMasters={brokerMasters}
                onClose={() => setIsEditModalOpen(false)}
                onSave={handleSave}
            />
        </div>
    )
}

export default Treaties
