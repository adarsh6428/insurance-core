/**
 * FRN Filing Modal Component
 * Portal modal for creating/editing FRN records
 */
import { useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { clsx } from 'clsx'
import { FileText, Plus, Save, X } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { CompactDatePicker } from '../../../shared'

import type { IFRNMaster, IFRNFormData } from '../types'

interface FRNFilingModalProps {
    isOpen: boolean
    frnName: string
    editingFiling: IFRNMaster | null
    formData: IFRNFormData
    formErrors: Record<string, string>
    isSaving: boolean
    onClose: () => void
    onSave: () => void
    onUpdateField: <K extends keyof IFRNFormData>(
        field: K,
        value: IFRNFormData[K]
    ) => void
}

export const FRNFilingModal = ({
    isOpen,
    frnName,
    editingFiling,
    formData,
    formErrors,
    isSaving,
    onClose,
    onSave,
    onUpdateField,
}: FRNFilingModalProps) => {
    const { t } = useTranslation()
    const isEditMode = !!editingFiling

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
                aria-labelledby="frn-filing-modal-title"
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
                            <FileText className="w-4 h-4" />
                        </div>
                        <div>
                            <h3
                                id="frn-filing-modal-title"
                                className="text-sm font-semibold text-slate-900 dark:text-slate-100"
                            >
                                {isEditMode
                                    ? t(
                                          'reinsurance.pages.frn.editFiling',
                                          'Edit Filing'
                                      )
                                    : t(
                                          'reinsurance.pages.frn.addFiling',
                                          'Add Filing'
                                      )}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {frnName}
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
                    {/* FRN Number */}
                    <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t(
                                'reinsurance.pages.frn.filingRefNo',
                                'FRN Number'
                            )}{' '}
                            <span className="text-rose-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={formData.frnnumber}
                            onChange={(e) =>
                                onUpdateField('frnnumber', e.target.value)
                            }
                            placeholder="e.g., FRN2025001"
                            className={clsx(
                                'w-full h-8 px-3 py-1.5 text-xs bg-white dark:bg-slate-700 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-hidden transition-all',
                                formErrors.frnnumber
                                    ? 'border-rose-500'
                                    : 'border-gray-200 dark:border-slate-600'
                            )}
                        />
                        {formErrors.frnnumber && (
                            <p className="mt-1 text-xs text-rose-500">
                                {formErrors.frnnumber}
                            </p>
                        )}
                    </div>

                    {/* Valid From & Valid To */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                {t(
                                    'reinsurance.pages.frn.validFrom',
                                    'Valid From'
                                )}{' '}
                                <span className="text-rose-500">*</span>
                            </label>
                            <CompactDatePicker
                                value={formData.validfrom}
                                onChange={(value) =>
                                    onUpdateField('validfrom', value)
                                }
                                error={formErrors.validfrom}
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                {t('reinsurance.pages.frn.validTo', 'Valid To')}
                            </label>
                            <CompactDatePicker
                                value={formData.validto}
                                onChange={(value) =>
                                    onUpdateField('validto', value)
                                }
                            />
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                {t(
                                    'reinsurance.pages.frn.validToHint',
                                    'Leave empty for active FRN'
                                )}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-3 px-4 py-3 border-t border-slate-200/80 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 rounded-b-2xl">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onClose}
                        disabled={isSaving}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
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
