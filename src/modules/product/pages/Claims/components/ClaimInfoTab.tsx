import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'
import {
    getClaimSourceLabel,
    getClaimStatusLabel,
    getClaimStatusColor,
} from '@/services/claimService'
import type { ClaimItem } from '@/services/claimService'

interface IDetailRowProps {
    label: string
    value: React.ReactNode | string | undefined | null
}

const DetailRow: React.FC<IDetailRowProps> = ({ label, value }) => (
    <div className="flex flex-col sm:flex-row sm:items-start gap-1">
        <span className="text-xs font-medium text-slate-400 dark:text-slate-500 sm:w-32 shrink-0">
            {label}
        </span>
        <span className="text-sm text-slate-700 dark:text-slate-300">
            {value || '-'}
        </span>
    </div>
)

interface IClaimInfoTabProps {
    claim: ClaimItem
}

export const ClaimInfoTab: React.FC<IClaimInfoTabProps> = ({ claim }) => {
    const { t } = useTranslation()
    const statusColors = getClaimStatusColor(claim.status)

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Claim Information */}
            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-4 space-y-3">
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {t('claims.detail.claimInfo', 'Claim Information')}
                </h4>
                <DetailRow
                    label={t('claims.detail.claimId', 'Claim ID')}
                    value={claim.claimid}
                />
                <DetailRow
                    label={t('claims.detail.claimNumber', 'Claim Number')}
                    value={claim.claimnumber}
                />
                <DetailRow
                    label={t('claims.detail.source', 'Source')}
                    value={getClaimSourceLabel(claim.claimsource)}
                />
                <DetailRow
                    label={t('claims.detail.status', 'Status')}
                    value={
                        <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${statusColors.bg} ${statusColors.text} ${statusColors.darkBg} ${statusColors.darkText}`}
                        >
                            {getClaimStatusLabel(claim.status)}
                        </span>
                    }
                />
                <DetailRow
                    label={t('claims.detail.lossDate', 'Loss Date')}
                    value={claim.lossdate ? formatDate(claim.lossdate) : '-'}
                />
                <DetailRow
                    label={t('claims.detail.lossType', 'Loss Type')}
                    value={claim.losstype}
                />
                <DetailRow
                    label={t('claims.detail.lossLocation', 'Loss Location')}
                    value={claim.losslocation}
                />
                <DetailRow
                    label={t('claims.detail.description', 'Description')}
                    value={claim.lossdescription}
                />
                <DetailRow
                    label={t('claims.detail.claimAmount', 'Claim Amount')}
                    value={
                        claim.claimamount != null
                            ? formatAmount(claim.claimamount)
                            : '-'
                    }
                />
                <DetailRow
                    label={t('claims.detail.reserveAmount', 'Reserve Amount')}
                    value={
                        claim.reserveamount != null
                            ? formatAmount(claim.reserveamount)
                            : '-'
                    }
                />
            </div>

            {/* Policy Information */}
            <div className="space-y-6">
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-4 space-y-3">
                    <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        {t('claims.detail.policyInfo', 'Policy Information')}
                    </h4>
                    <DetailRow
                        label={t('claims.detail.policyNumber', 'Policy Number')}
                        value={claim.policydetails?.policynumber}
                    />
                    <DetailRow
                        label={t('claims.detail.policyHolder', 'Policy Holder')}
                        value={claim.policydetails?.policyholder}
                    />
                    <DetailRow
                        label={t('claims.detail.product', 'Product')}
                        value={claim.policydetails?.productname}
                    />
                    <DetailRow
                        label={t('claims.detail.sumInsured', 'Sum Insured')}
                        value={
                            claim.policydetails?.suminsured != null
                                ? formatAmount(claim.policydetails.suminsured)
                                : '-'
                        }
                    />
                    <DetailRow
                        label={t(
                            'claims.detail.effectiveDate',
                            'Effective Date'
                        )}
                        value={
                            claim.policydetails?.effectivedate
                                ? formatDate(claim.policydetails.effectivedate)
                                : '-'
                        }
                    />
                    <DetailRow
                        label={t('claims.detail.expiryDate', 'Expiry Date')}
                        value={
                            claim.policydetails?.expirydate
                                ? formatDate(claim.policydetails.expirydate)
                                : '-'
                        }
                    />
                </div>

                {/* Claimant Information */}
                {claim.claimantdetails && (
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-4 space-y-3">
                        <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                            {t(
                                'claims.detail.claimantInfo',
                                'Claimant Information'
                            )}
                        </h4>
                        <DetailRow
                            label={t('claims.detail.name', 'Name')}
                            value={claim.claimantdetails.claimantname}
                        />
                        <DetailRow
                            label={t('claims.detail.type', 'Type')}
                            value={claim.claimantdetails.claimanttype}
                        />
                        <DetailRow
                            label={t('claims.detail.contact', 'Contact')}
                            value={claim.claimantdetails.contactnumber}
                        />
                        <DetailRow
                            label={t('claims.detail.email', 'Email')}
                            value={claim.claimantdetails.email}
                        />
                        <DetailRow
                            label={t('claims.detail.address', 'Address')}
                            value={claim.claimantdetails.address}
                        />
                    </div>
                )}
            </div>
        </div>
    )
}
