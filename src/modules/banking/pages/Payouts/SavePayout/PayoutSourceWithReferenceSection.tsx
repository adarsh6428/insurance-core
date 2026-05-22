/**
 * PayoutSourceWithReferenceSection - Combined source selection with inline reference fields
 * Uses InlineSelectionField with render prop for reference fields
 */
import React, { useMemo } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import {
    CircleDollarSign,
    Wallet,
    XCircle,
    TrendingDown,
    Shield,
    Users,
    Building2,
    Banknote,
    HelpCircle,
    Receipt,
    FileText,
    Hash,
    Edit3,
    RefreshCcw,
    Landmark,
    CreditCard,
    type LucideIcon,
} from 'lucide-react'
import { Select, Input, Checkbox } from '@/components/ui'
import { TrackedFormSection } from '@/components/ui/form-inputs/TrackedFormSection'
import {
    InlineSelectionField,
    type SelectionOption,
} from '@/modules/banking/components/shared/InlineSelectionField'
import type { EntityColorConfig } from '@/modules/banking/constants/entityColors'
import type {
    PayoutSource,
    SuspenseAccountType,
    AccountType,
    RefundSourceType,
} from './types'
import type { PayoutFormData } from './schema'
import type { KeywordOption } from '@/services/masterKeywordService'

// Icon mapping for payout source values
const PAYOUT_SOURCE_ICONS: Record<string, LucideIcon> = {
    RFND: RefreshCcw,
    SUSP: Wallet,
    CANC: XCircle,
    NGEN: TrendingDown,
    CLAI: Shield,
    COMM: Users,
    REIN: Building2,
    ACLO: Banknote,
    OTHR: HelpCircle,
}

// Color mapping for icons
const PAYOUT_SOURCE_COLORS: Record<string, EntityColorConfig> = {
    RFND: {
        icon: 'text-teal-600 dark:text-teal-400',
        bg: 'bg-teal-50 dark:bg-teal-900/20',
        border: 'border-teal-200 dark:border-teal-800',
    },
    SUSP: {
        icon: 'text-amber-600 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-amber-900/20',
        border: 'border-amber-200 dark:border-amber-800',
    },
    CANC: {
        icon: 'text-rose-600 dark:text-rose-400',
        bg: 'bg-rose-50 dark:bg-rose-900/20',
        border: 'border-rose-200 dark:border-rose-800',
    },
    NGEN: {
        icon: 'text-orange-600 dark:text-orange-400',
        bg: 'bg-orange-50 dark:bg-orange-900/20',
        border: 'border-orange-200 dark:border-orange-800',
    },
    CLAI: {
        icon: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-emerald-900/20',
        border: 'border-emerald-200 dark:border-emerald-800',
    },
    COMM: {
        icon: 'text-purple-600 dark:text-purple-400',
        bg: 'bg-purple-50 dark:bg-purple-900/20',
        border: 'border-purple-200 dark:border-purple-800',
    },
    REIN: {
        icon: 'text-cyan-600 dark:text-cyan-400',
        bg: 'bg-cyan-50 dark:bg-cyan-900/20',
        border: 'border-cyan-200 dark:border-cyan-800',
    },
    ACLO: {
        icon: 'text-slate-600 dark:text-slate-400',
        bg: 'bg-slate-50 dark:bg-slate-700/30',
        border: 'border-slate-200 dark:border-slate-700',
    },
    OTHR: {
        icon: 'text-indigo-600 dark:text-indigo-400',
        bg: 'bg-indigo-50 dark:bg-indigo-900/20',
        border: 'border-indigo-200 dark:border-indigo-800',
    },
}

interface PayoutSourceWithReferenceSectionProps {
    sources: KeywordOption[]
    suspenseTypes: { value: string; label: string }[]
    cdAccountTypes: { value: string; label: string }[]
    refundSourceTypes: { value: string; label: string }[]
    claimPaymentTypes: { value: string; label: string }[]
    commissionPaymentTypes: { value: string; label: string }[]
    isLoading?: boolean
}

export const PayoutSourceWithReferenceSection: React.FC<
    PayoutSourceWithReferenceSectionProps
> = ({
    sources,
    suspenseTypes,
    cdAccountTypes,
    refundSourceTypes,
    claimPaymentTypes,
    commissionPaymentTypes,
    isLoading,
}) => {
    const { t } = useTranslation()
    const {
        watch,
        setValue,
        formState: { errors },
    } = useFormContext<PayoutFormData>()

    const payoutsource = watch('payoutsource')
    const suspenseaccounttype = watch('suspenseaccounttype')
    const refundsourcetype = watch('refundsourcetype')

    // Convert KeywordOption[] to SelectionOption[]
    const sourceOptions: SelectionOption[] = useMemo(
        () =>
            sources.map((s) => ({
                value: s.value,
                label: s.label,
                description: s.metadata?.description as string | undefined,
            })),
        [sources]
    )

    // Render reference fields based on source type
    const renderReferenceFields = (selectedSource: string) => {
        if (!selectedSource) return null

        return (
            <>
                <div className="flex items-center gap-2 mb-3">
                    <Edit3 className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                        {t('payouts.enterReference', 'Enter Reference Details')}
                    </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {/* Suspense fields */}
                    {selectedSource === 'SUSP' && (
                        <>
                            <Select
                                name="suspenseaccounttype"
                                label={t(
                                    'payouts.suspenseType',
                                    'Suspense Type'
                                )}
                                required
                                value={suspenseaccounttype}
                                onChange={(value) =>
                                    setValue(
                                        'suspenseaccounttype',
                                        value as SuspenseAccountType
                                    )
                                }
                                options={suspenseTypes}
                                placeholder={t('common.select', 'Select...')}
                                size="md"
                                clearable
                                error={errors.suspenseaccounttype?.message}
                            />

                            {suspenseaccounttype === 'RECEIPT' && (
                                <Input
                                    name="receiptid"
                                    label={t('payouts.receiptId', 'Receipt ID')}
                                    required
                                    value={watch('receiptid')}
                                    onChange={(e) =>
                                        setValue('receiptid', e.target.value)
                                    }
                                    placeholder={t(
                                        'payouts.receiptIdPlaceholder',
                                        'e.g., RCP-2024-001'
                                    )}
                                    leftIcon={<Receipt />}
                                    error={errors.receiptid?.message}
                                />
                            )}

                            {suspenseaccounttype === 'POLICY' && (
                                <Input
                                    name="policyid"
                                    label={t('payouts.policyId', 'Policy ID')}
                                    required
                                    value={watch('policyid')}
                                    onChange={(e) =>
                                        setValue('policyid', e.target.value)
                                    }
                                    placeholder={t(
                                        'payouts.policyIdPlaceholder',
                                        'e.g., POL-2024-001'
                                    )}
                                    leftIcon={<FileText />}
                                    error={errors.policyid?.message}
                                />
                            )}

                            {suspenseaccounttype === 'PROPOSAL' && (
                                <Input
                                    name="proposalid"
                                    label={t(
                                        'payouts.proposalId',
                                        'Proposal ID'
                                    )}
                                    required
                                    value={watch('proposalid')}
                                    onChange={(e) =>
                                        setValue('proposalid', e.target.value)
                                    }
                                    placeholder={t(
                                        'payouts.proposalIdPlaceholder',
                                        'e.g., PROP-2024-001'
                                    )}
                                    leftIcon={<FileText />}
                                    error={errors.proposalid?.message}
                                />
                            )}
                        </>
                    )}

                    {/* Cancellation / Negative Endorsement fields */}
                    {(selectedSource === 'CANC' ||
                        selectedSource === 'NGEN') && (
                        <>
                            <Input
                                name="policyid"
                                label={t('payouts.policyId', 'Policy ID')}
                                required
                                value={watch('policyid')}
                                onChange={(e) =>
                                    setValue('policyid', e.target.value)
                                }
                                placeholder={t(
                                    'payouts.policyIdPlaceholder',
                                    'e.g., POL-2024-001'
                                )}
                                leftIcon={<FileText />}
                                error={errors.policyid?.message}
                            />
                            <Input
                                name="endorsementid"
                                label={t(
                                    'payouts.endorsementId',
                                    'Endorsement ID'
                                )}
                                value={watch('endorsementid')}
                                onChange={(e) =>
                                    setValue('endorsementid', e.target.value)
                                }
                                placeholder={t(
                                    'payouts.endorsementIdPlaceholder',
                                    'e.g., END-2024-001'
                                )}
                                leftIcon={<Hash />}
                                error={errors.endorsementid?.message}
                            />
                        </>
                    )}

                    {/* Claim fields */}
                    {selectedSource === 'CLAI' && (
                        <>
                            <Input
                                name="policyid"
                                label={t('payouts.policyId', 'Policy ID')}
                                required
                                value={watch('policyid')}
                                onChange={(e) =>
                                    setValue('policyid', e.target.value)
                                }
                                placeholder={t(
                                    'payouts.policyIdPlaceholder',
                                    'e.g., POL-2024-001'
                                )}
                                leftIcon={<FileText />}
                                error={errors.policyid?.message}
                            />
                            <Input
                                name="claimid"
                                label={t('payouts.claimId', 'Claim ID')}
                                required
                                value={watch('claimid')}
                                onChange={(e) =>
                                    setValue('claimid', e.target.value)
                                }
                                placeholder={t(
                                    'payouts.claimIdPlaceholder',
                                    'e.g., CLM-2024-001'
                                )}
                                leftIcon={<Shield />}
                                error={errors.claimid?.message}
                            />
                            <Select
                                name="claimpaymenttype"
                                label={t(
                                    'payouts.claimPaymentType',
                                    'Claim Payment Type'
                                )}
                                required
                                value={watch('claimpaymenttype')}
                                onChange={(value) =>
                                    setValue(
                                        'claimpaymenttype',
                                        value as string
                                    )
                                }
                                options={claimPaymentTypes}
                                placeholder={t('common.select', 'Select...')}
                                size="md"
                                clearable
                                error={errors.claimpaymenttype?.message}
                            />
                            <div className="col-span-full flex flex-wrap gap-4 mt-1">
                                <Checkbox
                                    name="ispartialclaim"
                                    label={t(
                                        'payouts.partialClaim',
                                        'Partial Claim'
                                    )}
                                    description={t(
                                        'payouts.partialClaimDesc',
                                        'This is a partial claim payment'
                                    )}
                                    checked={watch('ispartialclaim')}
                                    onChange={(e) =>
                                        setValue(
                                            'ispartialclaim',
                                            e.target.checked
                                        )
                                    }
                                />
                                <Checkbox
                                    name="isreopenedclaim"
                                    label={t(
                                        'payouts.reopenedClaim',
                                        'Reopened Claim'
                                    )}
                                    description={t(
                                        'payouts.reopenedClaimDesc',
                                        'This claim has been reopened'
                                    )}
                                    checked={watch('isreopenedclaim')}
                                    onChange={(e) =>
                                        setValue(
                                            'isreopenedclaim',
                                            e.target.checked
                                        )
                                    }
                                />
                            </div>
                        </>
                    )}

                    {/* Commission fields */}
                    {selectedSource === 'COMM' && (
                        <>
                            <Input
                                name="policyid"
                                label={t('payouts.policyId', 'Policy ID')}
                                value={watch('policyid')}
                                onChange={(e) =>
                                    setValue('policyid', e.target.value)
                                }
                                placeholder={t(
                                    'payouts.policyIdPlaceholder',
                                    'e.g., POL-2024-001'
                                )}
                                leftIcon={<FileText />}
                                helperText={t('common.optional', 'Optional')}
                            />
                            <Select
                                name="commissionpaymenttype"
                                label={t(
                                    'payouts.commissionPaymentType',
                                    'Commission Payment Type'
                                )}
                                required
                                value={watch('commissionpaymenttype')}
                                onChange={(value) =>
                                    setValue(
                                        'commissionpaymenttype',
                                        value as string
                                    )
                                }
                                options={commissionPaymentTypes}
                                placeholder={t('common.select', 'Select...')}
                                size="md"
                                clearable
                                error={errors.commissionpaymenttype?.message}
                            />
                        </>
                    )}

                    {/* Reinsurance fields */}
                    {selectedSource === 'REIN' && (
                        <>
                            <Input
                                name="reinsurercode"
                                label={t(
                                    'payouts.reinsurerCode',
                                    'Reinsurer Code'
                                )}
                                required
                                value={watch('reinsurercode')}
                                onChange={(e) =>
                                    setValue('reinsurercode', e.target.value)
                                }
                                placeholder={t(
                                    'payouts.reinsurerCodePlaceholder',
                                    'e.g., REIN-001'
                                )}
                                leftIcon={<Building2 />}
                                error={errors.reinsurercode?.message}
                            />
                            <Input
                                name="treatyid"
                                label={t('payouts.treatyId', 'Treaty ID')}
                                value={watch('treatyid')}
                                onChange={(e) =>
                                    setValue('treatyid', e.target.value)
                                }
                                placeholder={t(
                                    'payouts.treatyIdPlaceholder',
                                    'e.g., TRT-2024-001'
                                )}
                                leftIcon={<FileText />}
                                helperText={t('common.optional', 'Optional')}
                            />
                        </>
                    )}

                    {/* Account Closure fields */}
                    {selectedSource === 'ACLO' && (
                        <>
                            <Select
                                name="accounttype"
                                label={t('payouts.accountType', 'Account Type')}
                                required
                                value={watch('accounttype')}
                                onChange={(value) =>
                                    setValue(
                                        'accounttype',
                                        value as AccountType
                                    )
                                }
                                options={cdAccountTypes}
                                placeholder={t('common.select', 'Select...')}
                                size="md"
                                clearable
                                error={errors.accounttype?.message}
                            />
                            <Input
                                name="cashdepositaccountno"
                                label={t(
                                    'payouts.cdAccountNo',
                                    'CD Account No'
                                )}
                                required
                                value={watch('cashdepositaccountno')}
                                onChange={(e) =>
                                    setValue(
                                        'cashdepositaccountno',
                                        e.target.value
                                    )
                                }
                                placeholder={t(
                                    'payouts.cdAccountNoPlaceholder',
                                    'e.g., CD-2024-001'
                                )}
                                leftIcon={<Wallet />}
                                error={errors.cashdepositaccountno?.message}
                            />
                        </>
                    )}

                    {/* Refund fields */}
                    {selectedSource === 'RFND' && (
                        <>
                            <Select
                                name="refundsourcetype"
                                label={t(
                                    'payouts.refundSourceType',
                                    'Refund Source'
                                )}
                                required
                                value={refundsourcetype}
                                onChange={(value) =>
                                    setValue(
                                        'refundsourcetype',
                                        value as RefundSourceType
                                    )
                                }
                                options={refundSourceTypes}
                                placeholder={t('common.select', 'Select...')}
                                size="md"
                                clearable
                                error={errors.refundsourcetype?.message}
                            />

                            {refundsourcetype === 'RCPT' && (
                                <Input
                                    name="receiptid"
                                    label={t('payouts.receiptId', 'Receipt ID')}
                                    required
                                    value={watch('receiptid')}
                                    onChange={(e) =>
                                        setValue('receiptid', e.target.value)
                                    }
                                    placeholder={t(
                                        'payouts.receiptIdPlaceholder',
                                        'e.g., REC000000002530'
                                    )}
                                    leftIcon={<Receipt />}
                                    error={errors.receiptid?.message}
                                />
                            )}

                            {(refundsourcetype === 'ACD' ||
                                refundsourcetype === 'CCD' ||
                                refundsourcetype === 'FCD') && (
                                <Input
                                    name="cashdepositaccountno"
                                    label={t(
                                        'payouts.cdAccountNo',
                                        'CD Account No'
                                    )}
                                    required
                                    value={watch('cashdepositaccountno')}
                                    onChange={(e) =>
                                        setValue(
                                            'cashdepositaccountno',
                                            e.target.value
                                        )
                                    }
                                    placeholder={t(
                                        'payouts.cdAccountNoPlaceholder',
                                        'e.g., ACD000000000026'
                                    )}
                                    leftIcon={<Wallet />}
                                    error={errors.cashdepositaccountno?.message}
                                />
                            )}

                            {refundsourcetype === 'BG' && (
                                <Input
                                    name="bankguaranteeaccountno"
                                    label={t(
                                        'payouts.bgAccountNo',
                                        'BG Account No'
                                    )}
                                    required
                                    value={watch('bankguaranteeaccountno')}
                                    onChange={(e) =>
                                        setValue(
                                            'bankguaranteeaccountno',
                                            e.target.value
                                        )
                                    }
                                    placeholder={t(
                                        'payouts.bgAccountNoPlaceholder',
                                        'e.g., BG000000000123'
                                    )}
                                    leftIcon={<Landmark />}
                                    error={
                                        errors.bankguaranteeaccountno?.message
                                    }
                                />
                            )}

                            {refundsourcetype === 'CL' && (
                                <Input
                                    name="creditlineaccountno"
                                    label={t(
                                        'payouts.clAccountNo',
                                        'CL Account No'
                                    )}
                                    required
                                    value={watch('creditlineaccountno')}
                                    onChange={(e) =>
                                        setValue(
                                            'creditlineaccountno',
                                            e.target.value
                                        )
                                    }
                                    placeholder={t(
                                        'payouts.clAccountNoPlaceholder',
                                        'e.g., CL000000000045'
                                    )}
                                    leftIcon={<CreditCard />}
                                    error={errors.creditlineaccountno?.message}
                                />
                            )}
                        </>
                    )}

                    {/* Other - no specific reference required */}
                    {selectedSource === 'OTHR' && (
                        <div className="col-span-full">
                            <p className="text-sm text-slate-500 dark:text-slate-400 italic">
                                {t(
                                    'payouts.noReferenceRequired',
                                    'No specific reference required for this payout type'
                                )}
                            </p>
                        </div>
                    )}
                </div>
            </>
        )
    }

    return (
        <TrackedFormSection
            sectionId="payout-source"
            icon={<CircleDollarSign />}
            title={t(
                'payouts.payoutSourceAndReference',
                'Payout Source & Reference'
            )}
            subtitle={t(
                'payouts.payoutSourceAndReferenceDesc',
                'Select type and enter reference details'
            )}
            theme="blue"
        >
            <InlineSelectionField
                name="payoutsource"
                required
                value={payoutsource}
                onChange={(value) =>
                    setValue('payoutsource', value as PayoutSource)
                }
                options={sourceOptions}
                icons={PAYOUT_SOURCE_ICONS}
                colors={PAYOUT_SOURCE_COLORS}
                fallbackIcon={HelpCircle}
                isLoading={isLoading}
                error={errors.payoutsource?.message}
            >
                {(selectedValue) => renderReferenceFields(selectedValue)}
            </InlineSelectionField>
        </TrackedFormSection>
    )
}
