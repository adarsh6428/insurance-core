import React from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

interface IClaimIntimateDocumentsProps {
    isClaimantOpen: boolean
    claimantName: string
    claimantType: string
    claimantContact: string
    claimantEmail: string
    onToggle: () => void
    onClaimantNameChange: (value: string) => void
    onClaimantTypeChange: (value: string) => void
    onClaimantContactChange: (value: string) => void
    onClaimantEmailChange: (value: string) => void
}

export const ClaimIntimateDocuments: React.FC<IClaimIntimateDocumentsProps> = ({
    isClaimantOpen,
    claimantName,
    claimantType,
    claimantContact,
    claimantEmail,
    onToggle,
    onClaimantNameChange,
    onClaimantTypeChange,
    onClaimantContactChange,
    onClaimantEmailChange,
}) => {
    const { t } = useTranslation()

    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <button
                type="button"
                onClick={onToggle}
                className="w-full flex items-center justify-between p-6"
            >
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                    {t('claims.intimate.claimantSection', 'Claimant Details')}
                    <span className="text-xs font-normal text-slate-400 ml-2">
                        ({t('common.optional', 'Optional')})
                    </span>
                </h3>
                {isClaimantOpen ? (
                    <ChevronUp className="w-5 h-5 text-slate-400" />
                ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400" />
                )}
            </button>
            {isClaimantOpen && (
                <div className="px-6 pb-6 space-y-4 border-t border-slate-100 dark:border-slate-700 pt-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                {t(
                                    'claims.intimate.claimantName',
                                    'Claimant Name'
                                )}
                            </label>
                            <input
                                type="text"
                                value={claimantName}
                                onChange={(e) =>
                                    onClaimantNameChange(e.target.value)
                                }
                                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                {t(
                                    'claims.intimate.claimantType',
                                    'Claimant Type'
                                )}
                            </label>
                            <select
                                value={claimantType}
                                onChange={(e) =>
                                    onClaimantTypeChange(e.target.value)
                                }
                                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            >
                                <option value="INSURED">
                                    {t(
                                        'claims.claimantType.insured',
                                        'Insured'
                                    )}
                                </option>
                                <option value="THIRD_PARTY">
                                    {t(
                                        'claims.claimantType.thirdParty',
                                        'Third Party'
                                    )}
                                </option>
                                <option value="BENEFICIARY">
                                    {t(
                                        'claims.claimantType.beneficiary',
                                        'Beneficiary'
                                    )}
                                </option>
                            </select>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                {t(
                                    'claims.intimate.claimantContact',
                                    'Contact Number'
                                )}
                            </label>
                            <input
                                type="tel"
                                value={claimantContact}
                                onChange={(e) =>
                                    onClaimantContactChange(e.target.value)
                                }
                                placeholder="+91-9876543210"
                                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                {t('claims.intimate.claimantEmail', 'Email')}
                            </label>
                            <input
                                type="email"
                                value={claimantEmail}
                                onChange={(e) =>
                                    onClaimantEmailChange(e.target.value)
                                }
                                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
