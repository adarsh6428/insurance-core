/**
 * ProposalPdfSectionSelector Component
 *
 * A checkbox list for toggling which sections to include in the GHI Proposal PDF.
 * Includes "Select All" toggle and a "Generate PDF" action button.
 */
import React, { useCallback, useMemo } from 'react'
import { FileDown, FileText, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import type { IProposalPdfSections } from '../services/ghiProposalPdfService'

// =============================================================================
// Types
// =============================================================================

interface IProposalPdfSectionSelectorProps {
    sections: IProposalPdfSections
    onSectionsChange: (sections: IProposalPdfSections) => void
    onGenerate: () => void
    isGenerating: boolean
    planCount: number
}

interface ISectionItem {
    key: keyof IProposalPdfSections
    label: string
    description: string
    isDisabled: boolean
    disabledReason?: string
}

// =============================================================================
// Component
// =============================================================================

export const ProposalPdfSectionSelector: React.FC<
    IProposalPdfSectionSelectorProps
> = ({ sections, onSectionsChange, onGenerate, isGenerating, planCount }) => {
    const { t } = useTranslation()

    const sectionItems = useMemo<ISectionItem[]>(
        () => [
            {
                key: 'coverPage',
                label: t('ghi.proposal.sections.coverPage', 'Cover Page'),
                description: t(
                    'ghi.proposal.sections.coverPageDesc',
                    'Title page with client and company details'
                ),
                isDisabled: false,
            },
            {
                key: 'executiveSummary',
                label: t(
                    'ghi.proposal.sections.executiveSummary',
                    'Executive Summary'
                ),
                description: t(
                    'ghi.proposal.sections.executiveSummaryDesc',
                    'Group overview and plans summary'
                ),
                isDisabled: false,
            },
            {
                key: 'planDetails',
                label: t('ghi.proposal.sections.planDetails', 'Plan Details'),
                description: t(
                    'ghi.proposal.sections.planDetailsDesc',
                    'Demography and premium breakdown per plan'
                ),
                isDisabled: false,
            },
            {
                key: 'planComparison',
                label: t(
                    'ghi.proposal.sections.planComparison',
                    'Plan Comparison'
                ),
                description:
                    planCount < 2
                        ? t(
                              'ghi.proposal.sections.planComparisonDisabled',
                              'Requires 2 or more plans'
                          )
                        : t(
                              'ghi.proposal.sections.planComparisonDesc',
                              'Side-by-side comparison of all plans'
                          ),
                isDisabled: planCount < 2,
                disabledReason:
                    planCount < 2
                        ? t(
                              'ghi.proposal.sections.needTwoPlans',
                              'Need at least 2 plans'
                          )
                        : undefined,
            },
            {
                key: 'networkServices',
                label: t(
                    'ghi.proposal.sections.networkServices',
                    'Network & Services'
                ),
                description: t(
                    'ghi.proposal.sections.networkServicesDesc',
                    'TPA, cashless process, and hospital network'
                ),
                isDisabled: false,
            },
            {
                key: 'termsConditions',
                label: t(
                    'ghi.proposal.sections.termsConditions',
                    'Terms & Conditions'
                ),
                description: t(
                    'ghi.proposal.sections.termsConditionsDesc',
                    'General terms, conditions, and exclusions'
                ),
                isDisabled: false,
            },
            {
                key: 'acceptancePage',
                label: t('ghi.proposal.sections.acceptancePage', 'Acceptance'),
                description: t(
                    'ghi.proposal.sections.acceptancePageDesc',
                    'Signature and acceptance page'
                ),
                isDisabled: false,
            },
        ],
        [t, planCount]
    )

    const enabledItems = useMemo(
        () => sectionItems.filter((item) => !item.isDisabled),
        [sectionItems]
    )

    const allSelected = useMemo(
        () => enabledItems.every((item) => sections[item.key]),
        [enabledItems, sections]
    )

    const someSelected = useMemo(
        () => enabledItems.some((item) => sections[item.key]),
        [enabledItems, sections]
    )

    const handleToggle = useCallback(
        (key: keyof IProposalPdfSections) => {
            onSectionsChange({
                ...sections,
                [key]: !sections[key],
            })
        },
        [sections, onSectionsChange]
    )

    const handleSelectAll = useCallback(() => {
        const newValue = !allSelected
        const updated = { ...sections }
        for (const item of enabledItems) {
            updated[item.key] = newValue
        }
        onSectionsChange(updated)
    }, [allSelected, enabledItems, sections, onSectionsChange])

    return (
        <div className="p-4 space-y-3">
            {/* Header */}
            <div className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
                <FileText className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t('ghi.proposal.selectSections', 'Select Sections')}
                </h4>
            </div>

            {/* Select All */}
            <label className="flex items-center gap-3 py-1.5 cursor-pointer group">
                <input
                    type="checkbox"
                    checked={allSelected}
                    ref={(el) => {
                        if (el) {
                            el.indeterminate = someSelected && !allSelected
                        }
                    }}
                    onChange={handleSelectAll}
                    className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 dark:border-slate-600 dark:bg-slate-700"
                />
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                    {t('ghi.proposal.selectAll', 'Select All')}
                </span>
            </label>

            {/* Divider */}
            <div className="border-t border-slate-100 dark:border-slate-700/50" />

            {/* Section list */}
            <div className="space-y-1 max-h-64 overflow-y-auto">
                {sectionItems.map((item) => (
                    <label
                        key={item.key}
                        className={
                            'flex items-start gap-3 py-2 px-2 rounded-lg cursor-pointer transition-colors ' +
                            (item.isDisabled
                                ? 'opacity-50 cursor-not-allowed'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-700/50')
                        }
                    >
                        <input
                            type="checkbox"
                            checked={sections[item.key]}
                            disabled={item.isDisabled}
                            onChange={() => handleToggle(item.key)}
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 dark:border-slate-600 dark:bg-slate-700 disabled:opacity-40"
                        />
                        <div className="flex-1 min-w-0">
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                                {item.label}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                                {item.description}
                            </span>
                        </div>
                    </label>
                ))}
            </div>

            {/* Generate button */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                <Button
                    variant="primary"
                    size="sm"
                    fullWidth
                    icon={
                        isGenerating ? (
                            <Loader2 className="animate-spin" />
                        ) : (
                            <FileDown />
                        )
                    }
                    onClick={onGenerate}
                    disabled={isGenerating || !someSelected}
                    loading={isGenerating}
                >
                    {isGenerating
                        ? t('ghi.proposal.generating', 'Generating...')
                        : t('ghi.proposal.generatePdf', 'Generate PDF')}
                </Button>
            </div>
        </div>
    )
}
