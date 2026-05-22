/**
 * FRN Master Page
 * Displays FRN items with expandable rows to manage filing references
 */
import CompactPagination from '@/components/ui/CompactPagination'
import { FileText, Loader2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { RiPageHeader } from '../../shared'
import { FRNFilingModal, FRNFilingTable, FRNRow } from './Components'
import { useFRN } from './hooks/useFRN'

export function FRN() {
    const { t } = useTranslation()
    const {
        // List
        data,
        total,
        page,
        setPage,
        pageSize,
        setPageSize,
        totalPages,
        isLoading,
        searchTerm,
        setSearchTerm,
        loadData,

        // Expand
        expandedFrn,
        expandedFrnName,
        filings,
        isLoadingFilings,
        toggleExpand,

        // Filing modal
        showFilingModal,
        editingFiling,
        filingForm,
        filingFormErrors,
        isSavingFiling,
        openFilingModal,
        closeFilingModal,
        updateFilingField,
        handleSaveFiling,
        handleDeleteFiling,
    } = useFRN()

    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title={t('reinsurance.nav.frn', 'FRN')}
                subtitle={
                    isLoading
                        ? t(
                              'reinsurance.pages.frn.subtitle',
                              'Manage FRN master data'
                          )
                        : `${total} ${t('reinsurance.pages.frn.subtitle', 'FRN records')}`
                }
                icon={FileText}
                searchPlaceholder={t(
                    'reinsurance.pages.frn.search',
                    'Search FRN...'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                onRefresh={loadData}
            />

            {isLoading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-5 h-5 text-primary-500 animate-spin mr-2" />
                    <span className="text-sm text-gray-500">
                        {t(
                            'reinsurance.pages.frn.loading',
                            'Loading FRN data...'
                        )}
                    </span>
                </div>
            ) : data.length === 0 ? (
                <div className="text-center py-12">
                    <FileText className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">
                        {searchTerm
                            ? t(
                                  'reinsurance.pages.frn.noMatch',
                                  'No FRN items match "{{term}}"',
                                  { term: searchTerm }
                              )
                            : t(
                                  'reinsurance.pages.frn.noData',
                                  'No FRN items found'
                              )}
                    </p>
                </div>
            ) : (
                <>
                    {/* Table */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                        {/* Header */}
                        <div className="hidden sm:grid sm:grid-cols-12 gap-3 px-4 py-2 bg-gray-50 dark:bg-slate-700/50 border-b border-gray-200 dark:border-slate-700 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            <div className="col-span-1" />
                            <div className="col-span-3 whitespace-nowrap">
                                {t('reinsurance.common.code', 'Code')}
                            </div>
                            <div className="col-span-5 whitespace-nowrap">
                                {t('reinsurance.common.name', 'Name')}
                            </div>
                            <div className="col-span-3 text-right whitespace-nowrap">
                                {t('reinsurance.common.status', 'Status')}
                            </div>
                        </div>

                        {/* Rows */}
                        <div className="divide-y divide-gray-100 dark:divide-slate-700/50">
                            {data.map((frn) => (
                                <div key={frn.reinsurercode}>
                                    <FRNRow
                                        frn={frn}
                                        isExpanded={
                                            expandedFrn === frn.reinsurercode
                                        }
                                        onToggle={() =>
                                            toggleExpand(
                                                frn.reinsurercode,
                                                frn.reinsurername
                                            )
                                        }
                                    />

                                    {expandedFrn === frn.reinsurercode && (
                                        <FRNFilingTable
                                            frnName={expandedFrnName}
                                            filings={filings}
                                            isLoading={isLoadingFilings}
                                            onAddFiling={() =>
                                                openFilingModal()
                                            }
                                            onEditFiling={(filing) =>
                                                openFilingModal(filing)
                                            }
                                            onDeleteFiling={handleDeleteFiling}
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <CompactPagination
                        page={page}
                        pageSize={pageSize}
                        totalCount={total}
                        totalPages={totalPages}
                        onPageChange={setPage}
                        onPageSizeChange={setPageSize}
                    />
                </>
            )}

            <FRNFilingModal
                isOpen={showFilingModal}
                frnName={expandedFrnName}
                editingFiling={editingFiling}
                formData={filingForm}
                formErrors={filingFormErrors}
                isSaving={isSavingFiling}
                onClose={closeFilingModal}
                onSave={handleSaveFiling}
                onUpdateField={updateFilingField}
            />
        </div>
    )
}
