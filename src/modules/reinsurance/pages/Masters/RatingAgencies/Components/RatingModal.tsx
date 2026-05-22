import { Button } from '@/components/ui/Button'
import type { RatingMasterItem } from '@/services/reinsurance/mockService'
import { clsx } from 'clsx'
import { Plus, Save, Star, X } from 'lucide-react'
import { useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from '@/context/LanguageContext'
import type { RatingFormData } from '../types'

interface RatingModalProps {
    isOpen: boolean
    agencyName: string
    editingRating: RatingMasterItem | null
    formData: RatingFormData
    formErrors: Record<string, string>
    isSaving: boolean
    onClose: () => void
    onSave: () => void
    onUpdateField: <K extends keyof RatingFormData>(
        field: K,
        value: RatingFormData[K]
    ) => void
}

export const RatingModal = ({
    isOpen,
    agencyName,
    editingRating,
    formData,
    formErrors,
    isSaving,
    onClose,
    onSave,
    onUpdateField,
}: RatingModalProps) => {
    const { t } = useTranslation()
    const isEditMode = !!editingRating

    // Handle escape key
    const handleEscape = useCallback(
        (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                onClose()
            }
        },
        [isOpen, onClose]
    )

    useEffect(() => {
        document.addEventListener('keydown', handleEscape)
        return () => document.removeEventListener('keydown', handleEscape)
    }, [handleEscape])

    // Prevent body scroll when modal is open
    useEffect(() => {
        if (isOpen) {
            const scrollbarWidth =
                window.innerWidth - document.documentElement.clientWidth
            document.body.style.overflow = 'hidden'
            document.body.style.paddingRight = `${scrollbarWidth}px`
        } else {
            document.body.style.overflow = ''
            document.body.style.paddingRight = ''
        }
        return () => {
            document.body.style.overflow = ''
            document.body.style.paddingRight = ''
        }
    }, [isOpen])

    if (!isOpen) return null

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs transition-all duration-300"
                onClick={onClose}
                aria-hidden="true"
            />

            {/* Modal */}
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="rating-modal-title"
                className={clsx(
                    'relative w-full max-w-md',
                    'bg-white dark:bg-slate-800',
                    'rounded-2xl',
                    'shadow-2xl shadow-slate-900/20 dark:shadow-black/40',
                    'border border-white/20 dark:border-slate-700/50',
                    'animate-fade-in'
                )}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/80 dark:border-slate-700/80">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400">
                            <Star className="w-4 h-4" />
                        </div>
                        <div>
                            <h3
                                id="rating-modal-title"
                                className="text-sm font-semibold text-slate-900 dark:text-slate-100"
                            >
                                {isEditMode
                                    ? t(
                                          'reinsurance.pages.ratingAgencies.editRating',
                                          'Edit Rating'
                                      )
                                    : t(
                                          'reinsurance.pages.ratingAgencies.addRating',
                                          'Add Rating'
                                      )}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {agencyName}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="group flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 hover:text-rose-500 dark:hover:text-rose-400 transition-all duration-200"
                    >
                        <X className="w-5 h-5 group-hover:rotate-90 transition-transform duration-200" />
                    </button>
                </div>

                {/* Body */}
                <div className="px-4 py-3 space-y-3">
                    {/* Rating Code */}
                    <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t(
                                'reinsurance.pages.ratingAgencies.ratingCode',
                                'Rating Code'
                            )}{' '}
                            <span className="text-rose-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={formData.ratingCode}
                            onChange={(e) =>
                                onUpdateField(
                                    'ratingCode',
                                    e.target.value.toUpperCase()
                                )
                            }
                            placeholder="e.g., AAA, AA+, A-"
                            className={clsx(
                                'w-full h-8 px-3 py-1.5 text-xs bg-white dark:bg-slate-700 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-hidden transition-all',
                                formErrors.ratingCode
                                    ? 'border-rose-500'
                                    : 'border-gray-200 dark:border-slate-600'
                            )}
                        />
                        {formErrors.ratingCode && (
                            <p className="mt-1 text-xs text-rose-500">
                                {formErrors.ratingCode}
                            </p>
                        )}
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t('reinsurance.common.description', 'Description')}{' '}
                            <span className="text-rose-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={formData.ratingDescription}
                            onChange={(e) =>
                                onUpdateField(
                                    'ratingDescription',
                                    e.target.value
                                )
                            }
                            placeholder="e.g., Extremely Strong, Very Strong"
                            className={clsx(
                                'w-full h-8 px-3 py-1.5 text-xs bg-white dark:bg-slate-700 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-hidden transition-all',
                                formErrors.ratingDescription
                                    ? 'border-rose-500'
                                    : 'border-gray-200 dark:border-slate-600'
                            )}
                        />
                        {formErrors.ratingDescription && (
                            <p className="mt-1 text-xs text-rose-500">
                                {formErrors.ratingDescription}
                            </p>
                        )}
                    </div>

                    {/* Rank and Category */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                {t('reinsurance.tables.headers.rank', 'Rank')}{' '}
                                <span className="text-rose-500">*</span>
                            </label>
                            <input
                                type="number"
                                min="1"
                                value={formData.ratingRank}
                                onChange={(e) =>
                                    onUpdateField(
                                        'ratingRank',
                                        parseInt(e.target.value) || 1
                                    )
                                }
                                className={clsx(
                                    'w-full h-8 px-3 py-1.5 text-xs bg-white dark:bg-slate-700 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-hidden transition-all',
                                    formErrors.ratingRank
                                        ? 'border-rose-500'
                                        : 'border-gray-200 dark:border-slate-600'
                                )}
                            />
                            <p className="mt-1 text-xs text-gray-500">
                                {t(
                                    'reinsurance.pages.ratingAgencies.rankHint',
                                    'Lower = Better rating'
                                )}
                            </p>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                {t(
                                    'reinsurance.tables.headers.category',
                                    'Category'
                                )}
                            </label>
                            <select
                                value={formData.ratingCategory}
                                onChange={(e) =>
                                    onUpdateField(
                                        'ratingCategory',
                                        e.target.value
                                    )
                                }
                                className="w-full h-8 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-hidden transition-all"
                            >
                                <option value="">Select Category</option>
                                <option value="investmentgrade">
                                    Investment Grade
                                </option>
                                <option value="speculativegrade">
                                    Speculative Grade
                                </option>
                            </select>
                        </div>
                    </div>

                    {/* CBR Eligible */}
                    <div className="flex items-center gap-3">
                        <input
                            type="checkbox"
                            id="cbrEligible"
                            checked={formData.isCbrEligible}
                            onChange={(e) =>
                                onUpdateField('isCbrEligible', e.target.checked)
                            }
                            className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                        />
                        <label
                            htmlFor="cbrEligible"
                            className="text-xs text-gray-700 dark:text-gray-300"
                        >
                            {t(
                                'reinsurance.pages.ratingAgencies.cbrEligibleLabel',
                                'CBR Eligible (Cross Border Reinsurance)'
                            )}
                        </label>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-3 px-4 py-3 border-t border-slate-200/80 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 rounded-b-2xl">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSaving}
                        className="text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600"
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        icon={isEditMode ? <Save /> : <Plus />}
                        onClick={onSave}
                        loading={isSaving}
                    >
                        {isEditMode
                            ? t('common.update', 'Update')
                            : t('common.save', 'Save')}
                    </Button>
                </div>
            </div>
        </div>,
        document.body
    )
}
