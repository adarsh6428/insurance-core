import { useLanguage } from '@/context/LanguageContext'
import type { Period } from '@/types/reinsurance'
import { useMemo } from 'react'
import { Calendar, CheckCircle, Lock, Star } from 'lucide-react'
import {
    ActiveBadge,
    deleteAction,
    editAction,
    RiDataTable,
    RiPageHeader,
    viewAction,
    type Column,
} from '../../shared'
import {
    PeriodDeleteModal,
    PeriodEditModal,
    PeriodViewModal,
} from './Components'
import { usePeriods } from './hooks/usePeriods'

const PERIOD_TYPE_FILTER_OPTIONS = [
    { value: '', label: 'All Periods' },
    { value: 'accountingyear', label: 'Accounting Year' },
    { value: 'uwyear', label: 'Underwriting Year' },
    { value: 'accountingperiod', label: 'Accounting Period' },
]

const formatDate = (date: string) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

const getPeriodTypeLabel = (typeCode?: string) => {
    switch (typeCode) {
        case 'accountingyear':
            return 'Accounting Year'
        case 'uwyear':
            return 'UW Year'
        case 'accountingperiod':
            return 'Acc. Period'
        default:
            return typeCode || '-'
    }
}

export function Periods() {
    const { t } = useLanguage()
    const {
        // List state
        data,
        page,
        setPage,
        pageSize,
        setPageSize,
        isLoading,
        searchTerm,
        setSearchTerm,
        periodTypeFilter,
        setPeriodTypeFilter,
        loadData,

        // View modal
        viewModalOpen,
        selectedPeriod,
        openViewModal,
        closeViewModal,
        switchToEditMode,

        // Edit modal
        editModalOpen,
        editingPeriod,
        formData,
        formErrors,
        isSaving,
        openEditModal,
        closeEditModal,
        updateFormField,
        handleSave,

        // Delete modal
        deleteModalOpen,
        deletingPeriod,
        isDeleting,
        openDeleteModal,
        closeDeleteModal,
        handleDelete,
    } = usePeriods()

    const tableData = useMemo(
        () =>
            data.data.map((period): Period & { id: string } => ({ ...period })),
        [data.data]
    )

    const columns: Column<Period & { id: string }>[] = [
        {
            key: 'periodCode',
            header: t('reinsurance.common.code', 'Code'),
            width: '14%',
            render: (item) => (
                <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded">
                        {item.periodCode}
                    </span>
                    {item.isCurrent && (
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                    )}
                </div>
            ),
        },
        {
            key: 'periodName',
            header: t('reinsurance.pages.periods.periodName', 'Period Name'),
            width: '28%',
            render: (item) => (
                <span className="font-medium text-gray-900 dark:text-white">
                    {item.periodName}
                </span>
            ),
        },
        {
            key: 'periodTypeCode',
            header: t('reinsurance.pages.periods.type', 'Type'),
            width: '16%',
            render: (item) => (
                <span className="text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                    {getPeriodTypeLabel(item.periodTypeCode)}
                </span>
            ),
        },
        {
            key: 'startDate',
            header: t('reinsurance.pages.periods.dateRange', 'Date Range'),
            width: '24%',
            render: (item) => (
                <span className="text-xs text-gray-600 dark:text-gray-400">
                    {formatDate(item.startDate)} – {formatDate(item.endDate)}
                </span>
            ),
        },
        {
            key: 'isClosed',
            header: t('reinsurance.common.status', 'Status'),
            width: '18%',
            render: (item) => (
                <div className="flex items-center gap-1.5 flex-wrap">
                    {item.isClosed ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300">
                            <Lock className="w-3 h-3" />
                            Closed
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300">
                            <CheckCircle className="w-3 h-3" />
                            Open
                        </span>
                    )}
                    {!item.isActive && <ActiveBadge isActive={false} />}
                </div>
            ),
        },
    ]

    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title={t('reinsurance.pages.periods.title', 'Periods')}
                subtitle={
                    isLoading
                        ? t(
                              'reinsurance.pages.periods.subtitle',
                              'Manage periods'
                          )
                        : `${data.total} ${t('reinsurance.pages.periods.subtitle', 'periods')}`
                }
                icon={Calendar}
                searchPlaceholder={t(
                    'reinsurance.pages.periods.search',
                    'Search periods...'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                onAdd={() => openEditModal()}
                addLabel={t('reinsurance.pages.periods.addNew', 'Add Period')}
                onRefresh={loadData}
                filterOptions={PERIOD_TYPE_FILTER_OPTIONS}
                selectedFilter={periodTypeFilter}
                onFilterChange={(value) => {
                    setPeriodTypeFilter(
                        (value || '') as typeof periodTypeFilter
                    )
                    setPage(1)
                }}
                filterPlaceholder={t(
                    'reinsurance.pages.periods.filterByType',
                    'Filter by type'
                )}
            />

            <RiDataTable
                data={tableData}
                columns={columns}
                isLoading={isLoading}
                compact
                page={page}
                pageSize={pageSize}
                total={data.total}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                actions={[
                    viewAction<Period & { id: string }>((item) =>
                        openViewModal(item)
                    ),
                    editAction<Period & { id: string }>((item) =>
                        openEditModal(item)
                    ),
                    deleteAction<Period & { id: string }>((item) =>
                        openDeleteModal(item)
                    ),
                ]}
                onRowClick={(item) => openViewModal(item)}
                emptyMessage={
                    searchTerm
                        ? t(
                              'reinsurance.pages.periods.noMatch',
                              'No periods match "{{term}}"',
                              { term: searchTerm }
                          )
                        : t(
                              'reinsurance.pages.periods.noData',
                              'No periods found'
                          )
                }
            />

            {/* View Modal */}
            <PeriodViewModal
                isOpen={viewModalOpen}
                period={selectedPeriod}
                onClose={closeViewModal}
                onEdit={switchToEditMode}
            />

            {/* Edit Modal */}
            <PeriodEditModal
                isOpen={editModalOpen}
                editingPeriod={editingPeriod}
                formData={formData}
                formErrors={formErrors}
                isSaving={isSaving}
                onClose={closeEditModal}
                onSave={handleSave}
                onUpdateField={updateFormField}
            />

            {/* Delete Modal */}
            <PeriodDeleteModal
                isOpen={deleteModalOpen}
                period={deletingPeriod}
                isDeleting={isDeleting}
                onClose={closeDeleteModal}
                onConfirm={handleDelete}
            />
        </div>
    )
}

export default Periods
