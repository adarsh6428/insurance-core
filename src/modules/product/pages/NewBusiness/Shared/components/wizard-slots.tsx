/**
 * CRC Wizard Slot Adapters
 *
 * Bridges CRC's slot props to InsuranceCore's existing WizardHeader,
 * StepProgressBar, and WizardFooter components. Preserves IC's original
 * visual design while using CRC's QuotationWizard as the engine.
 *
 * Usage:
 *   import { IC_WIZARD_SLOTS } from '../../Shared/components/wizard-slots'
 *   <QuotationWizard slots={IC_WIZARD_SLOTS} ... />
 */
import React from 'react'

import * as LucideIcons from 'lucide-react'
import type {
    WizardHeaderSlotProps,
    WizardFooterSlotProps,
    WizardStepperSlotProps,
    WizardSlots,
    StepDefinition,
} from '@nvest-solutions/common-react-components'

import { toast } from '@/utils/toast'
import { useLobSubLobMaster } from '@/hooks'
import { getLobDisplay, getSubLobDisplay } from '@/services/lobService'

import { WizardHeader } from './WizardHeader'
import { StepProgressBar } from './StepProgressBar'
import { WizardFooter } from './WizardFooter'

// ============================================
// ICON RESOLVER
// ============================================

/**
 * Resolve a step icon from string name to Lucide component.
 * CRC steps use string icon names ('FileText', 'MapPin', etc.)
 * but IC's StepProgressBar expects React components.
 */
function resolveStepIcons(
    steps: StepDefinition[]
): Array<
    StepDefinition & { icon?: React.ComponentType<{ className?: string }> }
> {
    return steps.map((step) => {
        if (!step.icon || typeof step.icon !== 'string') return step
        const IconComponent = (LucideIcons as Record<string, unknown>)[
            step.icon
        ] as React.ComponentType<{ className?: string }> | undefined
        return { ...step, icon: IconComponent }
    })
}

// ============================================
// HEADER SLOT
// ============================================

const ICWizardHeaderSlot: React.FC<WizardHeaderSlotProps> = ({
    title,
    subtitle,
    icon,
    viewAllMode,
    onToggleViewAll,
    onSave,
    badge,
    hideDraftButton,
}) => {
    const { data: lobSubLobData = [] } = useLobSubLobMaster()

    // Resolve LOB/SubLOB display names from subtitle
    // CRC passes subtitle as "LOB_CODE - SUBLOB_CODE | New Business Quote"
    // We replace codes with display names: "Life - Participating | New Business Quote"
    // Also detect proposal vs quote from the URL to fix the journey label
    const resolvedSubtitle = React.useMemo(() => {
        if (!subtitle) return ''
        const match = subtitle.match(/^(\S+)\s*-\s*(\S+)\s*\|(.+)$/)
        if (!match || lobSubLobData.length === 0) return subtitle
        const [, lobCode, sublobCode, suffix] = match
        const lobName = getLobDisplay(lobSubLobData, lobCode)
        const sublobName = getSubLobDisplay(lobSubLobData, sublobCode)
        // CRC always says "New Business Quote" — fix for proposal pages
        const isProposal = window.location.pathname.includes('/proposal/')
        const journeyLabel = isProposal
            ? suffix.replace('Quote', 'Proposal')
            : suffix
        return `${lobName} - ${sublobName} |${journeyLabel}`
    }, [subtitle, lobSubLobData])

    return (
        <WizardHeader
            title={title || 'Insurance Quote'}
            subtitle={resolvedSubtitle}
            icon={icon}
            viewAllMode={viewAllMode}
            onToggleViewMode={onToggleViewAll}
            onSaveDraft={onSave}
            badge={badge}
            hideDraftButton={hideDraftButton}
        />
    )
}

// ============================================
// STEPPER SLOT
// ============================================

const ICStepperSlot: React.FC<WizardStepperSlotProps> = ({
    steps,
    currentStep,
    onStepClick,
    variant = 'icons',
    allowForwardNavigation = false,
}) => {
    // Resolve string icon names → Lucide components for StepProgressBar
    const resolvedSteps = resolveStepIcons(
        steps.filter((s) => !s.category || s.category === 'data')
    )

    return (
        <div className="mt-0 mb-2">
            <StepProgressBar
                steps={resolvedSteps}
                currentStep={currentStep}
                onStepClick={onStepClick}
                variant={variant}
                allowForwardNavigation={allowForwardNavigation}
            />
        </div>
    )
}

// ============================================
// FOOTER SLOT
// ============================================

const ICWizardFooterSlot: React.FC<WizardFooterSlotProps> = ({
    onPrev,
    onNext,
    onSubmit,
    currentStep,
    totalSteps,
    nextLabel,
    submitLabel,
    isSubmitting,
    hideNextButton,
    hidePrevButton,
    hideStepIndicator,
    lastSaved,
    isSaving,
}) => {
    // Original BaseQuoteWizard showed "Step X of Y" where Y was lastProgressStep (data steps only).
    // CRC passes total steps including review/process. Subtract non-data steps for parity.
    // A simple heuristic: if hideStepIndicator is not set, show data step count.
    return (
        <div className="bg-gray-50 dark:bg-slate-800 rounded-b-xl">
            <WizardFooter
                currentStep={currentStep}
                totalSteps={totalSteps}
                onPrevious={onPrev || (() => {})}
                onNext={onNext || (() => {})}
                onSubmit={onSubmit}
                isLastStep={!onNext}
                loading={isSubmitting}
                nextLabel={nextLabel}
                submitLabel={submitLabel}
                hideNextButton={hideNextButton}
                hidePrevButton={false}
                hideStepIndicator={hideStepIndicator}
                lastSaved={lastSaved}
                isSaving={isSaving}
            />
        </div>
    )
}

// ============================================
// COMBINED SLOTS EXPORT
// ============================================

/**
 * Pre-built slots matching InsuranceCore's original design.
 *
 *   <QuotationWizard slots={IC_WIZARD_SLOTS} ... />
 */
export const IC_WIZARD_SLOTS: WizardSlots = {
    header: ICWizardHeaderSlot,
    stepper: ICStepperSlot,
    footer: ICWizardFooterSlot,
}

/** Validation error handler using IC's toast system */
export const icValidationError = (message: string) => toast.error(message)

// ============================================
// CONFIG ENRICHMENT
// ============================================

/**
 * Enrich IC's ProductConfig with keywordsBySection/keywordMap Maps.
 * CRC's ProductConfigProvider needs these for getSectionFields,
 * checkFieldVisibility, and mandatory field validation.
 *
 * Without this, CRC's validateCurrentStep() returns empty → validation skipped.
 */
export function enrichConfigForCRC<
    T extends {
        keywords: Array<{
            keyword: string
            keywordsection?: string
            keysequence?: number
        }>
        keywordsBySection?: unknown
    },
>(config: T): T {
    if (
        config.keywordsBySection instanceof Map &&
        config.keywordsBySection.size > 0
    )
        return config // Already enriched

    const keywordsBySection = new Map<string, typeof config.keywords>()
    const keywordMap = new Map<string, (typeof config.keywords)[0]>()

    for (const kw of config.keywords) {
        keywordMap.set(kw.keyword, kw)
        if (kw.keywordsection) {
            let arr = keywordsBySection.get(kw.keywordsection)
            if (!arr) {
                arr = []
                keywordsBySection.set(kw.keywordsection, arr)
            }
            arr.push(kw)
        }
    }

    for (const arr of keywordsBySection.values()) {
        arr.sort((a, b) => (a.keysequence ?? 0) - (b.keysequence ?? 0))
    }

    return { ...config, keywordsBySection, keywordMap } as T
}
