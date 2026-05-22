import React, { useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import type { IAccountingSectionProps } from '../types'
import { SectionCard } from './SectionCard'
import { RadioButton } from '@/components/ui/RadioButton'

export const AccountingSection: React.FC<IAccountingSectionProps> = ({
    accountingType,
    onAccountingTypeChange,
}) => {
    const { t } = useTranslation()

    const toggleOptions = useMemo(
        () => [
            {
                label: t('config.execution.nonFinancial', 'Non Financial'),
                value: 'non-financial',
            },
            {
                label: t('config.execution.financial', 'Financial'),
                value: 'financial',
            },
        ],
        [t]
    )

    return (
        <SectionCard
            title={t('config.execution.accounting', 'Accounting')}
            actionLabel={t('config.execution.manageSetup', 'Manage Setup')}
            onAction={() => {}}
            toggleGroup={
                <RadioButton
                    options={toggleOptions}
                    value={accountingType}
                    onChange={onAccountingTypeChange}
                    className="[&>button]:flex-none [&>button]:px-4"
                />
            }
        />
    )
}
