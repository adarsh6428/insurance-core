import { Button } from '@/components/ui/Button'
import { Checkbox, Input, Select } from '@/components/ui/form-inputs'
import { useTranslation } from '@/context/LanguageContext'
import { useCountryOptions } from '@/hooks/queries/useCountryOptions'
import type { RatingAuthority } from '@/types/reinsurance'
import { clsx } from 'clsx'
import { Award, Plus, Save, X } from 'lucide-react'
import { useCallback, useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { AgencyFormData } from '../types'

interface RatingAgencyModalProps {
    isOpen: boolean
    editingAgency: RatingAuthority | null
    formData: AgencyFormData
    formErrors: Record<string, string>
    isSaving: boolean
    onClose: () => void
    onSave: () => void
    onUpdateField: <K extends keyof AgencyFormData>(
        field: K,
        value: AgencyFormData[K]
    ) => void
}

export const RatingAgencyModal = ({
    isOpen,
    editingAgency,
    formData,
    formErrors,
    isSaving,
    onClose,
    onSave,
    onUpdateField,
}: RatingAgencyModalProps) => {
    const { t } = useTranslation()
    const isEditMode = !!editingAgency
    const { dropdownOptions: countryOptions } = useCountryOptions()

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
                aria-labelledby="agency-modal-title"
                className={clsx(
                    'relative w-full max-w-lg',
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
                            <Award className="w-4 h-4" />
                        </div>
                        <div>
                            <h3
                                id="agency-modal-title"
                                className="text-sm font-semibold text-slate-900 dark:text-slate-100"
                            >
                                {isEditMode
                                    ? t(
                                          'reinsurance.pages.ratingAgencies.editAgency',
                                          'Edit Rating Agency'
                                      )
                                    : t(
                                          'reinsurance.pages.ratingAgencies.addAgency',
                                          'Add Rating Agency'
                                      )}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {t(
                                    'reinsurance.pages.ratingAgencies.agencyModalSubtitle',
                                    'Manage credit rating agency details'
                                )}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition-colors"
                        aria-label="Close"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Body */}
                <div className="px-4 py-3 space-y-3">
                    {/* Agency Code */}
                    <Input
                        label={t(
                            'reinsurance.pages.ratingAgencies.agencyCode',
                            'Agency Code'
                        )}
                        value={formData.authorityCode}
                        onChange={(e) =>
                            onUpdateField(
                                'authorityCode',
                                e.target.value.toUpperCase()
                            )
                        }
                        placeholder="e.g., CRISIL"
                        required
                        error={formErrors.authorityCode}
                        size="sm"
                    />

                    {/* Agency Name */}
                    <Input
                        label={t(
                            'reinsurance.pages.ratingAgencies.agencyName',
                            'Agency Name'
                        )}
                        value={formData.authorityName}
                        onChange={(e) =>
                            onUpdateField('authorityName', e.target.value)
                        }
                        placeholder="e.g., Credit Rating Information Services of India Limited"
                        required
                        error={formErrors.authorityName}
                        size="sm"
                    />

                    {/* Country and Website */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                {t(
                                    'reinsurance.pages.ratingAgencies.country',
                                    'Country'
                                )}
                            </label>
                            <Select
                                value={formData.countryCode || ''}
                                onChange={(value) =>
                                    onUpdateField(
                                        'countryCode',
                                        value as string
                                    )
                                }
                                options={countryOptions}
                                error={formErrors.countryCode}
                                size="sm"
                            />
                            {formErrors.countryCode && (
                                <p className="mt-1 text-sm text-red-500">
                                    {formErrors.countryCode}
                                </p>
                            )}
                        </div>
                        <Input
                            label={t(
                                'reinsurance.pages.ratingAgencies.website',
                                'Website'
                            )}
                            type="url"
                            value={formData.website}
                            onChange={(e) =>
                                onUpdateField('website', e.target.value)
                            }
                            placeholder="https://www.example.com"
                            error={formErrors.website}
                            size="sm"
                        />
                    </div>

                    {/* Checkboxes */}
                    <div className="flex items-center gap-6">
                        <Checkbox
                            label={t(
                                'reinsurance.pages.ratingAgencies.isIrdaiRecognized',
                                'IRDAI Recognized'
                            )}
                            checked={formData.isIrdaiRecognized}
                            onChange={(e) =>
                                onUpdateField(
                                    'isIrdaiRecognized',
                                    e.target.checked
                                )
                            }
                        />
                        <Checkbox
                            label={t(
                                'reinsurance.pages.ratingAgencies.isActive',
                                'Active'
                            )}
                            checked={formData.isActive}
                            onChange={(e) =>
                                onUpdateField('isActive', e.target.checked)
                            }
                        />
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
