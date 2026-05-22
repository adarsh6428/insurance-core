/**
 * Reinsurance Reinsurers Master Page
 */
import type { PartnerMaster } from '@/types/reinsurance'
import { Building, Globe, Tag } from 'lucide-react'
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
    BankAccountModal,
    ContactModal,
    ReinsurerDeleteModal,
    ReinsurerEditModal,
    ReinsurerViewModal,
} from './Components'
import { useReinsurers } from './hooks'

// Extended type with id field for RiDataTable compatibility
type PartnerMasterWithId = PartnerMaster & { id: string }

export function Reinsurers() {
    const {
        t,
        data,
        page,
        setPage,
        loadData,
        pageSize,
        isLoading,
        searchTerm,
        setPageSize,
        statusFilter,
        setSearchTerm,
        filterOptions,
        setStatusFilter,

        // View modal related data
        viewReinsurerName,

        // Reinsurer modal states
        viewModalOpen,
        editModalOpen,
        deleteModalOpen,
        selectedReinsurer,
        formData,
        formErrors,
        isSaving,
        isDeleting,

        // Reinsurer modal handlers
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

        // Bank accounts state
        bankAccounts,
        isLoadingBankAccounts,
        showBankAccountModal,
        editingBankAccount,
        bankAccountForm,
        bankAccountFormErrors,
        isSavingBankAccount,

        // Bank account handlers
        closeBankAccountModal,
        updateBankAccountForm,
        handleSaveBankAccount,
        handleDeleteBankAccount,

        // Contacts state
        contacts,
        isLoadingContacts,
        showContactModal,
        editingContact,
        contactForm,
        contactFormErrors,
        isSavingContact,

        // Contact handlers
        closeContactModal,
        updateContactForm,
        handleSaveContact,
        handleDeleteContact,

        // FRN state
        frnList,
        isLoadingFrn,

        // FRN handlers
        handleInlineSaveFrn,
        handleDeleteFrn,
        handleInlineSaveBankAccount,
        handleInlineSaveContact,

        // Rating state
        ratingList,
        isLoadingRating,
        ratingAgencies,
        ratingCodes,
        isLoadingRatingCodes,

        // Rating handlers
        loadRatingCodes,
        handleInlineSaveRating,
        handleDeleteRating,

        // Lookup data
        countryOptions,
        currencyOptions,
    } = useReinsurers()

    // Map data to include id field for RiDataTable compatibility
    const tableData = useMemo(
        () =>
            data.data.map(
                (item): PartnerMasterWithId => ({
                    ...item,
                    id: item.partnerid || item.partnercode,
                })
            ),
        [data.data]
    )

    // Define table columns
    const columns: Column<PartnerMasterWithId>[] = [
        {
            key: 'partnercode',
            header: t('reinsurance.common.code', 'Code'),
            width: '10%',
            render: (item) => (
                <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded">
                    {item.partnercode}
                </span>
            ),
        },
        {
            key: 'partnername',
            header: t('reinsurance.tables.headers.reinsurer', 'Reinsurer'),
            width: '25%',
            render: (item) => (
                <span className="font-medium text-gray-900 dark:text-white">
                    {item.partnername}
                </span>
            ),
        },
        {
            key: 'reinsurertype',
            header: t(
                'reinsurance.pages.reinsurers.reinsurerType',
                'Reinsurer Type'
            ),
            width: '22%',
            render: (item) => {
                const typeCode = item.metadata?.reinsurertype
                const typeMap: Record<string, string> = {
                    IR: 'Indian Reinsurer',
                    FRB: 'Foreign Reinsurance Branch',
                    IIO: 'International Insurance Organisation',
                    CBR: 'Cross Border Reinsurer',
                    LLO: "Lloyd's of London",
                    NLO: "Non-Lloyd's Reinsurer",
                }
                const typeName = typeCode ? typeMap[typeCode] || typeCode : '-'

                return (
                    <div className="flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-xs text-gray-700 dark:text-gray-300">
                            {typeName}
                        </span>
                    </div>
                )
            },
        },
        {
            key: 'cityname',
            header: t('reinsurance.pages.reinsurers.city', 'City'),
            width: '13%',
            render: (item) => (
                <span className="text-xs text-gray-600 dark:text-gray-400">
                    {item.metadata?.cityname || '-'}
                </span>
            ),
        },
        {
            key: 'countrycode',
            header: t('reinsurance.pages.reinsurers.country', 'Country'),
            width: '15%',
            render: (item) => {
                // Try countryname first, then look up from countryOptions using countrycode
                let country = item.metadata?.countryname
                if (!country && item.metadata?.countrycode) {
                    const countryOption = countryOptions.find(
                        (opt) => opt.value === item.metadata?.countrycode
                    )
                    country = countryOption?.label || item.metadata?.countrycode
                }
                if (!country) return <span className="text-gray-400">-</span>

                return (
                    <div className="flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-xs text-gray-700 dark:text-gray-300">
                            {country}
                        </span>
                    </div>
                )
            },
        },
        {
            key: 'isactive',
            header: t('reinsurance.common.status', 'Status'),
            width: '10%',
            render: (item) => <ActiveBadge isActive={item.isactive} />,
        },
    ]

    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title={t('reinsurance.pages.reinsurers.title', 'Reinsurers')}
                subtitle={
                    isLoading
                        ? 'Reinsurer master data'
                        : `${data.total} reinsurers`
                }
                icon={Building}
                searchPlaceholder={t(
                    'reinsurance.pages.reinsurers.searchPlaceholder',
                    'Search reinsurers...'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                onAdd={() => openEditModal()}
                addLabel={t(
                    'reinsurance.pages.reinsurers.addNew',
                    'Add Reinsurer'
                )}
                onRefresh={loadData}
                filterOptions={filterOptions}
                selectedFilter={statusFilter}
                onFilterChange={setStatusFilter}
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
                    viewAction<PartnerMasterWithId>((item) =>
                        openViewModal(item)
                    ),
                    editAction<PartnerMasterWithId>((item) =>
                        openEditModal(item)
                    ),
                    deleteAction<PartnerMasterWithId>((item) =>
                        openDeleteModal(item)
                    ),
                ]}
                onRowClick={(item) => openViewModal(item)}
                emptyMessage={
                    searchTerm
                        ? t(
                              'reinsurance.pages.reinsurers.noMatch',
                              'No reinsurers match "{{term}}"',
                              { term: searchTerm }
                          )
                        : t(
                              'reinsurance.pages.reinsurers.noData',
                              'No reinsurers found'
                          )
                }
            />

            {/* Reinsurer View Modal with Bank Accounts, Contacts, FRN and Ratings */}
            <ReinsurerViewModal
                isOpen={viewModalOpen}
                reinsurer={selectedReinsurer}
                reinsurerName={viewReinsurerName}
                bankAccounts={bankAccounts}
                contacts={contacts}
                isLoadingBankAccounts={isLoadingBankAccounts}
                isLoadingContacts={isLoadingContacts}
                onClose={closeViewModal}
                onEdit={switchToEditMode}
                // FRN props
                frnList={frnList}
                isLoadingFrn={isLoadingFrn}
                // Rating props
                ratingList={ratingList}
                isLoadingRating={isLoadingRating}
                // Lookup data
                countryOptions={countryOptions}
            />

            <ReinsurerEditModal
                isOpen={editModalOpen}
                reinsurer={selectedReinsurer}
                formData={formData}
                formErrors={formErrors}
                isSaving={isSaving}
                onClose={closeEditModal}
                onSave={handleSave}
                onUpdateField={updateFormField}
                countryOptions={countryOptions}
                currencyOptions={currencyOptions}
                // FRN props
                frnList={frnList}
                isLoadingFrn={isLoadingFrn}
                onSaveFrn={handleInlineSaveFrn}
                onDeleteFrn={handleDeleteFrn}
                // Rating props
                ratingList={ratingList}
                isLoadingRating={isLoadingRating}
                ratingAgencies={ratingAgencies}
                ratingCodes={ratingCodes}
                isLoadingRatingCodes={isLoadingRatingCodes}
                onLoadRatingCodes={loadRatingCodes}
                onSaveRating={handleInlineSaveRating}
                onDeleteRating={handleDeleteRating}
                // Bank account props
                bankAccounts={bankAccounts}
                isLoadingBankAccounts={isLoadingBankAccounts}
                onSaveBankAccount={handleInlineSaveBankAccount}
                onDeleteBankAccount={handleDeleteBankAccount}
                // Contact props
                contacts={contacts}
                isLoadingContacts={isLoadingContacts}
                onSaveContact={handleInlineSaveContact}
                onDeleteContact={handleDeleteContact}
            />

            <ReinsurerDeleteModal
                isOpen={deleteModalOpen}
                reinsurer={selectedReinsurer}
                isDeleting={isDeleting}
                onClose={closeDeleteModal}
                onConfirm={handleDelete}
            />

            {/* Bank Account Modal */}
            <BankAccountModal
                isOpen={showBankAccountModal}
                reinsurerName={viewReinsurerName}
                editingAccount={editingBankAccount}
                formData={bankAccountForm}
                formErrors={bankAccountFormErrors}
                isSaving={isSavingBankAccount}
                existingAccounts={bankAccounts}
                onClose={closeBankAccountModal}
                onSave={handleSaveBankAccount}
                onUpdateField={updateBankAccountForm}
            />

            {/* Contact Modal */}
            <ContactModal
                isOpen={showContactModal}
                reinsurerName={viewReinsurerName}
                editingContact={editingContact}
                formData={contactForm}
                formErrors={contactFormErrors}
                isSaving={isSavingContact}
                existingContacts={contacts}
                onClose={closeContactModal}
                onSave={handleSaveContact}
                onUpdateField={updateContactForm}
            />
        </div>
    )
}

export default Reinsurers
