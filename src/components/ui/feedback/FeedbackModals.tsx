/**
 * FeedbackModals - Premium fintech feedback modals with refined aesthetics
 *
 * Design: Luxury fintech with layered depth and memorable micro-interactions
 * Features:
 * - Floating animated particles per variant
 * - Morphing icon entrance with glow pulse
 * - Glassmorphism with layered depth
 * - Success confetti burst, error shake effect
 * - Staggered content animations
 * - Full dark mode + theme color support
 * - i18n ready with font-display/font-body hierarchy
 *
 * For global feedback, use FeedbackProvider + useFeedbackContext()
 */
import React, { useEffect, useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { Modal } from '../Modal'
import { Button } from '../Button'
import {
    CheckCircle,
    XCircle,
    AlertTriangle,
    Info,
    RefreshCw,
    Sparkles,
} from 'lucide-react'

// ===== Type Definitions =====

type FeedbackVariant = 'success' | 'error' | 'warning' | 'info'

// ===== Variant Configuration =====

const variantConfig: Record<
    FeedbackVariant,
    {
        // Icon colors
        iconGradient: string
        iconGlow: string
        iconGlowPulse: string
        pingColor: string
        outerRing: string
        // Particle colors
        particleColors: string[]
        // Details colors
        detailsBg: string
        detailsBorder: string
        bulletColor: string
        detailsText: string
        // Button colors
        buttonVariant: 'success' | 'danger' | 'warning' | 'primary'
        buttonGlow: string
    }
> = {
    success: {
        iconGradient: 'from-emerald-400 via-emerald-500 to-teal-600',
        iconGlow: 'shadow-[0_0_50px_-8px_rgba(16,185,129,0.6)]',
        iconGlowPulse: 'shadow-[0_0_60px_-4px_rgba(16,185,129,0.8)]',
        pingColor: 'bg-emerald-400/30 dark:bg-emerald-400/20',
        outerRing: 'bg-emerald-400/20 dark:bg-emerald-500/15',
        particleColors: [
            'bg-emerald-400',
            'bg-teal-400',
            'bg-green-300',
            'bg-emerald-300',
        ],
        detailsBg:
            'bg-linear-to-br from-emerald-50/80 to-teal-50/50 dark:from-emerald-950/40 dark:to-slate-800/60',
        detailsBorder: 'border-emerald-200/60 dark:border-emerald-700/40',
        bulletColor: 'bg-emerald-500 dark:bg-emerald-400',
        detailsText: 'text-emerald-800 dark:text-emerald-200',
        buttonVariant: 'success',
        buttonGlow: 'hover:shadow-[0_8px_30px_-6px_rgba(16,185,129,0.5)]',
    },
    error: {
        iconGradient: 'from-rose-400 via-rose-500 to-red-600',
        iconGlow: 'shadow-[0_0_50px_-8px_rgba(244,63,94,0.6)]',
        iconGlowPulse: 'shadow-[0_0_60px_-4px_rgba(244,63,94,0.8)]',
        pingColor: 'bg-rose-400/30 dark:bg-rose-400/20',
        outerRing: 'bg-rose-400/20 dark:bg-rose-500/15',
        particleColors: [
            'bg-rose-400',
            'bg-red-400',
            'bg-pink-300',
            'bg-rose-300',
        ],
        detailsBg:
            'bg-linear-to-br from-rose-50/80 to-red-50/50 dark:from-rose-950/40 dark:to-slate-800/60',
        detailsBorder: 'border-rose-200/60 dark:border-rose-700/40',
        bulletColor: 'bg-rose-500 dark:bg-rose-400',
        detailsText: 'text-rose-800 dark:text-rose-200',
        buttonVariant: 'danger',
        buttonGlow: 'hover:shadow-[0_8px_30px_-6px_rgba(244,63,94,0.5)]',
    },
    warning: {
        iconGradient: 'from-amber-400 via-amber-500 to-orange-600',
        iconGlow: 'shadow-[0_0_50px_-8px_rgba(245,158,11,0.6)]',
        iconGlowPulse: 'shadow-[0_0_60px_-4px_rgba(245,158,11,0.8)]',
        pingColor: 'bg-amber-400/30 dark:bg-amber-400/20',
        outerRing: 'bg-amber-400/20 dark:bg-amber-500/15',
        particleColors: [
            'bg-amber-400',
            'bg-orange-400',
            'bg-yellow-300',
            'bg-amber-300',
        ],
        detailsBg:
            'bg-linear-to-br from-amber-50/80 to-orange-50/50 dark:from-amber-950/40 dark:to-slate-800/60',
        detailsBorder: 'border-amber-200/60 dark:border-amber-700/40',
        bulletColor: 'bg-amber-500 dark:bg-amber-400',
        detailsText: 'text-amber-800 dark:text-amber-200',
        buttonVariant: 'warning',
        buttonGlow: 'hover:shadow-[0_8px_30px_-6px_rgba(245,158,11,0.5)]',
    },
    info: {
        iconGradient: 'from-blue-400 via-blue-500 to-indigo-600',
        iconGlow: 'shadow-[0_0_50px_-8px_rgba(59,130,246,0.6)]',
        iconGlowPulse: 'shadow-[0_0_60px_-4px_rgba(59,130,246,0.8)]',
        pingColor: 'bg-blue-400/30 dark:bg-blue-400/20',
        outerRing: 'bg-blue-400/20 dark:bg-blue-500/15',
        particleColors: [
            'bg-blue-400',
            'bg-indigo-400',
            'bg-cyan-300',
            'bg-blue-300',
        ],
        detailsBg:
            'bg-linear-to-br from-blue-50/80 to-indigo-50/50 dark:from-blue-950/40 dark:to-slate-800/60',
        detailsBorder: 'border-blue-200/60 dark:border-blue-700/40',
        bulletColor: 'bg-blue-500 dark:bg-blue-400',
        detailsText: 'text-blue-800 dark:text-blue-200',
        buttonVariant: 'primary',
        buttonGlow: 'hover:shadow-[0_8px_30px_-6px_rgba(59,130,246,0.5)]',
    },
}

// ===== Helper Functions =====

/**
 * Determine optimal modal size based on content
 */
const getModalSize = (
    explicitSize?: 'sm' | 'md',
    details?: string[]
): 'sm' | 'md' => {
    if (explicitSize) return explicitSize
    // Use 'md' when there are details for better readability of long text
    return details && details.length > 0 ? 'md' : 'sm'
}

// ===== Shared Components =====

/**
 * FloatingParticles - Animated particles that float around the icon
 */
interface FloatingParticlesProps {
    variant: FeedbackVariant
    isSuccess?: boolean
}

const FloatingParticles: React.FC<FloatingParticlesProps> = ({
    variant,
    isSuccess,
}) => {
    const config = variantConfig[variant]
    const [particles, setParticles] = useState<
        Array<{
            id: number
            x: number
            y: number
            size: number
            color: string
            delay: number
            duration: number
        }>
    >([])

    useEffect(() => {
        // Generate particles
        const count = isSuccess ? 12 : 6
        const newParticles = Array.from({ length: count }, (_, i) => ({
            id: i,
            x: Math.random() * 100,
            y: Math.random() * 100,
            size: Math.random() * 6 + 3,
            color: config.particleColors[i % config.particleColors.length],
            delay: Math.random() * 0.5,
            duration: Math.random() * 2 + 2,
        }))
        setParticles(newParticles)
    }, [config.particleColors, isSuccess])

    return (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {particles.map((particle) => (
                <div
                    key={particle.id}
                    className={clsx(
                        'absolute rounded-full opacity-60',
                        particle.color,
                        isSuccess
                            ? 'animate-confetti-burst'
                            : 'animate-float-particle'
                    )}
                    style={{
                        left: `${particle.x}%`,
                        top: `${particle.y}%`,
                        width: particle.size,
                        height: particle.size,
                        animationDelay: `${particle.delay}s`,
                        animationDuration: `${particle.duration}s`,
                    }}
                />
            ))}
        </div>
    )
}

/**
 * DetailsList - Renders bullet-point details with variant-specific styling
 */
interface DetailsListProps {
    details: string[]
    variant: FeedbackVariant
}

const DetailsList: React.FC<DetailsListProps> = ({ details, variant }) => {
    const config = variantConfig[variant]

    return (
        <div
            className={clsx(
                'mt-6 rounded-xl p-4 border backdrop-blur-xs overflow-hidden',
                config.detailsBg,
                config.detailsBorder
            )}
        >
            <ul className="space-y-3">
                {details.map((detail, index) => (
                    <li
                        key={index}
                        className="flex items-start gap-3 animate-stagger-in"
                        style={{ animationDelay: `${0.3 + index * 0.1}s` }}
                    >
                        {/* Bullet point - fixed position */}
                        <span
                            className={clsx(
                                'shrink-0 w-2 h-2 rounded-full mt-[7px]',
                                config.bulletColor
                            )}
                        />
                        {/* Detail text - with proper wrapping */}
                        <span
                            className={clsx(
                                'text-sm leading-relaxed break-words min-w-0 flex-1 font-body',
                                config.detailsText
                            )}
                        >
                            {detail}
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    )
}

/**
 * IconContainer - Animated icon with glow effects, morphing entrance, and particles
 */
interface IconContainerProps {
    variant: FeedbackVariant
    children: React.ReactNode
    showPing?: boolean
    showParticles?: boolean
    isError?: boolean
}

const IconContainer: React.FC<IconContainerProps> = ({
    variant,
    children,
    showPing = true,
    showParticles = true,
    isError = false,
}) => {
    const config = variantConfig[variant]
    const [isGlowing, setIsGlowing] = useState(false)

    useEffect(() => {
        // Trigger glow pulse after entrance
        const timer = setTimeout(() => setIsGlowing(true), 400)
        return () => clearTimeout(timer)
    }, [])

    return (
        <div className="relative flex items-center justify-center mb-6 h-28 w-28">
            {/* Floating particles */}
            {showParticles && (
                <FloatingParticles
                    variant={variant}
                    isSuccess={variant === 'success'}
                />
            )}

            {/* Ping animation - outer expanding ring */}
            {showPing && (
                <div
                    className={clsx(
                        'absolute w-24 h-24 rounded-full animate-ping opacity-60',
                        config.pingColor
                    )}
                    style={{ animationDuration: '2.5s' }}
                />
            )}

            {/* Outer glow ring - animated */}
            <div
                className={clsx(
                    'absolute w-20 h-20 rounded-full blur-md transition-all duration-1000',
                    config.outerRing,
                    isGlowing && 'scale-110 opacity-80'
                )}
            />

            {/* Secondary glow for depth */}
            <div
                className={clsx(
                    'absolute w-[4.5rem] h-[4.5rem] rounded-full opacity-60 blur-xs transition-all duration-700',
                    `bg-linear-to-br ${config.iconGradient}`,
                    isGlowing && 'scale-105'
                )}
            />

            {/* Main icon container */}
            <div
                className={clsx(
                    'relative w-16 h-16 rounded-2xl flex items-center justify-center',
                    'bg-linear-to-br shadow-2xl',
                    'transform transition-all duration-500',
                    'hover:scale-105',
                    config.iconGradient,
                    isGlowing ? config.iconGlowPulse : config.iconGlow,
                    isError && 'animate-shake-subtle'
                )}
                style={{
                    animation: isError
                        ? 'iconEntrance 0.5s ease-out forwards, shake-subtle 0.5s ease-in-out 0.5s'
                        : 'iconEntrance 0.5s ease-out forwards',
                }}
            >
                {/* Inner highlight */}
                <div className="absolute inset-0 rounded-2xl bg-linear-to-br from-white/30 via-white/10 to-transparent" />

                {/* Shimmer effect */}
                <div
                    className="absolute inset-0 rounded-2xl overflow-hidden"
                    style={{
                        background:
                            'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.3) 50%, transparent 60%)',
                        animation: 'shimmerMove 2s ease-in-out infinite',
                        animationDelay: '0.5s',
                    }}
                />

                {/* Icon with entrance animation */}
                <div className="relative animate-icon-pop">{children}</div>
            </div>
        </div>
    )
}

/**
 * ModalContent - Shared content wrapper with staggered entrance animations
 */
interface ModalContentProps {
    variant: FeedbackVariant
    icon: React.ReactNode
    title: string
    message?: string
    details?: string[]
    showPing?: boolean
    showParticles?: boolean
    children?: React.ReactNode
    footer: React.ReactNode
}

const ModalContent: React.FC<ModalContentProps> = ({
    variant,
    icon,
    title,
    message,
    details,
    showPing = true,
    showParticles = true,
    children,
    footer,
}) => {
    const config = variantConfig[variant]

    return (
        <div className="pt-8 pb-2 relative">
            {/* Background gradient orb - centered behind icon area */}
            <div
                className={clsx(
                    'absolute top-4 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full blur-3xl opacity-25 pointer-events-none',
                    `bg-linear-to-br ${config.iconGradient}`
                )}
            />

            {/* Centered Header Section */}
            <div className="flex flex-col items-center text-center px-2 relative">
                <IconContainer
                    variant={variant}
                    showPing={showPing}
                    showParticles={showParticles}
                    isError={variant === 'error'}
                >
                    {icon}
                </IconContainer>

                {/* Title with display font - staggered entrance */}
                <h3
                    className="text-xl font-semibold text-slate-900 dark:text-slate-50 mb-2 tracking-tight font-display animate-stagger-in"
                    style={{ animationDelay: '0.15s' }}
                >
                    {title}
                </h3>

                {/* Message - staggered entrance */}
                {message && (
                    <p
                        className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-sm font-body animate-stagger-in"
                        style={{ animationDelay: '0.25s' }}
                    >
                        {message}
                    </p>
                )}
            </div>

            {/* Details List */}
            {details && details.length > 0 && (
                <div
                    className="animate-stagger-in"
                    style={{ animationDelay: '0.35s' }}
                >
                    <DetailsList details={details} variant={variant} />
                </div>
            )}

            {/* Custom Content */}
            {children && (
                <div
                    className="mt-5 animate-stagger-in"
                    style={{ animationDelay: '0.4s' }}
                >
                    {children}
                </div>
            )}

            {/* Footer Actions - staggered entrance */}
            <div
                className="mt-6 animate-stagger-in"
                style={{ animationDelay: '0.45s' }}
            >
                {footer}
            </div>
        </div>
    )
}

// ===== Modal Exports =====

/**
 * SuccessModal - Celebrates successful actions with emerald/teal aesthetics
 */
export interface SuccessModalProps {
    isOpen: boolean
    onClose: () => void
    title?: string
    message?: string
    details?: string[]
    primaryAction?: { label: string; onClick: () => void }
    secondaryAction?: { label: string; onClick: () => void }
    children?: React.ReactNode
    size?: 'sm' | 'md'
}

export const SuccessModal: React.FC<SuccessModalProps> = ({
    isOpen,
    onClose,
    title,
    message,
    details,
    primaryAction,
    secondaryAction,
    children,
    size,
}) => {
    const { t } = useTranslation()
    const modalSize = getModalSize(size, details)
    const config = variantConfig.success

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title=""
            size={modalSize}
            variant="elevated"
            showCloseButton={false}
        >
            <ModalContent
                variant="success"
                icon={
                    <CheckCircle
                        className="h-8 w-8 text-white drop-shadow-xs"
                        strokeWidth={2.5}
                    />
                }
                title={title || t('common.success', 'Success')}
                message={message}
                details={details}
                showParticles={true}
                footer={
                    primaryAction || secondaryAction ? (
                        <div
                            className={clsx(
                                'flex gap-3',
                                secondaryAction ? 'flex-row' : 'flex-col'
                            )}
                        >
                            {secondaryAction && (
                                <Button
                                    onClick={secondaryAction.onClick}
                                    variant="outline"
                                    className="flex-1 transition-all duration-300 hover:-translate-y-0.5"
                                >
                                    {secondaryAction.label}
                                </Button>
                            )}
                            {primaryAction && (
                                <Button
                                    onClick={primaryAction.onClick}
                                    variant="success"
                                    className={clsx(
                                        'flex-1 transition-all duration-300 hover:-translate-y-0.5',
                                        config.buttonGlow
                                    )}
                                    icon={<Sparkles className="w-4 h-4" />}
                                >
                                    {primaryAction.label}
                                </Button>
                            )}
                        </div>
                    ) : (
                        <Button
                            onClick={onClose}
                            variant="success"
                            fullWidth
                            icon={<CheckCircle className="w-4 h-4" />}
                            className={clsx(
                                'transition-all duration-300 hover:-translate-y-0.5',
                                config.buttonGlow
                            )}
                        >
                            {t('common.ok', 'OK')}
                        </Button>
                    )
                }
            >
                {children}
            </ModalContent>
        </Modal>
    )
}

/**
 * ErrorModal - Displays errors with rose/red aesthetics and retry option
 */
export interface ErrorModalProps {
    isOpen: boolean
    onClose: () => void
    title?: string
    message?: string
    /** Error details — shown in red/rose style */
    details?: string[]
    /** Warning messages — shown in amber style above errors */
    warnings?: string[]
    onRetry?: () => void
    retryLabel?: string
    children?: React.ReactNode
    size?: 'sm' | 'md'
}

export const ErrorModal: React.FC<ErrorModalProps> = ({
    isOpen,
    onClose,
    title,
    message,
    details,
    warnings,
    onRetry,
    retryLabel,
    children,
    size,
}) => {
    const { t } = useTranslation()
    const hasDetails =
        (details && details.length > 0) || (warnings && warnings.length > 0)
    const modalSize = getModalSize(
        size,
        hasDetails ? details || warnings : undefined
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title=""
            size={modalSize}
            variant="elevated"
            showCloseButton={false}
        >
            <ModalContent
                variant="error"
                icon={
                    <XCircle
                        className="h-8 w-8 text-white drop-shadow-xs"
                        strokeWidth={2.5}
                    />
                }
                title={title || t('common.error', 'Error')}
                message={message}
                details={!warnings?.length ? details : undefined}
                showParticles={false}
                footer={
                    <div className="flex gap-3">
                        <Button
                            onClick={onClose}
                            variant="outline"
                            className="flex-1 transition-all duration-300 hover:-translate-y-0.5"
                        >
                            {t('common.close', 'Close')}
                        </Button>
                        {onRetry && (
                            <Button
                                onClick={onRetry}
                                variant="success"
                                className={clsx(
                                    'flex-1 transition-all duration-300 hover:-translate-y-0.5',
                                    variantConfig.success.buttonGlow
                                )}
                            >
                                <span className="inline-flex items-center gap-2">
                                    {retryLabel ||
                                        t('common.tryAgain', 'Try Again')}
                                    <RefreshCw className="w-4 h-4" />
                                </span>
                            </Button>
                        )}
                    </div>
                }
            >
                {/* Warnings section — amber styling */}
                {warnings && warnings.length > 0 && (
                    <div className="mt-4">
                        <DetailsList details={warnings} variant="warning" />
                    </div>
                )}
                {/* Error details — red styling (only when warnings also present) */}
                {warnings &&
                    warnings.length > 0 &&
                    details &&
                    details.length > 0 && (
                        <div className="mt-3">
                            <DetailsList details={details} variant="error" />
                        </div>
                    )}
                {children && (
                    <div className="bg-linear-to-br from-rose-50/80 to-red-50/50 dark:from-rose-950/40 dark:to-slate-800/60 rounded-xl p-4 border border-rose-200/60 dark:border-rose-700/40 backdrop-blur-xs">
                        {children}
                    </div>
                )}
            </ModalContent>
        </Modal>
    )
}

/**
 * WarningModal - Cautions users with amber/orange aesthetics and confirm action
 */
export interface WarningModalProps {
    isOpen: boolean
    onClose: () => void
    title?: string
    message?: string
    details?: string[]
    onConfirm?: () => void
    confirmLabel?: string
    cancelLabel?: string
    children?: React.ReactNode
    size?: 'sm' | 'md'
}

export const WarningModal: React.FC<WarningModalProps> = ({
    isOpen,
    onClose,
    title,
    message,
    details,
    onConfirm,
    confirmLabel,
    cancelLabel,
    children,
    size,
}) => {
    const { t } = useTranslation()
    const modalSize = getModalSize(size, details)
    const config = variantConfig.warning

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title=""
            size={modalSize}
            variant="elevated"
            showCloseButton={false}
        >
            <ModalContent
                variant="warning"
                icon={
                    <AlertTriangle
                        className="h-8 w-8 text-white drop-shadow-xs"
                        strokeWidth={2.5}
                    />
                }
                title={title || t('common.warning', 'Warning')}
                message={message}
                details={details}
                showParticles={false}
                footer={
                    <div className="flex gap-3">
                        <Button
                            onClick={onClose}
                            variant="outline"
                            className="flex-1 transition-all duration-300 hover:-translate-y-0.5"
                        >
                            {cancelLabel || t('common.cancel', 'Cancel')}
                        </Button>
                        {onConfirm && (
                            <Button
                                onClick={onConfirm}
                                variant="warning"
                                className={clsx(
                                    'flex-1 transition-all duration-300 hover:-translate-y-0.5',
                                    config.buttonGlow
                                )}
                            >
                                {confirmLabel || t('common.confirm', 'Confirm')}
                            </Button>
                        )}
                    </div>
                }
            >
                {children && (
                    <div className="bg-linear-to-br from-amber-50/80 to-orange-50/50 dark:from-amber-950/40 dark:to-slate-800/60 rounded-xl p-4 border border-amber-200/60 dark:border-amber-700/40 backdrop-blur-xs">
                        {children}
                    </div>
                )}
            </ModalContent>
        </Modal>
    )
}

/**
 * InfoModal - Displays informational content with blue/indigo aesthetics
 */
export interface InfoModalProps {
    isOpen: boolean
    onClose: () => void
    title?: string
    message?: string
    details?: string[]
    primaryAction?: { label: string; onClick: () => void }
    children?: React.ReactNode
    size?: 'sm' | 'md'
}

export const InfoModal: React.FC<InfoModalProps> = ({
    isOpen,
    onClose,
    title,
    message,
    details,
    primaryAction,
    children,
    size,
}) => {
    const { t } = useTranslation()
    const modalSize = getModalSize(size, details)
    const config = variantConfig.info

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title=""
            size={modalSize}
            variant="elevated"
            showCloseButton={false}
        >
            <ModalContent
                variant="info"
                icon={
                    <Info
                        className="h-8 w-8 text-white drop-shadow-xs"
                        strokeWidth={2.5}
                    />
                }
                title={title || t('common.information', 'Information')}
                message={message}
                details={details}
                showPing={false}
                showParticles={false}
                footer={
                    <Button
                        onClick={primaryAction?.onClick || onClose}
                        variant="primary"
                        fullWidth
                        className={clsx(
                            'transition-all duration-300 hover:-translate-y-0.5',
                            config.buttonGlow
                        )}
                    >
                        {primaryAction?.label || t('common.gotIt', 'Got It')}
                    </Button>
                }
            >
                {children}
            </ModalContent>
        </Modal>
    )
}

// ===== Default Export =====

export default {
    SuccessModal,
    ErrorModal,
    WarningModal,
    InfoModal,
}
