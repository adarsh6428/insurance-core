/**
 * Settings Step
 * Second step of the Product Wizard - Additional configuration
 */

import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import {
    Settings,
    FileCheck,
    Users,
    Shield,
    FileText,
    AlertCircle,
    RefreshCw,
    CreditCard,
    ToggleLeft,
    ToggleRight,
} from 'lucide-react'
import { clsx } from 'clsx'
import type { ProductWizardFormData } from '../../schemas/productWizard.schema'

// ============================================================================
// Toggle Switch Component
// ============================================================================

interface ToggleSwitchProps {
    checked: boolean
    onChange: (checked: boolean) => void
    label: string
    description?: string
    icon?: React.ElementType
}

function ToggleSwitch({
    checked,
    onChange,
    label,
    description,
    icon: Icon,
}: ToggleSwitchProps) {
    return (
        <button
            type="button"
            onClick={() => onChange(!checked)}
            className={clsx(
                'w-full p-4 rounded-xl border-2 transition-all text-left flex items-center gap-4',
                checked
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900-20'
                    : 'border-gray-200 dark:border-slate-600 hover:border-gray-300 dark:hover:border-slate-500'
            )}
        >
            {Icon && (
                <div
                    className={clsx(
                        'w-10 h-10 rounded-lg flex items-center justify-center shrink-0',
                        checked
                            ? 'bg-primary-500 text-white'
                            : 'bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-gray-400'
                    )}
                >
                    <Icon className="w-5 h-5" />
                </div>
            )}
            <div className="flex-1 min-w-0">
                <div className="font-medium text-gray-900 dark:text-white">
                    {label}
                </div>
                {description && (
                    <div className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                        {description}
                    </div>
                )}
            </div>
            <div className="shrink-0">
                {checked ? (
                    <ToggleRight className="w-8 h-8 text-primary-500" />
                ) : (
                    <ToggleLeft className="w-8 h-8 text-gray-400" />
                )}
            </div>
        </button>
    )
}

// ============================================================================
// Transaction Checkbox Component
// ============================================================================

interface TransactionCheckboxProps {
    checked: boolean
    onChange: (checked: boolean) => void
    label: string
    icon: React.ElementType
}

function TransactionCheckbox({
    checked,
    onChange,
    label,
    icon: Icon,
}: TransactionCheckboxProps) {
    return (
        <button
            type="button"
            onClick={() => onChange(!checked)}
            className={clsx(
                'flex items-center gap-3 p-3 rounded-xl border transition-all',
                checked
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                    : 'border-gray-200 dark:border-slate-600 hover:border-gray-300'
            )}
        >
            <div
                className={clsx(
                    'w-8 h-8 rounded-lg flex items-center justify-center',
                    checked
                        ? 'bg-emerald-500 text-white'
                        : 'bg-gray-100 dark:bg-slate-700 text-gray-400'
                )}
            >
                <Icon className="w-4 h-4" />
            </div>
            <span
                className={clsx(
                    'font-medium',
                    checked
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-gray-600 dark:text-gray-400'
                )}
            >
                {label}
            </span>
            <div
                className={clsx(
                    'ml-auto w-5 h-5 rounded border-2 flex items-center justify-center transition-colors',
                    checked
                        ? 'bg-emerald-500 border-emerald-500'
                        : 'border-gray-300 dark:border-slate-500'
                )}
            >
                {checked && (
                    <svg
                        className="w-3 h-3 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={3}
                            d="M5 13l4 4L19 7"
                        />
                    </svg>
                )}
            </div>
        </button>
    )
}

// ============================================================================
// Main Component
// ============================================================================

export default function SettingsStep() {
    const { t } = useTranslation()
    const { watch, setValue } = useFormContext<ProductWizardFormData>()

    const iskypapplicable = watch('iskypapplicable')
    const iscisapplicable = watch('iscisapplicable')
    const ispasaapplicable = watch('ispasaapplicable')
    const istransactionapplicable = watch('istransactionapplicable')

    const updateTransaction = (
        key: keyof ProductWizardFormData['istransactionapplicable'],
        value: boolean
    ) => {
        setValue(
            'istransactionapplicable',
            { ...istransactionapplicable, [key]: value },
            { shouldDirty: true }
        )
    }

    return (
        <div className="space-y-8">
            {/* Applicability Flags */}
            <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <Settings className="w-5 h-5 text-primary-500" />
                    {t(
                        'config.wizard.settings.applicabilityTitle',
                        'Applicability Settings'
                    )}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                    {t(
                        'config.wizard.settings.applicabilityDesc',
                        'Configure which features are applicable for this product'
                    )}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <ToggleSwitch
                        checked={iskypapplicable}
                        onChange={(checked) =>
                            setValue('iskypapplicable', checked, {
                                shouldDirty: true,
                            })
                        }
                        label={t(
                            'config.wizard.settings.kypApplicable',
                            'KYP Applicable'
                        )}
                        description={t(
                            'config.wizard.settings.kypDesc',
                            'Know Your Product requirements'
                        )}
                        icon={FileCheck}
                    />

                    <ToggleSwitch
                        checked={iscisapplicable}
                        onChange={(checked) =>
                            setValue('iscisapplicable', checked, {
                                shouldDirty: true,
                            })
                        }
                        label={t(
                            'config.wizard.settings.cisApplicable',
                            'CIS Applicable'
                        )}
                        description={t(
                            'config.wizard.settings.cisDesc',
                            'Customer Information Sheet'
                        )}
                        icon={Users}
                    />

                    <ToggleSwitch
                        checked={ispasaapplicable}
                        onChange={(checked) =>
                            setValue('ispasaapplicable', checked, {
                                shouldDirty: true,
                            })
                        }
                        label={t(
                            'config.wizard.settings.pasaApplicable',
                            'PASA Applicable'
                        )}
                        description={t(
                            'config.wizard.settings.pasaDesc',
                            'Post-sale service agreement'
                        )}
                        icon={Shield}
                    />
                </div>
            </div>

            {/* Transaction Configuration */}
            <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-primary-500" />
                    {t(
                        'config.wizard.settings.transactionTitle',
                        'Transaction Configuration'
                    )}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                    {t(
                        'config.wizard.settings.transactionDesc',
                        'Select which transaction types are enabled for this product'
                    )}
                </p>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                    <TransactionCheckbox
                        checked={istransactionapplicable.quotation}
                        onChange={(checked) =>
                            updateTransaction('quotation', checked)
                        }
                        label={t(
                            'config.wizard.settings.quotation',
                            'Quotation'
                        )}
                        icon={FileText}
                    />

                    <TransactionCheckbox
                        checked={istransactionapplicable.policy}
                        onChange={(checked) =>
                            updateTransaction('policy', checked)
                        }
                        label={t('config.wizard.settings.policy', 'Policy')}
                        icon={Shield}
                    />

                    <TransactionCheckbox
                        checked={istransactionapplicable.endorsement}
                        onChange={(checked) =>
                            updateTransaction('endorsement', checked)
                        }
                        label={t(
                            'config.wizard.settings.endorsement',
                            'Endorsement'
                        )}
                        icon={FileCheck}
                    />

                    <TransactionCheckbox
                        checked={istransactionapplicable.claim}
                        onChange={(checked) =>
                            updateTransaction('claim', checked)
                        }
                        label={t('config.wizard.settings.claim', 'Claim')}
                        icon={AlertCircle}
                    />

                    <TransactionCheckbox
                        checked={istransactionapplicable.renewal}
                        onChange={(checked) =>
                            updateTransaction('renewal', checked)
                        }
                        label={t('config.wizard.settings.renewal', 'Renewal')}
                        icon={RefreshCw}
                    />
                </div>
            </div>

            {/* Info Box */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
                <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-800 flex items-center justify-center shrink-0">
                        <AlertCircle className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                        <h4 className="font-medium text-blue-900 dark:text-blue-200">
                            {t(
                                'config.wizard.settings.infoTitle',
                                'Configuration Note'
                            )}
                        </h4>
                        <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                            {t(
                                'config.wizard.settings.infoDesc',
                                'These settings can be modified later from the product configuration page. Additional settings like keywords, rate tables, and formulas will be configured after the product is created.'
                            )}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
