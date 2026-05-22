/**
 * ActionResultModal - Shared success/failure modal for workflow actions
 * Used by: ApplicationDetail, QuoteActionsModal, and other workflow action handlers
 *
 * Shows a success or failure state with auto-redirect countdown
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useNavigate } from 'react-router-dom'
import { clsx } from 'clsx'
import { CheckCircle, XCircle } from 'lucide-react'
import { Modal } from './Modal'

export type ActionResultType = 'success' | 'rejected' | 'referred'

interface ActionResultModalProps {
    /** Whether the modal is open */
    isOpen: boolean
    /** Result type determines icon and message */
    resultType: ActionResultType
    /** Custom title (optional - uses default based on resultType) */
    title?: string
    /** Custom message (optional - uses default based on resultType) */
    message?: string
    /** References to display as key-value pairs (e.g., { 'Quote ID': 'Q001', 'Proposal ID': 'P001' }) */
    references?: Record<string, string | undefined | null>
    /** Redirect path after countdown. Pass null to skip navigation. Defaults to null (no redirect) — callers should explicitly set a path. */
    redirectTo?: string | null
    /** Countdown delay in seconds (default: 5) */
    countdownDelay?: number
    /** Callback when modal auto-closes */
    onClose?: () => void
}

/**
 * Result type configurations
 */
const RESULT_CONFIGS = {
    success: {
        icon: CheckCircle,
        iconBg: 'bg-emerald-100 dark:bg-emerald-900/30',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        titleKey: 'actionResult.success',
        titleFallback: 'Action Completed',
        messageKey: 'actionResult.successMessage',
        messageFallback: 'Your action has been successfully submitted.',
    },
    rejected: {
        icon: XCircle,
        iconBg: 'bg-red-100 dark:bg-red-900/30',
        iconColor: 'text-red-600 dark:text-red-400',
        titleKey: 'actionResult.rejected',
        titleFallback: 'Request Rejected',
        messageKey: 'actionResult.rejectedMessage',
        messageFallback: 'The request has been rejected.',
    },
    referred: {
        icon: CheckCircle,
        iconBg: 'bg-primary-100 dark:bg-primary-900-30',
        iconColor: 'text-primary-600 dark:text-primary-400',
        titleKey: 'actionResult.referred',
        titleFallback: 'Referral Submitted',
        messageKey: 'actionResult.referredMessage',
        messageFallback: 'Your request has been submitted for review.',
    },
} as const

export const ActionResultModal: React.FC<ActionResultModalProps> = ({
    isOpen,
    resultType,
    title,
    message,
    references,
    redirectTo = null,
    countdownDelay = 5,
    onClose,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const config = RESULT_CONFIGS[resultType]
    const IconComponent = config.icon

    const handleAutoClose = () => {
        onClose?.()
        if (redirectTo) {
            navigate(redirectTo)
        }
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={() => {}}
            title=""
            size="sm"
            closable={false}
            autoCloseDelay={countdownDelay}
            onAutoClose={handleAutoClose}
            countdownText={t(
                'actionResult.redirecting',
                'Redirecting in {{seconds}}s...'
            )}
        >
            <div className="flex flex-col items-center justify-center py-8 text-center">
                {/* Icon */}
                <div
                    className={clsx(
                        'w-20 h-20 rounded-full flex items-center justify-center mb-6 animate-fade-in',
                        config.iconBg
                    )}
                >
                    <IconComponent
                        className={clsx('w-10 h-10', config.iconColor)}
                    />
                </div>

                {/* Title */}
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                    {title || t(config.titleKey, config.titleFallback)}
                </h3>

                {/* Message */}
                <p className="text-gray-600 dark:text-gray-400">
                    {message || t(config.messageKey, config.messageFallback)}
                </p>

                {/* References */}
                {references && Object.keys(references).length > 0 && (
                    <div className="mt-4 flex flex-col gap-2">
                        {Object.entries(references).map(
                            ([label, value]) =>
                                value && (
                                    <div
                                        key={label}
                                        className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-700 rounded-lg"
                                    >
                                        <span className="text-sm text-slate-600 dark:text-slate-400">
                                            {label}:
                                        </span>
                                        <span className="text-sm font-semibold text-primary-600 dark:text-primary-400">
                                            {value}
                                        </span>
                                    </div>
                                )
                        )}
                    </div>
                )}
            </div>
        </Modal>
    )
}

ActionResultModal.displayName = 'ActionResultModal'
