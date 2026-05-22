/**
 * PolicyOverviewTab
 *
 * Policyholder, nominee, policy info, RM/broker, hypothecation.
 */
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'

import type { IMotorPolicy } from '../../types/motor.types'

// ============================================================================
// Sub-components
// ============================================================================

const SectionCard: React.FC<{ title: string; children: React.ReactNode }> = ({
    title,
    children,
}) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <h4 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
            {title}
        </h4>
        <div className="space-y-2">{children}</div>
    </div>
)

const InfoItem: React.FC<{ label: string; value: string | number }> = ({
    label,
    value,
}) => (
    <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">
            {label}
        </span>
        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
            {String(value)}
        </span>
    </div>
)

// ============================================================================
// Component
// ============================================================================

interface IPolicyOverviewTabProps {
    data: IMotorPolicy
}

export const PolicyOverviewTab: React.FC<IPolicyOverviewTabProps> = ({
    data,
}) => {
    const { t } = useTranslation()

    return (
        <div className="space-y-6">
            {/* Policyholder + Nominee */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SectionCard
                    title={t(
                        'motor.policyDetail.policyholderDetails',
                        'Policyholder Details'
                    )}
                >
                    <InfoItem label="Name" value={data.proposerDetails.name} />
                    <InfoItem
                        label="Date of Birth"
                        value={formatDate(data.proposerDetails.dob)}
                    />
                    <InfoItem label="PAN" value={data.proposerDetails.pan} />
                    <InfoItem
                        label="Mobile"
                        value={data.proposerDetails.mobile}
                    />
                    <InfoItem
                        label="Email"
                        value={data.proposerDetails.email}
                    />
                    <InfoItem
                        label="Address"
                        value={`${data.proposerDetails.address}, ${data.proposerDetails.city}, ${data.proposerDetails.state} — ${data.proposerDetails.pincode}`}
                    />
                </SectionCard>

                <SectionCard
                    title={t(
                        'motor.policyDetail.nomineeDetails',
                        'Nominee Details'
                    )}
                >
                    <InfoItem label="Name" value={data.nomineeDetails.name} />
                    <InfoItem
                        label="Relationship"
                        value={data.nomineeDetails.relationship}
                    />
                    <InfoItem
                        label="Date of Birth"
                        value={formatDate(data.nomineeDetails.dob)}
                    />
                    <InfoItem
                        label="Share %"
                        value={`${data.nomineeDetails.sharePercentage}%`}
                    />
                    {data.nomineeDetails.isMinor &&
                        data.nomineeDetails.appointeeName && (
                            <InfoItem
                                label="Appointee"
                                value={data.nomineeDetails.appointeeName}
                            />
                        )}
                </SectionCard>
            </div>

            {/* Policy Info + RM/Broker */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SectionCard
                    title={t(
                        'motor.policyDetail.policyInfo',
                        'Policy Information'
                    )}
                >
                    <InfoItem label="Policy Number" value={data.policyNumber} />
                    <InfoItem label="Coverage Type" value={data.coverageType} />
                    <InfoItem
                        label="Start Date"
                        value={formatDate(data.policyStartDate)}
                    />
                    <InfoItem
                        label="End Date"
                        value={formatDate(data.policyEndDate)}
                    />
                    <InfoItem label="NCB %" value={`${data.ncbPercentage}%`} />
                    <InfoItem label="Insurer" value={data.insurerName} />
                </SectionCard>

                <SectionCard
                    title={t(
                        'motor.policyDetail.rmBrokerDetails',
                        'RM & Broker Details'
                    )}
                >
                    <InfoItem label="RM Name" value={data.rmName} />
                    <InfoItem label="Broker" value={data.brokerName} />
                    <InfoItem label="Branch" value={data.branchName} />
                </SectionCard>
            </div>

            {/* Hypothecation (conditional) */}
            {data.hypothecation && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <SectionCard
                        title={t(
                            'motor.policyDetail.hypothecation',
                            'Hypothecation Details'
                        )}
                    >
                        <InfoItem
                            label="Bank Name"
                            value={data.hypothecation.bankName}
                        />
                        <InfoItem
                            label="Branch"
                            value={data.hypothecation.branchName}
                        />
                        <InfoItem
                            label="Loan A/c No."
                            value={data.hypothecation.loanAccountNumber}
                        />
                        <InfoItem
                            label="Agreement Date"
                            value={formatDate(data.hypothecation.agreementDate)}
                        />
                    </SectionCard>
                </div>
            )}
        </div>
    )
}
