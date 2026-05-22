/**
 * PlansReviewContent - Review-specific renderer for Plans section
 *
 * Renders ALL plan data in 5 tabs:
 *   0: Policy Config (POLICYCONFIG + FAMILYCONFIG + SICONFIG)
 *   1: Demography (read-only table)
 *   2-4: Coverage tabs (delegates to CoverageConfigStep)
 *
 * Manages its own tab state (no subSteps in ghiConfig) to avoid
 * duplicate tab bars with BaseQuoteWizard.
 */
import clsx from 'clsx'
import { Settings, Users, Shield, BarChart3 } from 'lucide-react'
import React, { useState, useMemo, useCallback } from 'react'
import { useFormContext } from 'react-hook-form'

import { GHI_COVERAGE_GROUPS } from '../../constants/ghi'
import { useTranslation } from '@/context/LanguageContext'
import type { IGHIFormData } from '../../types/ghi.types'

import {
    DynamicSectionRenderer,
    Section,
} from '@modules/product/pages/NewBusiness/Shared/components'

import { DemographyTable } from './components/DemographyTable'
import { CoverageConfigStep } from './CoverageConfigStep'

const REVIEW_TAB_LABELS = [
    'Policy Config',
    'Demography',
    ...Object.values(GHI_COVERAGE_GROUPS).map((g) => g.label),
]

const RISK_PAGE_TABS = 2

interface PlansReviewContentProps {
    formData: IGHIFormData
    updateFormData: (updates: Partial<IGHIFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const PlansReviewContent: React.FC<PlansReviewContentProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly = true,
}) => {
    const { t } = useTranslation()
    const formContext = useFormContext()
    const resolvedFormData = formData ??
        (formContext?.getValues() as unknown as IGHIFormData) ?? {
            demography: [],
            coverageSections: {},
            repeaters: {},
        }
    const resolvedUpdateFormData = useCallback(
        (updates: Partial<IGHIFormData>) => {
            if (updateFormData) {
                updateFormData(updates)
            } else if (formContext) {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        },
        [updateFormData, formContext]
    )
    const [activeTab, setActiveTab] = useState(0)

    const siLevels = useMemo(() => {
        const siRaw = (resolvedFormData as Record<string, unknown>).PR_SI
        if (siRaw != null && siRaw !== '') {
            const parsed = String(siRaw)
                .split(',')
                .map((s) => parseFloat(s.trim()))
                .filter((n) => !isNaN(n) && n > 0)
            if (parsed.length > 0) return parsed.sort((a, b) => a - b)
        }
        if (
            resolvedFormData.demography &&
            resolvedFormData.demography.length > 0
        ) {
            const uniqueSI = new Set(
                resolvedFormData.demography.map((r) => r.sumInsured)
            )
            const sorted = Array.from(uniqueSI).sort((a, b) => a - b)
            if (sorted.length > 0) return sorted
        }
        return []
    }, [
        (resolvedFormData as Record<string, unknown>).PR_SI,
        resolvedFormData.demography,
    ])

    const coverageTabIndex = activeTab - RISK_PAGE_TABS
    const formValues = resolvedFormData as unknown as Record<string, string>

    return (
        <div className="space-y-4">
            {/* Tab bar */}
            <div className="flex gap-1 overflow-x-auto border-b border-gray-200 dark:border-slate-700">
                {REVIEW_TAB_LABELS.map((label, index) => (
                    <button
                        key={label}
                        type="button"
                        onClick={() => setActiveTab(index)}
                        className={clsx(
                            'px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors',
                            activeTab === index
                                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                        )}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {/* Tab 0: Policy Config */}
            {activeTab === 0 && (
                <div className="space-y-4">
                    <Section
                        icon={<Settings className="w-5 h-5" />}
                        title={t(
                            'ghi.policySetup.policyConfig',
                            'Policy Configuration'
                        )}
                        subtitle={t(
                            'ghi.policySetup.policyConfigSub',
                            'Core policy settings for this plan'
                        )}
                    >
                        <DynamicSectionRenderer
                            sections={['POLICYCONFIG']}
                            values={formValues}
                            onChange={() => {}}
                            columns={3}
                            errorFields={errorFields}
                            readOnly
                        />
                    </Section>

                    <Section
                        icon={<Users className="w-5 h-5" />}
                        title={t(
                            'ghi.policySetup.familyConfig',
                            'Family Structure'
                        )}
                        subtitle={t(
                            'ghi.policySetup.familyConfigSub',
                            'Family definition and member composition'
                        )}
                    >
                        <DynamicSectionRenderer
                            sections={['FAMILYCONFIG']}
                            values={formValues}
                            onChange={() => {}}
                            columns={3}
                            errorFields={errorFields}
                            readOnly
                        />
                    </Section>

                    <Section
                        icon={<Shield className="w-5 h-5" />}
                        title={t(
                            'ghi.policySetup.siConfig',
                            'Sum Insured Configuration'
                        )}
                    >
                        <DynamicSectionRenderer
                            sections={['SICONFIG']}
                            values={formValues}
                            onChange={() => {}}
                            columns={3}
                            errorFields={errorFields}
                            readOnly
                        />
                    </Section>
                </div>
            )}

            {/* Tab 1: Demography */}
            {activeTab === 1 && (
                <Section
                    icon={<BarChart3 className="w-5 h-5" />}
                    title={t(
                        'ghi.policySetup.demography',
                        'Demography Details'
                    )}
                >
                    {siLevels.length === 0 ? (
                        <div className="text-center py-8 text-sm text-gray-500 dark:text-gray-400">
                            {t(
                                'ghi.policySetup.noSI',
                                'No Sum Insured values configured.'
                            )}
                        </div>
                    ) : (
                        <DemographyTable
                            rows={resolvedFormData.demography || []}
                            siLevels={siLevels}
                            onChange={() => {}}
                            readOnly
                        />
                    )}
                </Section>
            )}

            {/* Tabs 2-4: Coverage tabs — delegate to CoverageConfigStep */}
            {activeTab >= RISK_PAGE_TABS && (
                <CoverageConfigStep
                    formData={formData}
                    updateFormData={updateFormData}
                    errorFields={errorFields}
                    readOnly={readOnly}
                    activeSubStep={coverageTabIndex}
                    onSubStepChange={(subStep) =>
                        setActiveTab(subStep + RISK_PAGE_TABS)
                    }
                />
            )}
        </div>
    )
}
