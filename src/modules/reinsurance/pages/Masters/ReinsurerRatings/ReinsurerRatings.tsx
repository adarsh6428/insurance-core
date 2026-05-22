/**
 * Reinsurance Rating History Page
 * Displays reinsurer rating history from GetReinsurerCreditHistory API
 */
import { Select } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import type { ReinsurerRating } from '@/types/reinsurance'
import { Calendar, Save, Star, X } from 'lucide-react'
import {
    CompactDatePicker,
    RiDataTable,
    RiPageHeader,
    deleteAction,
    editAction,
    viewAction,
} from '../../shared'
import { useReinsurerRatings } from './Hooks'

// Rating form data type

export function ReinsurerRatings() {
    const {
        t,
        data,
        page,
        setPage,
        columns,
        pageSize,
        agencies,
        loadData,
        isSaving,
        formData,
        isLoading,
        openModal,
        showModal,
        handleSave,
        formErrors,
        closeModal,
        reinsurers,
        searchTerm,
        setFormData,
        ratingCodes,
        setPageSize,
        handleDelete,
        editingRating,
        setSearchTerm,
        filterGroups,
        isLoadingRatings,
        handleAgencyChange,
        viewingRating,
        openViewModal,
        closeViewModal,
        formatDate,
        getReinsurerName,
        getAgencyName,
    } = useReinsurerRatings()

    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title={t(
                    'reinsurance.pages.reinsurerRatings.title',
                    'Reinsurer Rating History'
                )}
                subtitle={t(
                    'reinsurance.pages.reinsurerRatings.subtitle',
                    'Manage rating history for reinsurers'
                )}
                icon={Star}
                searchPlaceholder={t(
                    'reinsurance.pages.reinsurerRatings.searchPlaceholder',
                    'Search ratings...'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                onAdd={() => openModal()}
                addLabel={t(
                    'reinsurance.pages.reinsurerRatings.addNew',
                    'Add Rating'
                )}
                onRefresh={loadData}
                filterGroups={filterGroups}
            />

            <RiDataTable
                data={data.data}
                columns={columns}
                isLoading={isLoading}
                page={page}
                pageSize={pageSize}
                total={data.total}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                actions={[
                    viewAction<ReinsurerRating>((item) => openViewModal(item)),
                    editAction<ReinsurerRating>((item) => openModal(item)),
                    deleteAction<ReinsurerRating>(handleDelete),
                ]}
                compact
                onRowClick={(item) => openViewModal(item)}
                emptyMessage={t(
                    'reinsurance.pages.reinsurerRatings.noData',
                    'No rating history records found'
                )}
            />

            {/* View Modal */}
            {viewingRating && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
                    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-md animate-fade-in">
                        {/* Header */}
                        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-slate-700">
                            <div className="flex items-center gap-3">
                                <div className="p-1.5 bg-primary-100 dark:bg-primary-900/30 rounded-lg">
                                    <Star className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                </div>
                                <div>
                                    <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                                        {t(
                                            'reinsurance.pages.reinsurerRatings.viewRating',
                                            'Rating Details'
                                        )}
                                    </h2>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                        {getReinsurerName(viewingRating)}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={closeViewModal}
                                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition-colors"
                                aria-label="Close"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="px-4 py-3 space-y-3">
                            {/* Reinsurer */}
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <p className="text-[10px] uppercase font-medium text-gray-500 dark:text-gray-400 mb-0.5">
                                        {t(
                                            'reinsurance.tables.headers.reinsurer',
                                            'Reinsurer'
                                        )}
                                    </p>
                                    <p className="text-xs font-medium text-gray-900 dark:text-white">
                                        {getReinsurerName(viewingRating)}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                        {viewingRating.reinsurerCode}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] uppercase font-medium text-gray-500 dark:text-gray-400 mb-0.5">
                                        {t(
                                            'reinsurance.tables.headers.ratingAgency',
                                            'Rating Agency'
                                        )}
                                    </p>
                                    <p className="text-xs font-medium text-gray-900 dark:text-white">
                                        {getAgencyName(viewingRating)}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                        {viewingRating.agencyCode}
                                    </p>
                                </div>
                            </div>

                            {/* Rating Code */}
                            <div>
                                <p className="text-[10px] uppercase font-medium text-gray-500 dark:text-gray-400 mb-0.5">
                                    {t(
                                        'reinsurance.pages.ratingAgencies.ratingCode',
                                        'Rating Code'
                                    )}
                                </p>
                                <span className="inline-flex items-center px-2.5 py-1 text-sm font-bold bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-lg">
                                    {viewingRating.ratingCode}
                                </span>
                            </div>

                            {/* Dates */}
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <p className="text-[10px] uppercase font-medium text-gray-500 dark:text-gray-400 mb-0.5">
                                        {t(
                                            'reinsurance.tables.headers.effectiveFrom',
                                            'Effective From'
                                        )}
                                    </p>
                                    <p className="text-xs text-gray-900 dark:text-white flex items-center gap-1">
                                        <Calendar className="w-3 h-3 text-gray-400" />
                                        {formatDate(
                                            viewingRating.effectiveFrom
                                        )}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] uppercase font-medium text-gray-500 dark:text-gray-400 mb-0.5">
                                        {t(
                                            'reinsurance.tables.headers.effectiveTo',
                                            'Effective To'
                                        )}
                                    </p>
                                    <p className="text-xs flex items-center gap-1">
                                        {viewingRating.effectiveTo ? (
                                            <>
                                                <Calendar className="w-3 h-3 text-gray-400" />
                                                <span className="text-gray-900 dark:text-white">
                                                    {formatDate(
                                                        viewingRating.effectiveTo
                                                    )}
                                                </span>
                                            </>
                                        ) : (
                                            <span className="font-medium text-emerald-600 dark:text-emerald-400">
                                                {t(
                                                    'reinsurance.pages.accountingYears.current',
                                                    'Current'
                                                )}
                                            </span>
                                        )}
                                    </p>
                                </div>
                            </div>

                            {/* Remarks */}
                            {viewingRating.remarks && (
                                <div>
                                    <p className="text-[10px] uppercase font-medium text-gray-500 dark:text-gray-400 mb-0.5">
                                        {t('common.remarks', 'Remarks')}
                                    </p>
                                    <p className="text-xs text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-slate-700/50 rounded-lg px-3 py-2 max-h-24 overflow-y-auto break-words whitespace-pre-wrap">
                                        {viewingRating.remarks}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="flex items-center justify-end gap-3 px-4 py-3 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50 rounded-b-xl">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={closeViewModal}
                            >
                                {t('common.close', 'Close')}
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={() => {
                                    closeViewModal()
                                    openModal(viewingRating)
                                }}
                            >
                                {t('common.edit', 'Edit')}
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add/Edit Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
                    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-lg animate-fade-in">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-slate-700">
                            <div className="flex items-center gap-3">
                                <div className="p-1.5 bg-primary-100 dark:bg-primary-900/30 rounded-lg">
                                    <Star className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                </div>
                                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                                    {editingRating
                                        ? t(
                                              'reinsurance.pages.reinsurerRatings.editRating',
                                              'Edit Rating History'
                                          )
                                        : t(
                                              'reinsurance.pages.reinsurerRatings.addRating',
                                              'Add Rating History'
                                          )}
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition-colors"
                                aria-label="Close"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="px-4 py-3 space-y-3">
                            {/* Reinsurer */}
                            <div>
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t(
                                        'reinsurance.tables.headers.reinsurer',
                                        'Reinsurer'
                                    )}{' '}
                                    <span className="text-rose-500">*</span>
                                </label>
                                <Select
                                    value={formData.reinsurerCode}
                                    onChange={(value) =>
                                        setFormData({
                                            ...formData,
                                            reinsurerCode: value as string,
                                        })
                                    }
                                    options={reinsurers.map((reinsurer) => ({
                                        value: reinsurer.value,
                                        label: reinsurer.label,
                                    }))}
                                    placeholder={t(
                                        'reinsurance.pages.reinsurerRatings.selectReinsurer',
                                        'Select Reinsurer'
                                    )}
                                    size="sm"
                                    className={
                                        formErrors.reinsurerCode
                                            ? 'border-rose-500'
                                            : ''
                                    }
                                />
                                {formErrors.reinsurerCode && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {formErrors.reinsurerCode}
                                    </p>
                                )}
                            </div>

                            {/* Rating Agency */}
                            <div>
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t(
                                        'reinsurance.tables.headers.ratingAgency',
                                        'Rating Agency'
                                    )}{' '}
                                    <span className="text-rose-500">*</span>
                                </label>
                                <Select
                                    value={formData.agencyCode}
                                    onChange={(value) =>
                                        handleAgencyChange(value as string)
                                    }
                                    options={agencies
                                        .filter((agency) => agency.active)
                                        .map((agency) => ({
                                            value: agency.value,
                                            label: agency.label,
                                        }))}
                                    placeholder={t(
                                        'reinsurance.pages.reinsurerRatings.selectRatingAgency',
                                        'Select Rating Agency'
                                    )}
                                    size="sm"
                                    className={
                                        formErrors.agencyCode
                                            ? 'border-rose-500'
                                            : ''
                                    }
                                />
                                {formErrors.agencyCode && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {formErrors.agencyCode}
                                    </p>
                                )}
                            </div>

                            {/* Rating Code - Dropdown populated from GetRatingMaster */}
                            <div>
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t(
                                        'reinsurance.pages.ratingAgencies.ratingCode',
                                        'Rating Code'
                                    )}{' '}
                                    <span className="text-rose-500">*</span>
                                </label>
                                <div className="relative">
                                    <Select
                                        value={formData.ratingCode}
                                        onChange={(value) =>
                                            setFormData({
                                                ...formData,
                                                ratingCode: value as string,
                                            })
                                        }
                                        disabled={
                                            !formData.agencyCode ||
                                            isLoadingRatings
                                        }
                                        options={ratingCodes.map((code) => ({
                                            value: code.value,
                                            label: code.label,
                                        }))}
                                        placeholder={
                                            !formData.agencyCode
                                                ? t(
                                                      'reinsurance.pages.reinsurerRatings.selectAgencyFirst',
                                                      'Select Rating Agency first'
                                                  )
                                                : isLoadingRatings
                                                  ? t(
                                                        'reinsurance.pages.ratingAgencies.loadingRatings',
                                                        'Loading ratings...'
                                                    )
                                                  : ratingCodes.length === 0
                                                    ? t(
                                                          'reinsurance.pages.reinsurerRatings.noRatingsAvailable',
                                                          'No ratings available'
                                                      )
                                                    : t(
                                                          'reinsurance.pages.reinsurerRatings.selectRatingCode',
                                                          'Select Rating Code'
                                                      )
                                        }
                                        size="sm"
                                        className={
                                            formErrors.ratingCode
                                                ? 'border-rose-500'
                                                : ''
                                        }
                                    />
                                    {isLoadingRatings && (
                                        <div className="absolute right-8 top-1/2 -translate-y-1/2">
                                            <div className="w-4 h-4 border-2 border-gray-400 dark:border-gray-500 border-t-transparent rounded-full animate-spin" />
                                        </div>
                                    )}
                                </div>
                                {formErrors.ratingCode && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {formErrors.ratingCode}
                                    </p>
                                )}
                                {!formData.agencyCode && (
                                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                        {t(
                                            'reinsurance.pages.reinsurerRatings.selectAgencyHint',
                                            'Please select a Rating Agency to see available rating codes'
                                        )}
                                    </p>
                                )}
                            </div>

                            {/* Effective Dates */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        {t(
                                            'reinsurance.tables.headers.effectiveFrom',
                                            'Effective From'
                                        )}{' '}
                                        <span className="text-rose-500">*</span>
                                    </label>
                                    <CompactDatePicker
                                        value={formData.effectiveFrom}
                                        onChange={(value) =>
                                            setFormData({
                                                ...formData,
                                                effectiveFrom: value,
                                            })
                                        }
                                        error={formErrors.effectiveFrom}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        {t(
                                            'reinsurance.tables.headers.effectiveTo',
                                            'Effective To'
                                        )}
                                    </label>
                                    <CompactDatePicker
                                        value={formData.effectiveTo}
                                        onChange={(value) =>
                                            setFormData({
                                                ...formData,
                                                effectiveTo: value,
                                            })
                                        }
                                    />
                                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                                        {t(
                                            'reinsurance.pages.reinsurerRatings.leaveEmptyHint',
                                            'Leave empty for current rating'
                                        )}
                                    </p>
                                </div>
                            </div>

                            {/* Remarks */}
                            <div>
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t('common.remarks', 'Remarks')}
                                </label>
                                <textarea
                                    value={formData.remarks}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            remarks: e.target.value.slice(
                                                0,
                                                200
                                            ),
                                        })
                                    }
                                    placeholder={t(
                                        'reinsurance.pages.reinsurerRatings.remarksPlaceholder',
                                        'e.g., Annual rating review, Rating upgrade, etc.'
                                    )}
                                    maxLength={200}
                                    rows={2}
                                    className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none"
                                />
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex items-center justify-end gap-3 px-4 py-3 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50 rounded-b-xl">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={closeModal}
                            >
                                {t('common.cancel', 'Cancel')}
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                icon={<Save />}
                                onClick={handleSave}
                                loading={isSaving}
                            >
                                {editingRating
                                    ? t('common.update', 'Update')
                                    : t('common.save', 'Save')}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default ReinsurerRatings
