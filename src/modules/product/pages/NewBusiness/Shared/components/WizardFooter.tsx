/**
 * Shared Wizard Footer Component
 * Navigation buttons for quote wizards with auto-save indicator
 * Optimized with React.memo to prevent unnecessary re-renders
 */
import React, { useMemo } from 'react'
import { ChevronLeft, ChevronRight, Send, Cloud } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

interface WizardFooterProps {
    currentStep: number
    totalSteps: number
    onPrevious: () => void
    onNext: () => void
    onSubmit?: () => void
    isLastStep?: boolean
    loading?: boolean
    submitLabel?: string
    /** Custom label for Next button (default: "Next") */
    nextLabel?: string
    /** Hide the Next button (e.g., on Review step until proposal submitted) */
    hideNextButton?: boolean
    /** Hide the Previous button (e.g., after proposal submission) */
    hidePrevButton?: boolean
    /** Hide step indicator (e.g., in View All mode or process steps) */
    hideStepIndicator?: boolean
    /** Timestamp of last auto-save (shows "Last saved X ago") */
    lastSaved?: number
    /** Whether saving is in progress */
    isSaving?: boolean
    /** Active sub-step index (for steps with tabs). Used to disable Previous on first sub-step of first step. */
    activeSubStep?: number
}

/** Format relative time (e.g., "Just now", "2 min ago") */
const formatRelativeTime = (timestamp: number): string => {
    const now = Date.now()
    const diff = Math.floor((now - timestamp) / 1000) // seconds

    if (diff < 10) return 'just now'
    if (diff < 60) return `${diff}s ago`
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
    return `${Math.floor(diff / 3600)}h ago`
}

const WizardFooterComponent: React.FC<WizardFooterProps> = ({
    currentStep,
    totalSteps,
    onPrevious,
    onNext,
    onSubmit,
    isLastStep = false,
    loading = false,
    submitLabel,
    nextLabel,
    hideNextButton = false,
    hidePrevButton = false,
    hideStepIndicator = false,
    lastSaved,
    isSaving = false,
    activeSubStep,
}) => {
    const { t } = useTranslation()

    // Use translated defaults if no custom label provided
    const displayNextLabel = nextLabel ?? t('common.next')
    const displaySubmitLabel = submitLabel ?? t('common.submit')

    // Format last saved time
    const lastSavedText = useMemo(() => {
        if (!lastSaved) return null
        return formatRelativeTime(lastSaved)
    }, [lastSaved])

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-gray-200 dark:border-slate-700 px-6 pb-6">
            {hidePrevButton ? (
                <div className="w-full sm:w-auto order-2 sm:order-1" />
            ) : (
                <Button
                    variant="outline"
                    onClick={onPrevious}
                    disabled={
                        currentStep === 1 &&
                        (!activeSubStep || activeSubStep === 0)
                    }
                    icon={<ChevronLeft className="w-4 h-4" />}
                    className="w-full sm:w-auto order-2 sm:order-1"
                >
                    {t('common.previous')}
                </Button>
            )}

            {/* Center section: Step indicator + Auto-save status */}
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 order-1 sm:order-2">
                {!hideStepIndicator && currentStep <= totalSteps && (
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                        {t('wizard.stepIndicator', {
                            current: currentStep,
                            total: totalSteps,
                        })}
                    </div>
                )}

                {/* Auto-save indicator */}
                {(lastSaved || isSaving) && (
                    <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                        {isSaving ? (
                            <>
                                <Cloud className="w-3.5 h-3.5 animate-pulse text-primary-500" />
                                <span>{t('common.saving', 'Saving...')}</span>
                            </>
                        ) : lastSavedText ? (
                            <>
                                <Cloud className="w-3.5 h-3.5 text-emerald-500" />
                                <span>{lastSavedText}</span>
                            </>
                        ) : null}
                    </div>
                )}
            </div>

            {isLastStep && !hideNextButton ? (
                <Button
                    variant="success"
                    onClick={onSubmit}
                    loading={loading}
                    icon={<Send className="w-4 h-4" />}
                    className="w-full sm:w-auto order-3"
                >
                    {displaySubmitLabel}
                </Button>
            ) : hideNextButton ? (
                <div className="w-full sm:w-auto order-3" />
            ) : (
                <Button
                    onClick={onNext}
                    icon={<ChevronRight className="w-4 h-4" />}
                    iconPosition="right"
                    className="w-full sm:w-auto order-3"
                >
                    {displayNextLabel}
                </Button>
            )}
        </div>
    )
}

// Memoize to prevent re-renders when props haven't changed
// Note: Include callback refs to prevent stale closures
export const WizardFooter = React.memo(
    WizardFooterComponent,
    (prevProps, nextProps) => {
        return (
            prevProps.currentStep === nextProps.currentStep &&
            prevProps.totalSteps === nextProps.totalSteps &&
            prevProps.isLastStep === nextProps.isLastStep &&
            prevProps.loading === nextProps.loading &&
            prevProps.submitLabel === nextProps.submitLabel &&
            prevProps.nextLabel === nextProps.nextLabel &&
            prevProps.hideNextButton === nextProps.hideNextButton &&
            prevProps.hidePrevButton === nextProps.hidePrevButton &&
            prevProps.hideStepIndicator === nextProps.hideStepIndicator &&
            prevProps.lastSaved === nextProps.lastSaved &&
            prevProps.isSaving === nextProps.isSaving &&
            prevProps.activeSubStep === nextProps.activeSubStep &&
            prevProps.onNext === nextProps.onNext &&
            prevProps.onPrevious === nextProps.onPrevious &&
            prevProps.onSubmit === nextProps.onSubmit
        )
    }
)

WizardFooter.displayName = 'WizardFooter'

export default WizardFooter
