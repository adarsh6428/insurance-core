/**
 * Bank Master Page - IFSC Master listing with Add/Edit/Delete
 * Sidebar filters hit backend API (server-side); quick search filters client-side.
 * All pagination is client-side since GetBankMaster doesn't support STARTFROM/NOOFRECORD.
 */
import React, { useCallback, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useListingFilters } from '@/hooks/useListingFilters'
import { useListingExport } from '@/hooks/useListingExport'
import {
    Download,
    RefreshCw,
    Plus,
    Landmark,
    Pencil,
    Trash2,
    Eye,
    Power,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Table, MobileListCard } from '@/components/ui/Table'
import type { MobileCardRenderProps, Column } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { ExportDropdown } from '@/components/ui/ExportDropdown'
import { ConfirmModal } from '@/components/ui/Modal'
import { StatusBadge } from '@/components/ui/Badge'
import type {
    FilterField,
    ListingAction,
    TabGroup,
    TabOption,
} from '@/components/ui/ListingHeader'
import {
    RefreshingOverlay,
    ListingLoadingState,
} from '@/modules/banking/components'
import type { BankMaster } from '@/hooks/queries/useIfscLookup'
import { IdCell } from '@/components/ui/TableCells'

import { useBankMaster } from './hooks/useBankMaster'
import { BankMasterFormModal } from './components/BankMasterFormModal'
import { BankMasterViewModal } from './components/BankMasterViewModal'

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

interface BankMasterFilters extends Record<string, string> {
    search: string
    ifsccode: string
    bankname: string
    branchname: string
    stdcode: string
}

export const BankMasterPage: React.FC = () => {
    const { t } = useTranslation()

    // Listing state
    const {
        filters,
        setFilter,
        currentPage,
        setCurrentPage,
        resetAll,
        pageSize,
        searchTerm: quickSearch,
        debouncedSearch,
        setSearchTerm: setQuickSearch,
        activeTab,
        setActiveTab,
    } = useListingFilters<BankMasterFilters>({
        debounceMs: 300,
        initialFilters: {
            search: '',
            ifsccode: '',
            bankname: '',
            branchname: '',
            stdcode: '',
        },
        initialTab: 'all',
        pageSize: 25,
    })

    // Determine if sidebar filters or status tab are active (need full dataset for client-side filtering)
    const hasColumnFilters = !!(
        filters.ifsccode ||
        filters.bankname ||
        filters.branchname ||
        filters.stdcode
    )
    const hasStatusFilter = activeTab !== 'all'

    const {
        bankMasters: fetchedRecords,
        isLoading,
        isFetching,
        isFormModalOpen,
        isDeleteModalOpen,
        isViewModalOpen,
        isStatusModalOpen,
        selectedRecord,
        isEditing,
        handleOpenAdd,
        handleOpenView,
        handleOpenEdit,
        handleOpenDelete,
        handleOpenStatusToggle,
        handleCloseFormModal,
        handleCloseDeleteModal,
        handleCloseViewModal,
        handleCloseStatusModal,
        handleSave,
        handleDelete,
        handleToggleStatus,
        handleRefresh,
        isSaving,
        isDeleting,
        isTogglingStatus,
    } = useBankMaster({
        page: hasColumnFilters || hasStatusFilter ? 1 : currentPage,
        pageSize: hasColumnFilters || hasStatusFilter ? 500 : pageSize,
        ifsccode: filters.ifsccode || undefined,
        bankname: filters.bankname || undefined,
        branchname: filters.branchname || undefined,
        stdcode: filters.stdcode || undefined,
    })

    // Status tabs
    const statusTabs = useMemo<TabOption[]>(
        () => [
            { id: 'all', label: t('common.all', 'All') },
            { id: 'active', label: t('status.active', 'Active') },
            { id: 'inactive', label: t('status.inactive', 'Inactive') },
        ],
        [t]
    )

    const handleTabChange = useCallback(
        (tab: string) => {
            setActiveTab(tab)
            setCurrentPage(1)
        },
        [setActiveTab, setCurrentPage]
    )

    const statusTabGroups = useMemo<TabGroup[]>(
        () => [
            {
                key: 'status',
                tabs: statusTabs,
                activeTab,
                onTabChange: handleTabChange,
            },
        ],
        [statusTabs, activeTab, handleTabChange]
    )

    // Filter by status tab, then by quick search
    const filteredRecords = useMemo(() => {
        let records = fetchedRecords

        // Status tab filter
        if (activeTab === 'active') {
            records = records.filter((r) => r.status === 'ACTV')
        } else if (activeTab === 'inactive') {
            records = records.filter((r) => r.status !== 'ACTV')
        }

        // Quick search filter
        if (debouncedSearch.trim()) {
            const searchLower = debouncedSearch.toLowerCase().trim()
            records = records.filter((r) => {
                const searchableFields = [
                    r.bankname,
                    r.branchname,
                    r.ifsccode,
                    r.city,
                    r.statename,
                    r.district,
                    r.stdcode,
                ]
                return searchableFields.some(
                    (field) =>
                        field &&
                        field.toString().toLowerCase().includes(searchLower)
                )
            })
        }

        return records
    }, [fetchedRecords, activeTab, debouncedSearch])

    // When sidebar filters active → client-side pagination on filtered data
    // When quick search active → show filtered results from current page (no re-pagination)
    // Otherwise → server-paginated data as-is
    const paginatedRecords = useMemo(() => {
        if (debouncedSearch) return filteredRecords
        if (hasColumnFilters || hasStatusFilter) {
            const startIndex = (currentPage - 1) * pageSize
            return filteredRecords.slice(startIndex, startIndex + pageSize)
        }
        return fetchedRecords
    }, [
        fetchedRecords,
        filteredRecords,
        debouncedSearch,
        currentPage,
        pageSize,
        hasColumnFilters,
        hasStatusFilter,
    ])

    const handleFilterChange = useCallback(
        (id: string, value: string) => {
            setFilter(id, value)
            setCurrentPage(1)
        },
        [setFilter, setCurrentPage]
    )

    const resetFilters = useCallback(() => {
        resetAll()
    }, [resetAll])

    // Sidebar filter fields (sent to API as server-side filters)
    const filterFields = useMemo<FilterField[]>(
        () => [
            {
                id: 'ifsccode',
                label: t('bankMaster.ifscCode', 'IFSC Code'),
                type: 'text',
                placeholder: t(
                    'bankMaster.filterByIfscCode',
                    'Filter by IFSC code'
                ),
            },
            {
                id: 'bankname',
                label: t('bankMaster.bankName', 'Bank Name'),
                type: 'text',
                placeholder: t(
                    'bankMaster.filterByBankName',
                    'Filter by bank name'
                ),
            },
            {
                id: 'branchname',
                label: t('bankMaster.branchName', 'Branch Name'),
                type: 'text',
                placeholder: t(
                    'bankMaster.filterByBranchName',
                    'Filter by branch name'
                ),
            },
            {
                id: 'stdcode',
                label: t('bankMaster.stdCode', 'STD Code'),
                type: 'text',
                placeholder: t(
                    'bankMaster.filterByStdCode',
                    'Filter by STD code'
                ),
            },
        ],
        [t]
    )

    // Table columns
    const columns: Column<BankMaster>[] = useMemo(
        () => [
            {
                key: 'ifsccode',
                header: t('bankMaster.ifscCode', 'IFSC Code'),
                sortable: true,
                render: (r) => (
                    <IdCell
                        id={r.ifsccode}
                        subtitle={
                            r.micrcode ? `MICR: ${r.micrcode}` : undefined
                        }
                    />
                ),
            },
            {
                key: 'bankname',
                header: t('bankMaster.bankBranchName', 'Bank/Branch Name'),
                sortable: true,
                render: (r) => (
                    <div className="min-w-0">
                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 block truncate">
                            {r.bankname}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 block truncate mt-0.5">
                            {r.branchname}
                        </span>
                    </div>
                ),
            },
            {
                key: 'city',
                header: t('bankMaster.cityState', 'City/State'),
                sortable: true,
                render: (r) => (
                    <div className="min-w-0">
                        <span className="text-sm text-slate-700 dark:text-slate-300 block truncate">
                            {r.city || '-'}
                        </span>
                        {r.statename && (
                            <span className="text-xs text-slate-400 dark:text-slate-500 block truncate mt-0.5">
                                {r.statename}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'district',
                header: t('bankMaster.districtPincode', 'District/Pincode'),
                sortable: true,
                render: (r) => (
                    <div className="min-w-0">
                        <span className="text-sm text-slate-600 dark:text-slate-400 block truncate">
                            {r.district || '-'}
                        </span>
                        {r.pincode && (
                            <span className="text-xs font-mono text-slate-400 dark:text-slate-500 block truncate mt-0.5">
                                {r.pincode}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'status',
                header: t('common.status', 'Status'),
                render: (r) => <StatusBadge status={r.status} />,
            },
            {
                key: 'actions',
                header: t('common.actions', 'Actions'),
                render: (r) => (
                    <div className="flex items-center gap-0.5">
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                handleOpenView(r)
                            }}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:text-slate-500 dark:hover:text-blue-400 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                            title={t('common.view', 'View')}
                        >
                            <Eye className="w-4 h-4" />
                        </button>
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                handleOpenEdit(r)
                            }}
                            className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:text-slate-500 dark:hover:text-primary-400 dark:hover:bg-primary-900/20 rounded-lg transition-colors"
                            title={t('common.edit', 'Edit')}
                        >
                            <Pencil className="w-4 h-4" />
                        </button>
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                handleOpenDelete(r)
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-500 dark:hover:text-rose-400 dark:hover:bg-rose-900/20 rounded-lg transition-colors"
                            title={t('common.delete', 'Delete')}
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                ),
            },
        ],
        [
            t,
            handleOpenView,
            handleOpenEdit,
            handleOpenDelete,
            handleOpenStatusToggle,
        ]
    )

    // Export columns
    const exportColumns = useMemo(
        () => [
            {
                key: 'ifsccode',
                header: t('bankMaster.ifscCode', 'IFSC Code'),
            },
            {
                key: 'bankname',
                header: t('bankMaster.bankName', 'Bank Name'),
            },
            {
                key: 'branchname',
                header: t('bankMaster.branchName', 'Branch Name'),
            },
            { key: 'address', header: t('common.address', 'Address') },
            { key: 'city', header: t('common.city', 'City') },
            { key: 'district', header: t('common.district', 'District') },
            { key: 'statename', header: t('common.state', 'State') },
            { key: 'pincode', header: t('bankMaster.pincode', 'Pincode') },
            { key: 'stdcode', header: t('bankMaster.stdCode', 'STD Code') },
            {
                key: 'contactnumber',
                header: t('bankMaster.contactNumber', 'Contact Number'),
            },
            { key: 'micrcode', header: t('bankMaster.micrCode', 'MICR Code') },
            {
                key: 'swiftcode',
                header: t('bankMaster.swiftCode', 'SWIFT Code'),
            },
        ],
        [t]
    )

    // Export
    const { exportState, toggleDropdown, closeDropdown, handleExport } =
        useListingExport({
            filename: 'bank-master',
            columns,
            exportColumns,
            sheetName: 'Bank Master',
            entity: 'bankmaster',
        })

    // Action buttons
    const actions = useMemo<ListingAction[]>(
        () => [
            {
                key: 'refresh',
                label: t('common.refresh', 'Refresh'),
                icon: (
                    <RefreshCw
                        className={`w-4 h-4 text-current ${isFetching ? 'animate-spin' : ''}`}
                    />
                ),
                onClick: handleRefresh,
                variant: 'ghost',
                loading: isFetching,
            },
            {
                key: 'export',
                label: t('common.export', 'Export'),
                icon: <Download className="w-4 h-4" />,
                onClick: toggleDropdown,
                hideOnMobile: true,
                render: () => (
                    <ExportDropdown
                        isOpen={exportState.isOpen}
                        onToggle={toggleDropdown}
                        onClose={closeDropdown}
                        onExport={(format) =>
                            handleExport(
                                format,
                                debouncedSearch
                                    ? filteredRecords
                                    : fetchedRecords
                            )
                        }
                        isExporting={exportState.isExporting}
                    />
                ),
            },
        ],
        [
            t,
            isFetching,
            handleRefresh,
            exportState,
            toggleDropdown,
            closeDropdown,
            handleExport,
            fetchedRecords,
            filteredRecords,
            debouncedSearch,
        ]
    )

    // Mobile card render
    const renderMobileCard = useCallback(
        ({ item, onClick }: MobileCardRenderProps<BankMaster>) => (
            <MobileListCard
                id={item.ifsccode}
                title={item.bankname}
                subtitle={
                    <span className="font-mono text-xs font-semibold text-primary-600 dark:text-primary-400">
                        {item.ifsccode}
                    </span>
                }
                infoItems={[
                    {
                        label: t('bankMaster.branchName', 'Branch'),
                        value: item.branchname || '-',
                    },
                    {
                        label: t('common.city', 'City'),
                        value: item.city || '-',
                    },
                    {
                        label: t('common.state', 'State'),
                        value: item.statename || '-',
                    },
                ]}
                statusBadge={<StatusBadge status={item.status} />}
                actions={
                    <div className="flex items-center gap-1">
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                handleOpenStatusToggle(item)
                            }}
                            className="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200"
                            style={{
                                backgroundColor:
                                    item.status === 'ACTV'
                                        ? '#10b981'
                                        : '#94a3b8',
                            }}
                        >
                            <span
                                className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                                    item.status === 'ACTV'
                                        ? 'translate-x-[18px]'
                                        : 'translate-x-[3px]'
                                }`}
                            />
                        </button>
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                handleOpenView(item)
                            }}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:text-slate-400 dark:hover:text-blue-400 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                        >
                            <Eye className="w-4 h-4" />
                        </button>
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                handleOpenEdit(item)
                            }}
                            className="p-1.5 text-slate-500 hover:text-primary-600 hover:bg-primary-50 dark:text-slate-400 dark:hover:text-primary-400 dark:hover:bg-primary-900/20 rounded-lg transition-colors"
                        >
                            <Pencil className="w-4 h-4" />
                        </button>
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                handleOpenDelete(item)
                            }}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-400 dark:hover:text-rose-400 dark:hover:bg-rose-900/20 rounded-lg transition-colors"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                }
                onClick={onClick}
            />
        ),
        [
            t,
            handleOpenView,
            handleOpenEdit,
            handleOpenDelete,
            handleOpenStatusToggle,
        ]
    )

    if (isLoading) {
        return (
            <div className="space-y-4">
                <ListingHeader
                    title={t('bankMaster.title', 'Bank Master')}
                    subtitle={t(
                        'bankMaster.subtitle',
                        'Manage IFSC bank master records'
                    )}
                    icon={Landmark}
                    actions={actions}
                    searchValue={quickSearch}
                    onSearchChange={setQuickSearch}
                    searchPlaceholder={t(
                        'common.quickFilter',
                        'Quick filter...'
                    )}
                    filters={filterFields}
                    filterValues={filters}
                    onFilterChange={handleFilterChange}
                    onFilterClear={resetFilters}
                    filterMode="sidebar"
                    tabGroups={statusTabGroups}
                />
                <Card>
                    <ListingLoadingState />
                </Card>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            <ListingHeader
                title={t('bankMaster.title', 'Bank Master')}
                subtitle={t(
                    'bankMaster.subtitle',
                    'Manage IFSC bank master records'
                )}
                icon={Landmark}
                actions={[
                    ...actions,
                    {
                        key: 'add',
                        label: t('bankMaster.addBank', 'Add Bank'),
                        icon: <Plus className="w-4 h-4" />,
                        onClick: handleOpenAdd,
                        variant: 'primary',
                    },
                ]}
                searchValue={quickSearch}
                onSearchChange={setQuickSearch}
                searchPlaceholder={t('common.quickFilter', 'Quick filter...')}
                filters={filterFields}
                filterValues={filters}
                onFilterChange={handleFilterChange}
                onFilterClear={resetFilters}
                filterMode="sidebar"
                tabGroups={statusTabGroups}
            />

            <Card padding="none" className="relative">
                <RefreshingOverlay show={isFetching && !isLoading} />

                <Table
                    columns={columns}
                    data={paginatedRecords.map((r) => ({
                        ...r,
                        _rowKey: `${r.id}-${r.ifsccode}`,
                    }))}
                    keyField="_rowKey"
                    emptyMessage={t(
                        'bankMaster.noRecords',
                        'No bank records found'
                    )}
                    mobileCardRender={renderMobileCard}
                />

                {hasColumnFilters || hasStatusFilter ? (
                    <Pagination
                        currentPage={currentPage}
                        pageSize={pageSize}
                        totalCount={filteredRecords.length}
                        currentPageItemCount={paginatedRecords.length}
                        onPageChange={setCurrentPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                ) : (
                    <Pagination
                        currentPage={currentPage}
                        pageSize={pageSize}
                        currentPageItemCount={paginatedRecords.length}
                        onPageChange={setCurrentPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                )}
            </Card>

            {/* View Modal */}
            <BankMasterViewModal
                isOpen={isViewModalOpen}
                onClose={handleCloseViewModal}
                onStatusToggle={(r) => {
                    handleCloseViewModal()
                    handleOpenStatusToggle(r)
                }}
                record={selectedRecord}
            />

            {/* Add/Edit Modal */}
            <BankMasterFormModal
                isOpen={isFormModalOpen}
                onClose={handleCloseFormModal}
                onSave={handleSave}
                onStatusToggle={(r) => {
                    handleCloseFormModal()
                    handleOpenStatusToggle(r)
                }}
                record={selectedRecord}
                isEditing={isEditing}
                isSaving={isSaving}
            />

            {/* Delete Confirmation Modal */}
            <ConfirmModal
                isOpen={isDeleteModalOpen}
                onClose={handleCloseDeleteModal}
                onConfirm={handleDelete}
                title={t('bankMaster.deleteBank', 'Delete Bank Record')}
                message={
                    selectedRecord
                        ? t(
                              'bankMaster.deleteConfirmation',
                              `Are you sure you want to delete ${selectedRecord.bankname} - ${selectedRecord.branchname} (${selectedRecord.ifsccode})?`
                          )
                        : ''
                }
                variant="danger"
                icon={<Trash2 className="w-5 h-5" />}
                loading={isDeleting}
            />

            {/* Status Toggle Confirmation Modal */}
            <ConfirmModal
                isOpen={isStatusModalOpen}
                onClose={handleCloseStatusModal}
                onConfirm={handleToggleStatus}
                title={
                    selectedRecord?.status === 'ACTV'
                        ? t(
                              'bankMaster.deactivateBank',
                              'Deactivate Bank Record'
                          )
                        : t('bankMaster.activateBank', 'Activate Bank Record')
                }
                message={
                    selectedRecord
                        ? selectedRecord.status === 'ACTV'
                            ? t(
                                  'bankMaster.deactivateConfirmation',
                                  `Are you sure you want to deactivate ${selectedRecord.bankname} - ${selectedRecord.branchname} (${selectedRecord.ifsccode})?`
                              )
                            : t(
                                  'bankMaster.activateConfirmation',
                                  `Are you sure you want to activate ${selectedRecord.bankname} - ${selectedRecord.branchname} (${selectedRecord.ifsccode})?`
                              )
                        : ''
                }
                variant={selectedRecord?.status === 'ACTV' ? 'danger' : 'info'}
                icon={<Power className="w-5 h-5" />}
                loading={isTogglingStatus}
            />
        </div>
    )
}

export default BankMasterPage
