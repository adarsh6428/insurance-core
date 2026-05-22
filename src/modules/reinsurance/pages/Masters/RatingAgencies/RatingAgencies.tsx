/**
 * Reinsurance Rating Agencies Master Page
 * Displays rating agencies with expandable rows to manage rating codes
 */
import CompactPagination from '@/components/ui/CompactPagination'
import { Award, Loader2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { RiPageHeader } from '../../shared'
import { RatingAgencyModal } from './Components/RatingAgencyModal'
import { RatingAgencyRow } from './Components/RatingAgencyRow'
import { RatingModal } from './Components/RatingModal'
import { RatingsTable } from './Components/RatingsTable'
import { useRatingAgencies } from './hooks/useRatingAgencies'

export const RatingAgencies = () => {
    const { t } = useTranslation()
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
        totalPages,
        loadData,

        // Expanded row state
        expandedAgency,
        expandedAgencyName,
        agencyRatings,
        isLoadingRatings,
        toggleExpand,

        // Rating modal state (for individual rating codes)
        showRatingModal,
        editingRating,
        ratingForm,
        ratingFormErrors,
        isSavingRating,
        openRatingModal,
        closeRatingModal,
        updateRatingForm,
        handleSaveRating,
        handleDeleteRating,

        // Agency modal state (for rating agencies CRUD)
        showAgencyModal,
        editingAgency,
        agencyForm,
        agencyFormErrors,
        isSavingAgency,
        openAgencyModal,
        closeAgencyModal,
        updateAgencyForm,
        handleSaveAgency,
        handleDeleteAgency,
    } = useRatingAgencies()

    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title={t(
                    'reinsurance.pages.ratingAgencies.title',
                    'Rating Agencies'
                )}
                subtitle={
                    isLoading
                        ? 'Rating agency master data'
                        : `${data.total} rating agencies`
                }
                icon={Award}
                searchPlaceholder="Search agencies..."
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                onAdd={() => openAgencyModal()}
                addLabel="Add Agency"
                onRefresh={loadData}
            />

            {isLoading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-5 h-5 text-primary-500 animate-spin mr-2" />
                    <span className="text-sm text-gray-500">Loading...</span>
                </div>
            ) : data.data.length === 0 ? (
                <div className="text-center py-12">
                    <Award className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">
                        {searchTerm
                            ? t(
                                  'reinsurance.pages.ratingAgencies.noMatch',
                                  'No agencies match "{{term}}"',
                                  { term: searchTerm }
                              )
                            : t(
                                  'reinsurance.pages.ratingAgencies.noData',
                                  'No rating agencies found'
                              )}
                    </p>
                </div>
            ) : (
                <>
                    {/* Table */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                        {/* Header */}
                        <div className="hidden sm:grid sm:grid-cols-12 gap-3 px-4 py-2 bg-gray-50 dark:bg-slate-700/50 border-b border-gray-200 dark:border-slate-700 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            <div className="col-span-1"></div>
                            <div className="col-span-2 whitespace-nowrap">
                                {t('reinsurance.common.code', 'Code')}
                            </div>
                            <div className="col-span-3 whitespace-nowrap">
                                {t(
                                    'reinsurance.tables.headers.agencyName',
                                    'Agency Name'
                                )}
                            </div>
                            <div className="col-span-2 whitespace-nowrap">
                                {t(
                                    'reinsurance.tables.headers.country',
                                    'Country'
                                )}
                            </div>
                            <div className="col-span-1 whitespace-nowrap">
                                {t('reinsurance.common.status', 'Status')}
                            </div>
                            <div className="col-span-1 whitespace-nowrap">
                                {t(
                                    'reinsurance.pages.ratingAgencies.irdai',
                                    'IRDAI'
                                )}
                            </div>
                            <div className="col-span-2 text-right whitespace-nowrap">
                                {t('reinsurance.common.actions', 'Actions')}
                            </div>
                        </div>

                        {/* Rows */}
                        <div className="divide-y divide-gray-100 dark:divide-slate-700/50">
                            {data.data.map((agency) => (
                                <div key={agency.id}>
                                    <RatingAgencyRow
                                        agency={agency}
                                        isExpanded={
                                            expandedAgency ===
                                            agency.authorityCode
                                        }
                                        onToggle={() =>
                                            toggleExpand(
                                                agency.authorityCode,
                                                agency.authorityName
                                            )
                                        }
                                        onEdit={openAgencyModal}
                                        onDelete={handleDeleteAgency}
                                    />

                                    {/* Expanded Ratings Panel */}
                                    {expandedAgency ===
                                        agency.authorityCode && (
                                        <RatingsTable
                                            agencyName={expandedAgencyName}
                                            ratings={agencyRatings}
                                            isLoading={isLoadingRatings}
                                            onAddRating={() =>
                                                openRatingModal()
                                            }
                                            onEditRating={(rating) =>
                                                openRatingModal(rating)
                                            }
                                            onDeleteRating={handleDeleteRating}
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <CompactPagination
                        page={page}
                        pageSize={pageSize}
                        totalCount={data.total}
                        totalPages={totalPages}
                        onPageChange={setPage}
                        onPageSizeChange={setPageSize}
                    />
                </>
            )}

            <RatingModal
                isOpen={showRatingModal}
                agencyName={expandedAgencyName}
                editingRating={editingRating}
                formData={ratingForm}
                formErrors={ratingFormErrors}
                isSaving={isSavingRating}
                onClose={closeRatingModal}
                onSave={handleSaveRating}
                onUpdateField={updateRatingForm}
            />

            <RatingAgencyModal
                isOpen={showAgencyModal}
                editingAgency={editingAgency}
                formData={agencyForm}
                formErrors={agencyFormErrors}
                isSaving={isSavingAgency}
                onClose={closeAgencyModal}
                onSave={handleSaveAgency}
                onUpdateField={updateAgencyForm}
            />
        </div>
    )
}

export default RatingAgencies
