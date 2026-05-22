/**
 * Motor Proposal Data Step
 * Renders all proposal sections dynamically via DynamicSectionRenderer.
 * Sections come from GetProductInitialData (calcstep='PROP') — no hardcoding.
 */
import React, { useCallback, useMemo } from 'react'
import {
    User,
    ClipboardList,
    CreditCard,
    Building2,
    Car,
    FileText,
    ShieldCheck,
    MapPin,
} from 'lucide-react'

import { useProductConfig } from '@/context/ProductConfigContext'
import { useTranslation } from '@/context/LanguageContext'
import {
    Section,
    StepHeader,
    ConfigLoadingSpinner,
} from '../../../NewBusiness/Shared/components'
import { DynamicSectionRenderer } from '../../../NewBusiness/Shared/components/DynamicSectionRenderer'

// ─── Section metadata ─────────────────────────────────────────────────────────

const MOTOR_PROPOSAL_SECTIONS = [
    'CKYCSECTION',
    'PROPOSERDETAILSSECTION',
    'PROPOSERADDRESSSECTION',
    'NOMINEEDETAILSSECTION',
    'EIADETAILSSECTION',
    'HYPOTHECATIONSECTION',
    'VEHICLEDETAILSSECTION',
] as const

export type MotorProposalSectionName = (typeof MOTOR_PROPOSAL_SECTIONS)[number]

const SECTION_METADATA: Record<
    MotorProposalSectionName,
    { icon: React.ReactNode; iconColor: string; label: string }
> = {
    CKYCSECTION: {
        icon: <ShieldCheck className="w-5 h-5" />,
        iconColor: 'text-violet-600 dark:text-violet-400',
        label: 'KYC Verification',
    },
    PROPOSERDETAILSSECTION: {
        icon: <User className="w-5 h-5" />,
        iconColor: 'text-primary-600 dark:text-primary-400',
        label: 'Proposer Details',
    },
    PROPOSERADDRESSSECTION: {
        icon: <MapPin className="w-5 h-5" />,
        iconColor: 'text-green-600 dark:text-green-400',
        label: 'Proposer Address',
    },
    NOMINEEDETAILSSECTION: {
        icon: <ClipboardList className="w-5 h-5" />,
        iconColor: 'text-cyan-600 dark:text-cyan-400',
        label: 'Nominee Details',
    },
    EIADETAILSSECTION: {
        icon: <CreditCard className="w-5 h-5" />,
        iconColor: 'text-violet-600 dark:text-violet-400',
        label: 'EIA Account Details',
    },
    HYPOTHECATIONSECTION: {
        icon: <Building2 className="w-5 h-5" />,
        iconColor: 'text-amber-600 dark:text-amber-400',
        label: 'Hypothecation Details',
    },
    VEHICLEDETAILSSECTION: {
        icon: <Car className="w-5 h-5" />,
        iconColor: 'text-blue-600 dark:text-blue-400',
        label: 'Vehicle Details',
    },
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface IMotorProposalDataStepProps {
    values: Record<string, unknown>
    onChange: (updates: Record<string, unknown>) => void
    onNext: () => void
    onPrev: () => void
    sectionFilter?: MotorProposalSectionName[]
    stepTitle?: string
    stepSubtitle?: string
}

// ─── Component ────────────────────────────────────────────────────────────────

export const MotorProposalDataStep: React.FC<IMotorProposalDataStepProps> = ({
    values,
    onChange,
    onNext,
    onPrev,
    sectionFilter,
    stepTitle,
    stepSubtitle,
}) => {
    const { t } = useTranslation()
    const { config, loading, error, getAllSections, getSectionFields } =
        useProductConfig()

    const visibleSections = useMemo(() => {
        if (!config) return []
        const all = getAllSections().filter(
            (s) => getSectionFields(s).length > 0
        )
        if (sectionFilter && sectionFilter.length > 0) {
            return all.filter((s) => sectionFilter.includes(s))
        }
        return all
    }, [config, getAllSections, getSectionFields, sectionFilter])

    const handleFieldChange = useCallback(
        (keyword: string, value: string) => {
            onChange({ [keyword]: value })
        },
        [onChange]
    )

    if (loading) return <ConfigLoadingSpinner />

    if (error) {
        return (
            <div className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-5 py-4">
                <p className="text-sm text-red-600 dark:text-red-400">
                    {error}
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-6 pb-4">
            <StepHeader
                title={
                    stepTitle ??
                    t('motor.proposal.data.title', 'Proposal Details')
                }
                subtitle={
                    stepSubtitle ??
                    t(
                        'motor.proposal.data.subtitle',
                        'Fill in the required details to complete your proposal'
                    )
                }
            />

            {/* Dynamic sections */}
            {visibleSections.map((sectionName) => {
                const meta =
                    SECTION_METADATA[sectionName as MotorProposalSectionName]
                return (
                    <Section
                        key={sectionName}
                        title={t(
                            `motor.proposal.sections.${sectionName.toLowerCase()}`,
                            meta?.label ?? sectionName
                        )}
                        icon={meta?.icon ?? <FileText className="w-5 h-5" />}
                        iconColor={
                            meta?.iconColor ??
                            'text-slate-600 dark:text-slate-400'
                        }
                        collapsible
                    >
                        <DynamicSectionRenderer
                            sections={sectionName}
                            values={values as Record<string, string>}
                            onChange={handleFieldChange}
                            columns={3}
                        />
                    </Section>
                )
            })}

            {/* No sections message */}
            {!loading && visibleSections.length === 0 && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 px-5 py-4">
                    <p className="text-sm text-amber-700 dark:text-amber-400">
                        {t(
                            'motor.proposal.data.noSections',
                            'No proposal fields configured for this product.'
                        )}
                    </p>
                </div>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between pt-2">
                <button
                    type="button"
                    onClick={onPrev}
                    className="px-6 py-2.5 rounded-xl
                               border border-gray-300 dark:border-slate-600
                               text-gray-700 dark:text-gray-300
                               hover:bg-gray-50 dark:hover:bg-slate-700
                               font-medium text-sm transition-colors"
                >
                    {t('common.back', 'Back')}
                </button>
                <button
                    type="button"
                    onClick={onNext}
                    className="px-8 py-2.5 rounded-xl
                               bg-primary-600 hover:bg-primary-700
                               dark:bg-primary-500 dark:hover:bg-primary-600
                               text-white font-semibold text-sm transition-colors"
                >
                    {t('common.next', 'Next')}
                </button>
            </div>
        </div>
    )
}
