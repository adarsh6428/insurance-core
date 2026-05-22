/**
 * StepEditModal - Modal for inline editing of step components
 * Used in View Mode to allow underwriters to edit sections without navigating away
 */
import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { X, Save, Loader2 } from 'lucide-react'
import { createPortal } from 'react-dom'

export interface StepEditModalProps {
    /** Whether the modal is open */
    isOpen: boolean
    /** Close handler */
    onClose: () => void
    /** Save handler - receives the updated form data */
    onSave: (updates: Record<string, unknown>) => void
    /** Title shown in modal header */
    stepTitle: string
    /** Icon to show next to title */
    stepIcon?: React.ReactNode
    /** The step component to render */
    StepComponent: React.FC<{
        formData: Record<string, unknown>
        updateFormData: (updates: Record<string, unknown>) => void
        errorFields?: Set<string>
        readOnly?: boolean
    }>
    /** Initial form data to populate the step */
    initialFormData: Record<string, unknown>
    /** Additional props to pass to the step component */
    stepProps?: Record<string, unknown>
    /** Whether save is in progress */
    saving?: boolean
}

export const StepEditModal: React.FC<StepEditModalProps> = ({
    isOpen,
    onClose,
    onSave,
    stepTitle,
    stepIcon,
    StepComponent,
    initialFormData,
    stepProps = {},
    saving = false,
}) => {
    const { t } = useTranslation()

    // Local copy of form data for editing
    const [localFormData, setLocalFormData] =
        useState<Record<string, unknown>>(initialFormData)
    const [errorFields, setErrorFields] = useState<Set<string>>(new Set())
    const [hasChanges, setHasChanges] = useState(false)

    // Reset local state when modal opens
    useEffect(() => {
        if (isOpen) {
            setLocalFormData(initialFormData)
            setErrorFields(new Set())
            setHasChanges(false)
        }
    }, [isOpen, initialFormData])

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

    // Prevent body scroll when modal is open (with scrollbar compensation)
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

    const handleUpdateFormData = useCallback(
        (updates: Record<string, unknown>) => {
            setLocalFormData((prev) => ({ ...prev, ...updates }))
            setHasChanges(true)
            // Clear errors for updated fields
            const updatedKeys = Object.keys(updates)
            setErrorFields((prev) => {
                const newErrors = new Set(prev)
                updatedKeys.forEach((k) => newErrors.delete(k))
                return newErrors
            })
        },
        []
    )

    const handleSave = () => {
        onSave(localFormData)
    }

    if (!isOpen) return null

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop with blur */}
            <div
                className={clsx(
                    'absolute inset-0 transition-all duration-300',
                    'bg-slate-900/50 dark:bg-black/70',
                    'backdrop-blur-xs'
                )}
                onClick={onClose}
                aria-hidden="true"
            />

            {/* Modal */}
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="step-modal-title"
                className={clsx(
                    'relative w-full max-w-[95vw] lg:max-w-4xl xl:max-w-5xl',
                    'max-h-[90vh] flex flex-col',
                    // Glass effect
                    'bg-white dark:bg-slate-800',
                    'backdrop-blur-xl',
                    'rounded-2xl',
                    'shadow-2xl shadow-slate-900/20 dark:shadow-black/40',
                    'border border-white/20 dark:border-slate-700/50',
                    // Animation
                    'animate-fade-in'
                )}
            >
                {/* Header */}
                <div
                    className={clsx(
                        'flex items-center justify-between px-6 py-4 shrink-0',
                        'border-b border-slate-200/80 dark:border-slate-700/80'
                    )}
                >
                    <div className="flex items-center gap-3">
                        {stepIcon && (
                            <div
                                className={clsx(
                                    'w-10 h-10 rounded-xl flex items-center justify-center',
                                    'bg-primary-100 dark:bg-slate-700',
                                    'text-primary-600 dark:text-primary-400'
                                )}
                            >
                                {stepIcon}
                            </div>
                        )}
                        <div>
                            <h3
                                id="step-modal-title"
                                className="text-lg font-semibold text-slate-900 dark:text-slate-100 tracking-tight"
                            >
                                {t('wizard.editSection', 'Edit')} {stepTitle}
                            </h3>
                            {hasChanges && (
                                <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                                    {t(
                                        'wizard.unsavedChanges',
                                        'You have unsaved changes'
                                    )}
                                </p>
                            )}
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        aria-label={t('common.close')}
                        className={clsx(
                            'flex items-center justify-center w-9 h-9 rounded-lg',
                            'text-slate-500 dark:text-slate-400',
                            'hover:bg-slate-100 dark:hover:bg-slate-700/80',
                            'hover:text-slate-700 dark:hover:text-slate-200',
                            'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500',
                            'transition-all duration-200'
                        )}
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content - Scrollable */}
                <div className="flex-1 overflow-y-auto p-6">
                    <StepComponent
                        formData={localFormData}
                        updateFormData={handleUpdateFormData}
                        errorFields={errorFields}
                        readOnly={false}
                        {...stepProps}
                    />
                </div>

                {/* Footer - Fixed */}
                <div
                    className={clsx(
                        'flex items-center justify-end gap-3 px-6 py-4 shrink-0',
                        'border-t border-slate-200/80 dark:border-slate-700/80',
                        'bg-slate-50 dark:bg-slate-900'
                    )}
                >
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className={clsx(
                            'px-5 py-2.5 text-sm font-medium rounded-xl',
                            'text-slate-700 dark:text-slate-300',
                            'bg-white dark:bg-slate-700',
                            'border border-slate-200 dark:border-slate-600',
                            'hover:bg-slate-50 dark:hover:bg-slate-600',
                            'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-slate-500',
                            'transition-colors duration-200',
                            'disabled:opacity-50 disabled:cursor-not-allowed'
                        )}
                    >
                        {t('common.cancel')}
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving || !hasChanges}
                        className={clsx(
                            'flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-xl',
                            'text-white',
                            'bg-primary-600 hover:bg-primary-700',
                            'dark:bg-primary-500 dark:hover:bg-primary-600',
                            'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500',
                            'focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-800',
                            'transition-all duration-200',
                            'disabled:opacity-50 disabled:cursor-not-allowed'
                        )}
                    >
                        {saving ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                {t('common.saving', 'Saving...')}
                            </>
                        ) : (
                            <>
                                <Save className="w-4 h-4" />
                                {t('modal.saveChanges', 'Save Changes')}
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    )
}

StepEditModal.displayName = 'StepEditModal'
