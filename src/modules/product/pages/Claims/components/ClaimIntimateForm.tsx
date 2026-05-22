import React from 'react'
import { Search, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

interface IIntimateFormData {
    policyNumber: string
    lossDate: string
    lossDescription: string
    lossType: string
    lossLocation: string
    estimatedAmount: string
    claimantName: string
    claimantType: string
    claimantContact: string
    claimantEmail: string
}

const LOSS_TYPE_KEYS = [
    {
        value: 'Accident',
        labelKey: 'claims.lossType.accident',
        labelFallback: 'Accident',
    },
    {
        value: 'Theft',
        labelKey: 'claims.lossType.theft',
        labelFallback: 'Theft',
    },
    { value: 'Fire', labelKey: 'claims.lossType.fire', labelFallback: 'Fire' },
    {
        value: 'Natural Disaster',
        labelKey: 'claims.lossType.naturalDisaster',
        labelFallback: 'Natural Disaster',
    },
    {
        value: 'Health',
        labelKey: 'claims.lossType.health',
        labelFallback: 'Health / Medical',
    },
    {
        value: 'Third Party',
        labelKey: 'claims.lossType.thirdParty',
        labelFallback: 'Third Party Liability',
    },
    {
        value: 'Cargo Damage',
        labelKey: 'claims.lossType.cargoDamage',
        labelFallback: 'Cargo Damage',
    },
    {
        value: 'Other',
        labelKey: 'claims.lossType.other',
        labelFallback: 'Other',
    },
]

interface IClaimIntimateFormProps {
    formData: IIntimateFormData
    errors: Partial<Record<keyof IIntimateFormData, string>>
    isPolicySearching: boolean
    isPolicyValid: boolean | null
    onUpdateField: <K extends keyof IIntimateFormData>(
        field: K,
        value: IIntimateFormData[K]
    ) => void
    onPolicySearch: () => void
}

export const ClaimIntimateForm: React.FC<IClaimIntimateFormProps> = ({
    formData,
    errors,
    isPolicySearching,
    isPolicyValid,
    onUpdateField,
    onPolicySearch,
}) => {
    const { t } = useTranslation()

    return (
        <>
            {/* Policy Number */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-6 space-y-4">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                    {t('claims.intimate.policySection', 'Policy Details')}
                </h3>
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t('claims.intimate.policyNumber', 'Policy Number')}{' '}
                        <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={formData.policyNumber}
                            onChange={(e) =>
                                onUpdateField('policyNumber', e.target.value)
                            }
                            placeholder="e.g. MOTR/PVT/2024/100234"
                            className={`flex-1 px-3 py-2 text-sm border rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                                errors.policyNumber
                                    ? 'border-rose-400 dark:border-rose-500'
                                    : 'border-slate-300 dark:border-slate-600'
                            }`}
                        />
                        <Button
                            variant="secondary"
                            size="sm"
                            icon={
                                isPolicySearching ? (
                                    <Loader2 className="animate-spin" />
                                ) : (
                                    <Search />
                                )
                            }
                            onClick={onPolicySearch}
                            disabled={isPolicySearching}
                        >
                            {t('common.search', 'Search')}
                        </Button>
                    </div>
                    {errors.policyNumber && (
                        <p className="text-xs text-rose-500 mt-1">
                            {errors.policyNumber}
                        </p>
                    )}
                    {isPolicyValid === true && (
                        <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                            {t(
                                'claims.intimate.policyValid',
                                'Policy found and valid'
                            )}
                        </p>
                    )}
                    {isPolicyValid === false && (
                        <p className="text-xs text-rose-500 mt-1">
                            {t(
                                'claims.intimate.policyNotFound',
                                'Policy not found. Please check the number.'
                            )}
                        </p>
                    )}
                </div>
            </div>

            {/* Loss Details */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-6 space-y-4">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                    {t('claims.intimate.lossSection', 'Loss Details')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            {t('claims.intimate.lossDate', 'Date of Loss')}{' '}
                            <span className="text-rose-500">*</span>
                        </label>
                        <input
                            type="date"
                            value={formData.lossDate}
                            onChange={(e) =>
                                onUpdateField('lossDate', e.target.value)
                            }
                            className={`w-full px-3 py-2 text-sm border rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                                errors.lossDate
                                    ? 'border-rose-400'
                                    : 'border-slate-300 dark:border-slate-600'
                            }`}
                        />
                        {errors.lossDate && (
                            <p className="text-xs text-rose-500 mt-1">
                                {errors.lossDate}
                            </p>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            {t('claims.intimate.lossType', 'Type of Loss')}{' '}
                            <span className="text-rose-500">*</span>
                        </label>
                        <select
                            value={formData.lossType}
                            onChange={(e) =>
                                onUpdateField('lossType', e.target.value)
                            }
                            className={`w-full px-3 py-2 text-sm border rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                                errors.lossType
                                    ? 'border-rose-400'
                                    : 'border-slate-300 dark:border-slate-600'
                            }`}
                        >
                            <option value="">
                                {t('common.select', 'Select...')}
                            </option>
                            {LOSS_TYPE_KEYS.map((lt) => (
                                <option key={lt.value} value={lt.value}>
                                    {t(lt.labelKey, lt.labelFallback)}
                                </option>
                            ))}
                        </select>
                        {errors.lossType && (
                            <p className="text-xs text-rose-500 mt-1">
                                {errors.lossType}
                            </p>
                        )}
                    </div>
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t('claims.intimate.lossDescription', 'Description')}{' '}
                        <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                        value={formData.lossDescription}
                        onChange={(e) =>
                            onUpdateField('lossDescription', e.target.value)
                        }
                        rows={3}
                        placeholder={t(
                            'claims.intimate.lossDescPlaceholder',
                            'Describe the loss in detail...'
                        )}
                        className={`w-full px-3 py-2 text-sm border rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none ${
                            errors.lossDescription
                                ? 'border-rose-400'
                                : 'border-slate-300 dark:border-slate-600'
                        }`}
                    />
                    {errors.lossDescription && (
                        <p className="text-xs text-rose-500 mt-1">
                            {errors.lossDescription}
                        </p>
                    )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            {t(
                                'claims.intimate.lossLocation',
                                'Location of Loss'
                            )}
                        </label>
                        <input
                            type="text"
                            value={formData.lossLocation}
                            onChange={(e) =>
                                onUpdateField('lossLocation', e.target.value)
                            }
                            placeholder="e.g. NH-48, Gurugram"
                            className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            {t(
                                'claims.intimate.estimatedAmount',
                                'Estimated Claim Amount'
                            )}
                        </label>
                        <input
                            type="number"
                            value={formData.estimatedAmount}
                            onChange={(e) =>
                                onUpdateField('estimatedAmount', e.target.value)
                            }
                            placeholder="0.00"
                            className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                    </div>
                </div>
            </div>
        </>
    )
}
