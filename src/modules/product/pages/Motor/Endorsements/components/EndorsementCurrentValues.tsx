import React from 'react'
import { Info } from 'lucide-react'

import { InfoItem } from '@/components/ui/InfoItem'
import { formatCurrencyByCode } from '@/constants/currency'

import type { MotorEndorsementType } from '../../types/motor.types'
import {
    DEMO_ENDORSEMENT_POLICY,
    ADD_ON_CATALOG,
} from '../constants/endorsement.constants'

interface IEndorsementCurrentValuesProps {
    type: MotorEndorsementType
}

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)
const p = DEMO_ENDORSEMENT_POLICY
const ACTIVE_ADD_ONS_TOTAL = p.activeAddOns.reduce(
    (s, c) => s + (ADD_ON_CATALOG[c]?.annualPremium ?? 0),
    0
)

const InfoNote: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="flex gap-2 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/50 rounded-lg px-3 py-2">
        <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
        <span>{children}</span>
    </div>
)

export const EndorsementCurrentValues: React.FC<
    IEndorsementCurrentValuesProps
> = ({ type }) => {
    return (
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-4">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Current Policy Values
            </h3>
            <dl className="space-y-3">{renderContent(type)}</dl>
        </div>
    )
}

function renderContent(type: MotorEndorsementType): React.ReactNode {
    switch (type) {
        case 'ADDRESS_CHANGE':
            return (
                <>
                    <InfoItem label="Address" value={p.address} />
                    <div className="grid grid-cols-3 gap-3">
                        <InfoItem label="City" value={p.city} />
                        <InfoItem label="State" value={p.state} />
                        <InfoItem label="Pincode" value={p.pincode} />
                    </div>
                </>
            )

        case 'NAME_CHANGE':
            return (
                <InfoItem
                    label="Policyholder Name"
                    value={p.policyholderName}
                />
            )

        case 'NOMINEE_CHANGE':
            return (
                <div className="grid grid-cols-2 gap-3">
                    <InfoItem label="Nominee Name" value={p.nomineeName} />
                    <InfoItem
                        label="Relationship"
                        value={p.nomineeRelationship}
                    />
                    <InfoItem label="Date of Birth" value={p.nomineeDOB} />
                    <InfoItem label="Share %" value={`${p.nomineeShare}%`} />
                </div>
            )

        case 'IDV_REVISION':
            return (
                <>
                    <div className="grid grid-cols-2 gap-3">
                        <InfoItem label="Current IDV" value={fmt(p.idv)} />
                        <InfoItem
                            label="OD Base Premium"
                            value={fmt(p.odBasePremium)}
                        />
                    </div>
                    <InfoNote>
                        Pro-rata factor: {p.remainingMonthsFactor * 12} months
                        remaining (×{p.remainingMonthsFactor}). Allowed range:{' '}
                        {fmt(500000)} – {fmt(900000)}.
                    </InfoNote>
                </>
            )

        case 'NCB_CORRECTION':
            return (
                <>
                    <div className="grid grid-cols-2 gap-3">
                        <InfoItem
                            label="Current NCB Rate"
                            value={`${p.ncbRate}%`}
                        />
                        <InfoItem
                            label="NCB Discount"
                            value={fmt(p.ncbDiscount)}
                        />
                    </div>
                    <InfoItem
                        label="OD Base (before NCB)"
                        value={fmt(p.odBase)}
                    />
                </>
            )

        case 'ADD_ON_CHANGE':
            return (
                <>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Active Add-Ons
                    </p>
                    <div className="space-y-1.5">
                        {p.activeAddOns.map((code) => {
                            const addon = ADD_ON_CATALOG[code]
                            return addon ? (
                                <div
                                    key={code}
                                    className="flex items-center justify-between text-sm"
                                >
                                    <span className="text-slate-700 dark:text-slate-300">
                                        {addon.name}
                                    </span>
                                    <span className="text-slate-500 dark:text-slate-400 text-xs">
                                        {fmt(addon.annualPremium)}/yr
                                    </span>
                                </div>
                            ) : null
                        })}
                    </div>
                </>
            )

        case 'COVER_TYPE_CHANGE':
            return (
                <>
                    <InfoItem
                        label="Current Cover Type"
                        value="Comprehensive (Package)"
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <InfoItem
                            label="OD Premium"
                            value={fmt(p.odBasePremium)}
                        />
                        <InfoItem
                            label="Add-On Total"
                            value={fmt(ACTIVE_ADD_ONS_TOTAL)}
                        />
                    </div>
                </>
            )

        case 'HYPOTHECATION_ADD':
            return (
                <InfoNote>
                    No hypothecation currently recorded on this policy.
                </InfoNote>
            )

        case 'HYPOTHECATION_CHANGE':
        case 'HYPOTHECATION_REMOVE':
            return (
                <InfoNote>
                    Demo mode: no current hypothecation on this fixture. In a
                    live policy the existing bank name, branch, and loan account
                    would appear here.
                </InfoNote>
            )

        case 'VEHICLE_DETAILS':
            return (
                <div className="grid grid-cols-1 gap-3">
                    <InfoItem label="Engine Number" value={p.engineNo} />
                    <InfoItem label="Chassis Number" value={p.chassisNo} />
                </div>
            )

        case 'CNG_KIT_ADDITION':
            return (
                <>
                    <InfoItem label="Fuel Type" value={p.fuelType} />
                    <InfoNote>
                        CNG kit not currently recorded on this vehicle.
                    </InfoNote>
                </>
            )

        case 'GVW_REVISION':
            return (
                <InfoNote>
                    This is a private car — GVW is not applicable by default.
                    Enter the revised GVW from the RTO certificate if vehicle
                    has been reclassified as commercial.
                </InfoNote>
            )
    }
}
