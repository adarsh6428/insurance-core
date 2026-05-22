/**
 * GTL Proposer Step
 * Company & contact information for group term life quotation
 * Uses DynamicSectionRenderer for DB-driven fields (follows GHI pattern)
 */
import { UserCog, Users, Building2, Receipt, Landmark } from 'lucide-react'
import React, { useState, useCallback } from 'react'

import { useTranslation } from '@/i18n'
import {
    DynamicSectionRenderer,
    Section,
} from '@modules/product/pages/NewBusiness/Shared/components'

import type { IGTLFormData } from '../../types/gtl.types'

interface IProposerStepProps {
    formData: IGTLFormData
    updateFormData: (updates: Partial<IGTLFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
    /** Controlled active sub-step index from parent */
    activeSubStep?: number
    /** Callback when sub-step changes (for parent sync) */
    onSubStepChange?: (index: number) => void
}

const SUB_TABS = [
    { key: 'rmDetail', label: 'RM Detail', section: 'RMDETAIL', icon: UserCog },
    {
        key: 'imdDetail',
        label: 'IMD Detail',
        section: 'IMDDETAIL',
        icon: Users,
    },
    {
        key: 'clientDetail',
        label: 'Client Detail',
        section: 'CLIENTDETAIL',
        icon: Building2,
    },
    {
        key: 'gstDetail',
        label: 'GST Detail',
        section: 'GSTDETAIL',
        icon: Receipt,
    },
    {
        key: 'bankingDetail',
        label: 'Banking Detail',
        section: 'BANKINGDETAIL',
        icon: Landmark,
    },
] as const

export const ProposerStep: React.FC<IProposerStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly,
    activeSubStep: controlledSubStep,
    onSubStepChange,
}) => {
    const { t } = useTranslation()
    const [localSubStep, setLocalSubStep] = useState(0)
    const activeSubStep = controlledSubStep ?? localSubStep
    const setActiveSubStep = useCallback(
        (index: number) => {
            setLocalSubStep(index)
            onSubStepChange?.(index)
        },
        [onSubStepChange]
    )

    const handleFieldChange = useCallback(
        (keyword: string, value: string) => {
            updateFormData({ [keyword]: value } as Partial<IGTLFormData>)
        },
        [updateFormData]
    )

    const values = formData as unknown as Record<string, string>
    const activeTab = SUB_TABS[activeSubStep]
    const IconComponent = activeTab.icon

    const commonProps = {
        values,
        onChange: handleFieldChange,
        columns: 3 as const,
        errorFields,
        readOnly,
    }

    return (
        <div className="p-6 space-y-6">
            <h2 className="text-lg font-semibold">
                {t('gtl.wizard.proposer.title', 'Proposer Details')}
            </h2>

            {/* Sub-step tabs */}
            <div className="flex gap-1 border-b border-slate-200 dark:border-slate-700">
                {SUB_TABS.map((sub, index) => (
                    <button
                        key={sub.key}
                        type="button"
                        onClick={() => setActiveSubStep(index)}
                        className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                            activeSubStep === index
                                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                    >
                        {t(`gtl.wizard.proposer.${sub.key}`, sub.label)}
                    </button>
                ))}
            </div>

            {/* Dynamic section content */}
            <div className="min-h-[300px]">
                <Section
                    icon={<IconComponent className="w-4 h-4" />}
                    title={t(
                        `gtl.wizard.proposer.${activeTab.key}`,
                        activeTab.label
                    )}
                >
                    <DynamicSectionRenderer
                        sections={[activeTab.section]}
                        {...commonProps}
                    />
                </Section>
            </div>
        </div>
    )
}
