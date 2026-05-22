/**
 * ConfirmDialog - Confirmation dialog using shared Modal component
 * Used for delete confirmations and destructive actions
 * Matches finance modal UX with pill buttons and gradients
 */
import React from 'react'
import { AlertTriangle, Trash2, Loader2 } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'

type ConfirmVariant = 'danger' | 'warning' | 'info'

interface ConfirmDialogProps {
    isOpen: boolean
    onClose: () => void
    onConfirm: () => void
    title: string
    description: string
    confirmLabel?: string
    cancelLabel?: string
    variant?: ConfirmVariant
    isLoading?: boolean
}

const variantConfig: Record<
    ConfirmVariant,
    {
        icon: React.ReactNode
        iconBg: string
        confirmGradient: string
    }
> = {
    danger: {
        icon: <Trash2 className="w-6 h-6 text-red-500" />,
        iconBg: 'bg-red-100 dark:bg-red-900/20',
        confirmGradient:
            'from-red-600 to-red-700 hover:from-red-700 hover:to-red-800',
    },
    warning: {
        icon: <AlertTriangle className="w-6 h-6 text-amber-500" />,
        iconBg: 'bg-amber-100 dark:bg-amber-900/20',
        confirmGradient:
            'from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800',
    },
    info: {
        icon: <AlertTriangle className="w-6 h-6 text-blue-500" />,
        iconBg: 'bg-blue-100 dark:bg-blue-900/20',
        confirmGradient:
            'from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800',
    },
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    description,
    confirmLabel,
    cancelLabel,
    variant = 'danger',
    isLoading = false,
}) => {
    const { t } = useTranslation()
    const config = variantConfig[variant]
    const effectiveConfirmLabel = confirmLabel || t('common.confirm', 'Confirm')
    const effectiveCancelLabel = cancelLabel || t('common.cancel', 'Cancel')

    const footer = (
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-2 sm:gap-3">
            <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="px-5 py-2.5 border border-slate-300 dark:border-slate-600 rounded-full text-gray-700 dark:text-gray-300 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 text-sm"
            >
                {effectiveCancelLabel}
            </button>
            <button
                type="button"
                onClick={onConfirm}
                disabled={isLoading}
                className={`px-5 py-2.5 bg-linear-to-r ${config.confirmGradient} text-white rounded-full font-medium transition-all duration-200 hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 text-sm`}
            >
                {isLoading ? (
                    <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {t('common.processing', 'Processing...')}
                    </>
                ) : (
                    effectiveConfirmLabel
                )}
            </button>
        </div>
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="sm"
            showCloseButton={false}
            footer={footer}
        >
            <div className="text-center">
                {/* Icon */}
                <div
                    className={`w-12 h-12 rounded-full ${config.iconBg} flex items-center justify-center mb-4 mx-auto`}
                >
                    {config.icon}
                </div>

                {/* Title */}
                <h2 className="text-lg font-display font-semibold text-slate-900 dark:text-slate-100 mb-2">
                    {title}
                </h2>

                {/* Description */}
                <p className="text-slate-600 dark:text-slate-400 font-body text-sm">
                    {description}
                </p>
            </div>
        </Modal>
    )
}

export default ConfirmDialog
