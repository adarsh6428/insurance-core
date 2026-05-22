/**
 * ClaimDetailOverviewTab
 * FNOL, incident, vehicle, and third-party details for a claim.
 */

import React from 'react'

import { useTranslation } from '@/context/LanguageContext'

import type { IMotorFullClaim } from '../../types/motor.types'
import { ClaimTypeTag } from './ClaimTypeTag'

// ─── Props ────────────────────────────────────────────────────────────────────

interface ClaimDetailOverviewTabProps {
    claim: IMotorFullClaim
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const InfoRow: React.FC<{ label: string; value: React.ReactNode }> = ({
    label,
    value,
}) => (
    <div className="flex flex-col sm:flex-row sm:items-start gap-1">
        <dt className="text-xs font-medium text-gray-500 dark:text-gray-400 sm:w-40 shrink-0">
            {label}
        </dt>
        <dd className="text-sm text-gray-900 dark:text-gray-100">
            {value ?? '—'}
        </dd>
    </div>
)

const SectionTitle: React.FC<{ title: string }> = ({ title }) => (
    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-700 pb-2 mb-4">
        {title}
    </h4>
)

// ─── Component ────────────────────────────────────────────────────────────────

export const ClaimDetailOverviewTab: React.FC<ClaimDetailOverviewTabProps> = ({
    claim,
}) => {
    const { t } = useTranslation()

    const extractTime = (dateString: string) => {
        const d = new Date(dateString)
        if (isNaN(d.getTime())) return '—'
        return d.toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
        })
    }

    return (
        <div className="space-y-6">
            {/* FNOL Details */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
                <SectionTitle
                    title={t('motor.claims.detail.fnol', 'FNOL Details')}
                />
                <dl className="space-y-3">
                    <InfoRow
                        label={t(
                            'motor.claims.detail.dateOfLoss',
                            'Date of Loss'
                        )}
                        value={claim.dateOfLoss}
                    />
                    <InfoRow
                        label={t(
                            'motor.claims.detail.dateOfIntimation',
                            'Date of Intimation'
                        )}
                        value={claim.dateOfIntimation}
                    />
                    <InfoRow
                        label={t('motor.claims.detail.location', 'Location')}
                        value={claim.location}
                    />
                    <InfoRow
                        label={t(
                            'motor.claims.detail.description',
                            'Description'
                        )}
                        value={
                            <span className="whitespace-pre-wrap leading-relaxed">
                                {claim.fnolDescription}
                            </span>
                        }
                    />
                    <InfoRow
                        label={t(
                            'motor.claims.detail.policeComplaint',
                            'Police Complaint'
                        )}
                        value={claim.policeComplaint ? 'Yes' : 'No'}
                    />
                    {claim.policeComplaint && claim.firNumber && (
                        <InfoRow
                            label={t(
                                'motor.claims.detail.firNumber',
                                'FIR Number'
                            )}
                            value={claim.firNumber}
                        />
                    )}
                </dl>
            </div>

            {/* Incident Details */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
                <SectionTitle
                    title={t(
                        'motor.claims.detail.incidentDetails',
                        'Incident Details'
                    )}
                />
                <dl className="space-y-3">
                    <InfoRow
                        label={t(
                            'motor.claims.detail.natureOfLoss',
                            'Nature of Loss'
                        )}
                        value={
                            <span className="inline-block bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 text-xs font-medium px-2 py-0.5 rounded">
                                {claim.lossType.replace(/_/g, ' ')}
                            </span>
                        }
                    />
                    <InfoRow
                        label={t('motor.claims.detail.claimType', 'Claim Type')}
                        value={<ClaimTypeTag type={claim.claimType} />}
                    />
                    <InfoRow
                        label={t(
                            'motor.claims.detail.injuries',
                            'Any Injuries'
                        )}
                        value={claim.hasInjuries ? 'Yes' : 'No'}
                    />
                    <InfoRow
                        label={t(
                            'motor.claims.detail.vehicleDriveable',
                            'Vehicle Driveable'
                        )}
                        value={claim.isVehicleDriveable ? 'Yes' : 'No'}
                    />
                    {claim.garageType && (
                        <InfoRow
                            label={t(
                                'motor.claims.detail.garageType',
                                'Garage Type'
                            )}
                            value={
                                claim.garageType === 'NETWORK'
                                    ? 'Network Garage'
                                    : 'Own Garage'
                            }
                        />
                    )}
                    {claim.garageName && (
                        <InfoRow
                            label={t(
                                'motor.claims.detail.garageName',
                                'Garage Name'
                            )}
                            value={claim.garageName}
                        />
                    )}
                </dl>
            </div>

            {/* Vehicle Details */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
                <SectionTitle
                    title={t(
                        'motor.claims.detail.vehicleDetails',
                        'Vehicle Details'
                    )}
                />
                <dl className="space-y-3">
                    <InfoRow
                        label={t(
                            'motor.claims.detail.regNo',
                            'Registration No.'
                        )}
                        value={claim.vehicleSnapshot.registrationNumber}
                    />
                    <InfoRow
                        label={t(
                            'motor.claims.detail.makeModel',
                            'Make / Model'
                        )}
                        value={`${claim.vehicleSnapshot.make} ${claim.vehicleSnapshot.model}`}
                    />
                    <InfoRow
                        label={t('motor.claims.detail.variant', 'Variant')}
                        value={claim.vehicleSnapshot.variant}
                    />
                    <InfoRow
                        label={t(
                            'motor.claims.detail.year',
                            'Year of Manufacture'
                        )}
                        value={String(claim.vehicleSnapshot.year)}
                    />
                    <InfoRow
                        label={t('motor.claims.detail.fuelType', 'Fuel Type')}
                        value={claim.vehicleSnapshot.fuelType}
                    />
                    <InfoRow
                        label={t(
                            'motor.claims.detail.chassisNo',
                            'Chassis Number'
                        )}
                        value={claim.vehicleSnapshot.chassisNumber}
                    />
                    <InfoRow
                        label={t(
                            'motor.claims.detail.engineNo',
                            'Engine Number'
                        )}
                        value={claim.vehicleSnapshot.engineNumber}
                    />
                    {claim.vehicleSnapshot.color && (
                        <InfoRow
                            label={t('motor.claims.detail.color', 'Colour')}
                            value={claim.vehicleSnapshot.color}
                        />
                    )}
                </dl>
            </div>

            {/* Third Party Details */}
            {claim.thirdPartyDetails && (
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
                    <SectionTitle
                        title={t(
                            'motor.claims.detail.thirdParty',
                            'Third Party Details'
                        )}
                    />
                    <dl className="space-y-3">
                        <InfoRow
                            label={t('motor.claims.detail.tpName', 'Name')}
                            value={claim.thirdPartyDetails.name}
                        />
                        <InfoRow
                            label={t(
                                'motor.claims.detail.tpVehicle',
                                'Vehicle'
                            )}
                            value={claim.thirdPartyDetails.vehicle}
                        />
                        <InfoRow
                            label={t(
                                'motor.claims.detail.tpDescription',
                                'Description'
                            )}
                            value={claim.thirdPartyDetails.description}
                        />
                    </dl>
                </div>
            )}
        </div>
    )
}
