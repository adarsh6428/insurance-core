/**
 * Reinsurance Brokers Master Page
 * Displays brokers with RiDataTable + viewAction/editAction/deleteAction
 */
import CompactPagination from '@/components/ui/CompactPagination'
import { useLanguage } from '@/context/LanguageContext'
import type { Broker } from '@/types/reinsurance'
import { FileCheck, Globe, Tag, Users } from 'lucide-react'
import { useMemo } from 'react'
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
    BrokerDeleteModal,
    BrokerEditModal,
    BrokerViewModal,
} from './Components'
import { useBrokers } from './hooks/useBrokers'

export function Brokers() {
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
        statusFilter,
        filterOptions,
        setStatusFilter,
        totalPages,
        loadData,

        // Broker modal states
        viewModalOpen,
        editModalOpen,
        deleteModalOpen,
        selectedBroker,
        formData,
        formErrors,
        isSaving,
        isDeleting,

        // Broker modal handlers
        openViewModal,
        closeViewModal,
        openEditModal,
        closeEditModal,
        switchToEditMode,
        openDeleteModal,
        closeDeleteModal,
        updateFormField,
        handleSave,
        handleDelete,

        // Bank accounts state (for edit modal)
        bankAccounts,
        isLoadingBankAccounts,

        // Contacts state (for edit modal)
        contacts,
        isLoadingContacts,

        // Inline save handlers (for edit modal tabs)
        handleInlineSaveBankAccount,
        handleInlineSaveContact,
        handleDeleteEditModalBankAccount,
        handleDeleteEditModalContact,

        // View modal state
        viewModalBankAccounts,
        viewModalContacts,
        isLoadingViewModalBankAccounts,
        isLoadingViewModalContacts,
    } = useBrokers()

    const tableData = useMemo(() => data.data, [data.data])

    const columns: Column<Broker>[] = [
        {
            key: 'brokerCode',
            header: t('reinsurance.common.code', 'Code'),
            width: '10%',
            render: (item) => (
                <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded">
                    {item.brokerCode}
                </span>
            ),
        },
        {
            key: 'brokerName',
            header: t('reinsurance.tables.headers.broker', 'Broker'),
            width: '28%',
            render: (item) => (
                <span className="font-medium text-gray-900 dark:text-white">
                    {item.brokerName}
                </span>
            ),
        },
        {
            key: 'brokerType',
            header: t('reinsurance.tables.headers.brokerType', 'Broker Type'),
            width: '20%',
            render: (item) => (
                <div className="flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-xs text-gray-700 dark:text-gray-300 capitalize">
                        {item.brokerType}
                    </span>
                </div>
            ),
        },
        {
            key: 'cityName',
            header: t('reinsurance.pages.brokers.cityName', 'City'),
            width: '15%',
            render: (item) => (
                <span className="text-xs text-gray-600 dark:text-gray-400">
                    {((item.metadata as Record<string, unknown>)
                        ?.cityname as string) || '-'}
                </span>
            ),
        },
        {
            key: 'licenseNumber',
            header: t('reinsurance.tables.headers.license', 'License'),
            width: '17%',
            render: (item) =>
                item.licenseNumber ? (
                    <div className="flex items-center gap-1.5">
                        <FileCheck className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                        <span className="text-xs text-gray-700 dark:text-gray-300 truncate">
                            {item.licenseNumber}
                        </span>
                    </div>
                ) : (
                    <span className="text-xs text-gray-400 dark:text-gray-500">
                        {t('reinsurance.pages.brokers.noLicense', 'No license')}
                    </span>
                ),
        },
        {
            key: 'isActive',
            header: t('reinsurance.common.status', 'Status'),
            width: '10%',
            render: (item) => <ActiveBadge isActive={item.isActive} />,
        },
    ]

    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title={t('reinsurance.pages.brokers.title', 'Brokers')}
                subtitle={
                    isLoading
                        ? t(
                              'reinsurance.pages.brokers.subtitle',
                              'Manage brokers'
                          )
                        : `${data.total} ${t('reinsurance.pages.brokers.subtitle', 'brokers')}`
                }
                icon={Users}
                searchPlaceholder={t(
                    'reinsurance.pages.brokers.search',
                    'Search brokers...'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                onAdd={() => openEditModal()}
                addLabel={t('reinsurance.pages.brokers.addNew', 'Add Broker')}
                onRefresh={loadData}
                filterOptions={filterOptions}
                selectedFilter={statusFilter}
                onFilterChange={(value) => setStatusFilter(value || 'all')}
                filterPlaceholder={t(
                    'reinsurance.pages.brokers.filterByStatus',
                    'Filter by status'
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
                    viewAction<Broker>((item) => openViewModal(item)),
                    editAction<Broker>((item) => openEditModal(item)),
                    deleteAction<Broker>((item) => openDeleteModal(item)),
                ]}
                onRowClick={(item) => openViewModal(item)}
                emptyMessage={
                    searchTerm
                        ? t(
                              'reinsurance.pages.brokers.noMatch',
                              'No brokers match "{{term}}"',
                              { term: searchTerm }
                          )
                        : t(
                              'reinsurance.pages.brokers.noData',
                              'No brokers found'
                          )
                }
            />

            {/* View Modal - read-only */}
            <BrokerViewModal
                isOpen={viewModalOpen}
                broker={selectedBroker}
                brokerName={selectedBroker?.brokerName || ''}
                bankAccounts={viewModalBankAccounts}
                contacts={viewModalContacts}
                isLoadingBankAccounts={isLoadingViewModalBankAccounts}
                isLoadingContacts={isLoadingViewModalContacts}
                onClose={closeViewModal}
                onEdit={switchToEditMode}
            />

            {/* Edit Modal with inline Bank Accounts & Contacts */}
            <BrokerEditModal
                isOpen={editModalOpen}
                broker={selectedBroker}
                formData={formData}
                formErrors={formErrors}
                isSaving={isSaving}
                bankAccounts={bankAccounts}
                isLoadingBankAccounts={isLoadingBankAccounts}
                contacts={contacts}
                isLoadingContacts={isLoadingContacts}
                onClose={closeEditModal}
                onSave={handleSave}
                onUpdateField={updateFormField}
                onSaveBankAccount={handleInlineSaveBankAccount}
                onDeleteBankAccount={handleDeleteEditModalBankAccount}
                onSaveContact={handleInlineSaveContact}
                onDeleteContact={handleDeleteEditModalContact}
            />

            {/* Delete Confirmation Modal */}
            <BrokerDeleteModal
                isOpen={deleteModalOpen}
                broker={selectedBroker}
                isDeleting={isDeleting}
                onClose={closeDeleteModal}
                onConfirm={handleDelete}
            />
        </div>
    )
}

export default Brokers
