import React from 'react'
import { Select } from '@/components/ui/form-inputs'
import { useTranslation } from '@/context/LanguageContext'
import type { IOtherImpactsSectionProps } from '../types'

// TODO: Replace with actual options from API
const IMPACT_TYPE_OPTIONS = [
    { value: 'applicable', label: 'Applicable' },
    { value: 'not-applicable', label: 'Not Applicable' },
]

export const OtherImpactsSection: React.FC<IOtherImpactsSectionProps> = ({
    receiptCheck,
    onReceiptCheckChange,
    payoutImpact,
    onPayoutImpactChange,
    indirectTax,
    onIndirectTaxChange,
    commissionImpact,
    onCommissionImpactChange,
    tdsApplicability,
    onTdsApplicabilityChange,
}) => {
    const { t } = useTranslation()

    return (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
                {t('config.execution.otherImpacts', 'Other Impacts')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Select
                    label={t('config.execution.receiptCheck', 'Receipt Check')}
                    value={receiptCheck}
                    onChange={(v) => onReceiptCheckChange(String(v))}
                    options={IMPACT_TYPE_OPTIONS}
                    placeholder={t(
                        'config.execution.selectImpactType',
                        'Select impact type'
                    )}
                    size="sm"
                />
                <Select
                    label={t('config.execution.payoutImpact', 'Payout Impact')}
                    value={payoutImpact}
                    onChange={(v) => onPayoutImpactChange(String(v))}
                    options={IMPACT_TYPE_OPTIONS}
                    placeholder={t(
                        'config.execution.selectImpactType',
                        'Select impact type'
                    )}
                    size="sm"
                />
                <Select
                    label={t(
                        'config.execution.indirectTaxApplicability',
                        'Indirect Tax Applicability'
                    )}
                    value={indirectTax}
                    onChange={(v) => onIndirectTaxChange(String(v))}
                    options={IMPACT_TYPE_OPTIONS}
                    placeholder={t(
                        'config.execution.selectImpactType',
                        'Select impact type'
                    )}
                    size="sm"
                />
                <Select
                    label={t(
                        'config.execution.commissionImpact',
                        'Commission Impact'
                    )}
                    value={commissionImpact}
                    onChange={(v) => onCommissionImpactChange(String(v))}
                    options={IMPACT_TYPE_OPTIONS}
                    placeholder={t(
                        'config.execution.selectImpactType',
                        'Select impact type'
                    )}
                    size="sm"
                />
                <Select
                    label={t(
                        'config.execution.tdsApplicability',
                        'TDS Applicability'
                    )}
                    value={tdsApplicability}
                    onChange={(v) => onTdsApplicabilityChange(String(v))}
                    options={IMPACT_TYPE_OPTIONS}
                    placeholder={t(
                        'config.execution.selectImpactType',
                        'Select impact type'
                    )}
                    size="sm"
                />
            </div>
        </div>
    )
}
