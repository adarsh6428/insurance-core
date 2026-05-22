/**
 * PolicyVehicleTab
 *
 * Vehicle identity, registration/RTO, IDV & valuation,
 * inspection details, previous policy info.
 */
import React from 'react'

import { formatCurrency } from '@/constants/currency'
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
// Helpers
// ============================================================================

function maskNumber(value: string): string {
    if (value.length <= 4) return value
    return `****${value.slice(-4)}`
}

// ============================================================================
// Inspection Status Badge
// ============================================================================

const INSPECTION_STATUS_COLORS: Record<string, string> = {
    CLEAR: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    MINOR_DAMAGE:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    MAJOR_DAMAGE:
        'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    PENDING:
        'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
}

// ============================================================================
// Component
// ============================================================================

interface IPolicyVehicleTabProps {
    data: IMotorPolicy
}

export const PolicyVehicleTab: React.FC<IPolicyVehicleTabProps> = ({
    data,
}) => {
    const { t } = useTranslation()

    return (
        <div className="space-y-6">
            {/* Vehicle Identity + Registration */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SectionCard
                    title={t(
                        'motor.policyDetail.vehicleIdentity',
                        'Vehicle Identity'
                    )}
                >
                    <InfoItem label="Make" value={data.make} />
                    <InfoItem label="Model" value={data.model} />
                    <InfoItem label="Variant" value={data.variant} />
                    <InfoItem label="Year" value={data.year} />
                    <InfoItem label="Fuel Type" value={data.fuelType} />
                    {data.color && (
                        <InfoItem label="Color" value={data.color} />
                    )}
                    {data.bodyType && (
                        <InfoItem label="Body Type" value={data.bodyType} />
                    )}
                </SectionCard>

                <SectionCard
                    title={t(
                        'motor.policyDetail.registrationRto',
                        'Registration & RTO'
                    )}
                >
                    <InfoItem
                        label="Reg. Number"
                        value={data.registrationNumber}
                    />
                    <InfoItem
                        label="Registration Date"
                        value={formatDate(data.registrationDate)}
                    />
                    <InfoItem label="RTO Code" value={data.rtoCode} />
                    <InfoItem label="RTO Name" value={data.rtoName} />
                    <InfoItem
                        label="Chassis No."
                        value={maskNumber(data.chassisNumber)}
                    />
                    <InfoItem
                        label="Engine No."
                        value={maskNumber(data.engineNumber)}
                    />
                </SectionCard>
            </div>

            {/* IDV & Valuation */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SectionCard
                    title={t(
                        'motor.policyDetail.idvValuation',
                        'IDV & Valuation'
                    )}
                >
                    <InfoItem
                        label="Current IDV"
                        value={formatCurrency(data.idv)}
                    />
                    <InfoItem
                        label="Minimum IDV"
                        value={formatCurrency(data.idvMin)}
                    />
                    <InfoItem
                        label="Maximum IDV"
                        value={formatCurrency(data.idvMax)}
                    />
                    <InfoItem label="NCB %" value={`${data.ncbPercentage}%`} />
                </SectionCard>
            </div>

            {/* Inspection Details (conditional) */}
            {data.inspectionDetails && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <SectionCard
                        title={t(
                            'motor.policyDetail.inspectionDetails',
                            'Inspection Details'
                        )}
                    >
                        <InfoItem
                            label="Inspection Date"
                            value={formatDate(
                                data.inspectionDetails.inspectionDate
                            )}
                        />
                        <InfoItem
                            label="Inspector"
                            value={data.inspectionDetails.inspectorName}
                        />
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                Status
                            </span>
                            <span
                                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                    INSPECTION_STATUS_COLORS[
                                        data.inspectionDetails.reportStatus
                                    ] || INSPECTION_STATUS_COLORS.PENDING
                                }`}
                            >
                                {data.inspectionDetails.reportStatus.replace(
                                    '_',
                                    ' '
                                )}
                            </span>
                        </div>
                        {data.inspectionDetails.remarks && (
                            <InfoItem
                                label="Remarks"
                                value={data.inspectionDetails.remarks}
                            />
                        )}
                    </SectionCard>
                </div>
            )}

            {/* Previous Policy (conditional) */}
            {data.previousPolicy && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <SectionCard
                        title={t(
                            'motor.policyDetail.previousPolicy',
                            'Previous Policy'
                        )}
                    >
                        <InfoItem
                            label="Insurer"
                            value={data.previousPolicy.insurerName}
                        />
                        <InfoItem
                            label="Policy No."
                            value={data.previousPolicy.policyNumber}
                        />
                        <InfoItem
                            label="Expiry Date"
                            value={formatDate(data.previousPolicy.expiryDate)}
                        />
                        <InfoItem
                            label="Claim Made"
                            value={data.previousPolicy.claimMade ? 'Yes' : 'No'}
                        />
                        <InfoItem
                            label="NCB Carried Forward"
                            value={`${data.previousPolicy.ncbCarriedForward}%`}
                        />
                    </SectionCard>
                </div>
            )}
        </div>
    )
}
