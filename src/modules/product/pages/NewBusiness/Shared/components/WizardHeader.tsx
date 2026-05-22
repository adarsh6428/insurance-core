/**
 * Premium Wizard Header Component
 * Sophisticated gradient header with refined typography and actions
 * Optimized with React.memo to prevent unnecessary re-renders
 */
import React from 'react'
import { Eye, LayoutGrid, Save, Sparkles } from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'

interface WizardHeaderProps {
    title: string
    subtitle: string
    icon: React.ReactNode
    viewAllMode?: boolean
    onToggleViewMode?: () => void
    onSaveDraft?: () => void
    badge?: string
    /** Hide the Save Draft button (e.g., on Review/Payment/Documents steps) */
    hideDraftButton?: boolean
}

const WizardHeaderComponent: React.FC<WizardHeaderProps> = ({
    title,
    subtitle,
    icon,
    viewAllMode,
    onToggleViewMode,
    onSaveDraft,
    badge,
    hideDraftButton = false,
}) => {
    const { t } = useTranslation()

    return (
        <div className="relative overflow-hidden rounded-t-2xl">
            {/* Sophisticated gradient background */}
            <div
                className={clsx(
                    'absolute inset-0',
                    'bg-linear-to-br from-primary-800 via-primary-700 to-primary-900 dark:from-primary-900 dark:via-primary-800 dark:to-primary-950'
                )}
            />

            {/* Decorative elements */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                {/* Ambient glow */}
                <div className="absolute -top-24 -right-24 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
                <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-primary-300-20 rounded-full blur-3xl" />

                {/* Subtle grid pattern */}
                <div
                    className="absolute inset-0 opacity-[0.03]"
                    style={{
                        backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
                             linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
                        backgroundSize: '32px 32px',
                    }}
                />

                {/* Accent line */}
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-linear-to-r from-transparent via-white/50 to-transparent" />
            </div>

            {/* Content */}
            <div className="relative px-5 py-5 md:px-8 md:py-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    {/* Title section */}
                    <div className="flex items-start gap-4">
                        {/* Icon container */}
                        <div
                            className={clsx(
                                'shrink-0 w-12 h-12 md:w-14 md:h-14 rounded-xl',
                                'bg-linear-to-br from-white/90 to-white/80',
                                'flex items-center justify-center',
                                'shadow-lg shadow-white/25',
                                'text-primary-900',
                                'transform transition-transform duration-300 hover:scale-105 hover:rotate-3'
                            )}
                        >
                            <div className="w-6 h-6 md:w-7 md:h-7">{icon}</div>
                        </div>

                        {/* Text */}
                        <div>
                            <div className="flex items-center gap-3">
                                <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight font-display">
                                    {title}
                                </h1>
                                {badge && (
                                    <span
                                        className={clsx(
                                            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full',
                                            'bg-white/20 text-white text-xs font-semibold',
                                            'border border-white/30'
                                        )}
                                    >
                                        <Sparkles className="w-3 h-3" />
                                        {badge}
                                    </span>
                                )}
                            </div>
                            <p className="text-primary-200 mt-1 text-sm md:text-base font-medium">
                                {subtitle}
                            </p>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 sm:gap-3">
                        {onToggleViewMode && (
                            <button
                                onClick={onToggleViewMode}
                                aria-pressed={viewAllMode}
                                aria-label={
                                    viewAllMode
                                        ? t('wizard.wizardView')
                                        : t('wizard.viewAll')
                                }
                                className={clsx(
                                    'flex items-center gap-2 px-3 py-2 sm:px-4 sm:py-2.5',
                                    'rounded-xl text-sm font-medium',
                                    'bg-white/5 backdrop-blur-xs border border-white/10',
                                    'text-primary-200 hover:text-white',
                                    'hover:bg-white/10 hover:border-white/20',
                                    'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-2 focus-visible:ring-offset-primary-700',
                                    'transition-all duration-200',
                                    'group'
                                )}
                            >
                                {viewAllMode ? (
                                    <LayoutGrid
                                        className="w-4 h-4 transition-transform group-hover:scale-110"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Eye
                                        className="w-4 h-4 transition-transform group-hover:scale-110"
                                        aria-hidden="true"
                                    />
                                )}
                                <span className="hidden sm:inline">
                                    {viewAllMode
                                        ? t('wizard.wizardView')
                                        : t('wizard.viewAll')}
                                </span>
                            </button>
                        )}

                        {!hideDraftButton && (
                            <button
                                onClick={onSaveDraft}
                                aria-label={t('wizard.saveDraft')}
                                className={clsx(
                                    'flex items-center gap-2 px-3 py-2 sm:px-4 sm:py-2.5',
                                    'rounded-xl text-sm font-semibold',
                                    'bg-linear-to-br from-primary-300 via-primary-200 to-primary-300',
                                    'text-primary-950',
                                    'shadow-md shadow-primary-300-30',
                                    'hover:from-primary-200 hover:via-primary-100 hover:to-primary-200',
                                    'hover:shadow-lg hover:shadow-primary-200-40',
                                    'hover:-translate-y-0.5',
                                    'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-2 focus-visible:ring-offset-primary-700',
                                    'transition-all duration-200',
                                    'group'
                                )}
                            >
                                <Save
                                    className="w-4 h-4 transition-transform group-hover:scale-110"
                                    aria-hidden="true"
                                />
                                <span className="hidden sm:inline">
                                    {t('wizard.saveDraft')}
                                </span>
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

// Memoize to prevent re-renders when props haven't changed
export const WizardHeader = React.memo(
    WizardHeaderComponent,
    (prevProps, nextProps) => {
        return (
            prevProps.title === nextProps.title &&
            prevProps.subtitle === nextProps.subtitle &&
            prevProps.viewAllMode === nextProps.viewAllMode &&
            prevProps.badge === nextProps.badge &&
            prevProps.hideDraftButton === nextProps.hideDraftButton
        )
    }
)

WizardHeader.displayName = 'WizardHeader'

export default WizardHeader
