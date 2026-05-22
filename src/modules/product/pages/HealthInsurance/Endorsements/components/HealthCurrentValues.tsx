/**
 * HealthCurrentValues
 * Left panel showing current policy values relevant to the selected endorsement type.
 * Members section uses collapsible rows with full health profile.
 */
import React, { useState } from 'react'
import {
    HeartPulse,
    Users,
    Shield,
    MapPin,
    User,
    Phone,
    Home,
    Building2,
    Calendar,
    Award,
    Activity,
    ChevronDown,
    ChevronRight,
    Pill,
    AlertTriangle,
    Stethoscope,
    Heart,
    Wine,
    Cigarette,
} from 'lucide-react'

import type { HealthEndorsementType } from '../../types/health.types'
import {
    DEMO_CREATE_POLICY,
    type IHealthDemoMember,
} from '../constants/healthEndorsementCreate.constants'

// ─── Shared sub-components ───────────────────────────────────────────────────

const InfoRow: React.FC<{
    label: string
    value: string
    muted?: boolean
    tooltip?: string
}> = ({ label, value, muted, tooltip }) => (
    <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-700/50 last:border-0">
        <span
            className="text-xs text-slate-500 dark:text-slate-400"
            title={tooltip}
        >
            {label}
            {tooltip ? ' ⓘ' : ''}
        </span>
        <span
            className={`text-sm font-medium text-right ${
                muted
                    ? 'text-slate-400 dark:text-slate-500'
                    : 'text-slate-700 dark:text-slate-200'
            }`}
        >
            {value}
        </span>
    </div>
)

const formatCurrency = (n: number) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(n)

const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })

const SectionTitle: React.FC<{
    icon: React.ReactNode
    title: string
}> = ({ icon, title }) => (
    <h4 className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide mb-2 mt-4 first:mt-0">
        <span className="text-primary-500">{icon}</span>
        {title}
    </h4>
)

const TagList: React.FC<{
    items: string[]
    color?: 'slate' | 'amber' | 'red' | 'blue'
}> = ({ items, color = 'slate' }) => {
    if (items.length === 0)
        return (
            <span className="text-xs text-slate-400 dark:text-slate-500 italic">
                None
            </span>
        )
    const colorMap = {
        slate: 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300',
        amber: 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400',
        red: 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400',
        blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400',
    }
    return (
        <div className="flex flex-wrap gap-1">
            {items.map((item) => (
                <span
                    key={item}
                    className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${colorMap[color]}`}
                >
                    {item}
                </span>
            ))}
        </div>
    )
}

// ─── Collapsible Member Row ──────────────────────────────────────────────────

const DetailRow: React.FC<{ label: string; children: React.ReactNode }> = ({
    label,
    children,
}) => (
    <div className="flex justify-between items-start py-1.5">
        <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0 w-28">
            {label}
        </span>
        <div className="text-[11px] text-slate-600 dark:text-slate-300 text-right">
            {children}
        </div>
    </div>
)

const MemberRow: React.FC<{ member: IHealthDemoMember }> = ({ member }) => {
    const [expanded, setExpanded] = useState(false)
    const m = member

    const bmiColor =
        m.bmiCategory === 'Normal'
            ? 'text-emerald-600 dark:text-emerald-400'
            : m.bmiCategory === 'Overweight'
              ? 'text-amber-600 dark:text-amber-400'
              : m.bmiCategory === 'Obese'
                ? 'text-red-600 dark:text-red-400'
                : 'text-blue-600 dark:text-blue-400'

    const checkupColor =
        m.healthCheckupStatus === 'Normal'
            ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
            : m.healthCheckupStatus === 'Under Observation'
              ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
              : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'

    return (
        <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
            {/* Header row — always visible */}
            <button
                type="button"
                onClick={() => setExpanded(!expanded)}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
            >
                {expanded ? (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                            {m.name}
                        </span>
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400">
                            {m.relationship}
                        </span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                        <span>
                            {m.gender}, Age {m.age}
                        </span>
                        <span>•</span>
                        <span>{m.bloodGroup}</span>
                        <span>•</span>
                        <span className={bmiColor}>
                            BMI {m.bmi} ({m.bmiCategory})
                        </span>
                    </div>
                </div>
                {m.preExistingConditions.length > 0 && (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                )}
            </button>

            {/* Expanded health details */}
            {expanded && (
                <div className="border-t border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 px-3 py-3 space-y-3">
                    {/* Vitals */}
                    <div>
                        <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">
                            <Stethoscope className="w-3 h-3" />
                            Vitals & Physical
                        </p>
                        <div className="grid grid-cols-2 gap-x-4">
                            <DetailRow label="Height">{m.height}</DetailRow>
                            <DetailRow label="Weight">{m.weight}</DetailRow>
                            <DetailRow label="Blood Group">
                                {m.bloodGroup}
                            </DetailRow>
                            <DetailRow label="BMI">
                                <span className={bmiColor}>
                                    {m.bmi} ({m.bmiCategory})
                                </span>
                            </DetailRow>
                        </div>
                    </div>

                    {/* Medical History */}
                    <div>
                        <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">
                            <Heart className="w-3 h-3" />
                            Medical History
                        </p>
                        <DetailRow label="PED / Conditions">
                            <TagList
                                items={m.preExistingConditions}
                                color="amber"
                            />
                        </DetailRow>
                        <DetailRow label="Surgeries">
                            <TagList items={m.surgeries} />
                        </DetailRow>
                        <DetailRow label="Allergies">
                            <TagList items={m.allergies} color="red" />
                        </DetailRow>
                    </div>

                    {/* Current Medications */}
                    {m.currentMedications.length > 0 && (
                        <div>
                            <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">
                                <Pill className="w-3 h-3" />
                                Current Medications
                            </p>
                            <TagList
                                items={m.currentMedications}
                                color="blue"
                            />
                        </div>
                    )}

                    {/* Habits */}
                    <div>
                        <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">
                            <Wine className="w-3 h-3" />
                            Lifestyle
                        </p>
                        <div className="flex flex-wrap gap-2">
                            <span
                                className={`inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded ${
                                    m.smoker
                                        ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'
                                        : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400'
                                }`}
                            >
                                <Cigarette className="w-2.5 h-2.5" />
                                {m.smoker ? 'Smoker' : 'Non-Smoker'}
                            </span>
                            <span
                                className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                                    m.tobaccoUse
                                        ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'
                                        : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400'
                                }`}
                            >
                                {m.tobaccoUse ? 'Tobacco User' : 'No Tobacco'}
                            </span>
                            <span
                                className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                                    m.alcoholConsumption === 'None'
                                        ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400'
                                        : m.alcoholConsumption === 'Occasional'
                                          ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400'
                                          : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'
                                }`}
                            >
                                Alcohol: {m.alcoholConsumption}
                            </span>
                        </div>
                    </div>

                    {/* Family History */}
                    {m.familyHistory.length > 0 && (
                        <div>
                            <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">
                                <Users className="w-3 h-3" />
                                Family Medical History
                            </p>
                            <div className="space-y-1">
                                {m.familyHistory.map((fh) => (
                                    <div
                                        key={`${fh.relation}-${fh.condition}`}
                                        className="flex justify-between text-[11px]"
                                    >
                                        <span className="text-slate-400 dark:text-slate-500">
                                            {fh.relation}
                                        </span>
                                        <span className="text-amber-600 dark:text-amber-400 font-medium">
                                            {fh.condition}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Health Checkup */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-700">
                        <span className="text-[11px] text-slate-400 dark:text-slate-500">
                            Last Health Checkup
                        </span>
                        <div className="flex items-center gap-2">
                            <span className="text-[11px] text-slate-600 dark:text-slate-300">
                                {formatDate(m.lastHealthCheckup)}
                            </span>
                            <span
                                className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${checkupColor}`}
                            >
                                {m.healthCheckupStatus}
                            </span>
                        </div>
                    </div>

                    {/* Claim History */}
                    {m.claimHistory.length > 0 && (
                        <div className="pt-1 border-t border-slate-200 dark:border-slate-700">
                            <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">
                                Claim History
                            </p>
                            {m.claimHistory.map((c) => (
                                <div
                                    key={`${c.year}-${c.reason}`}
                                    className="flex justify-between text-[11px] py-0.5"
                                >
                                    <span className="text-slate-400 dark:text-slate-500">
                                        {c.year} — {c.reason}
                                    </span>
                                    <span className="text-slate-600 dark:text-slate-300 font-medium">
                                        {formatCurrency(c.amount)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

// ─── Main Component ──────────────────────────────────────────────────────────

interface IProps {
    type: HealthEndorsementType
}

export const HealthCurrentValues: React.FC<IProps> = ({ type }) => {
    const p = DEMO_CREATE_POLICY

    const isCoverageType =
        type === 'SUM_INSURED_ENHANCEMENT' ||
        type === 'SUM_INSURED_REDUCTION' ||
        type === 'PLAN_UPGRADE' ||
        type === 'PLAN_DOWNGRADE'

    return (
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 border-b border-slate-200 dark:border-slate-700 pb-2">
                Current Policy Values
            </h3>

            {/* Always show plan basics */}
            <SectionTitle
                icon={<HeartPulse className="w-3.5 h-3.5" />}
                title="Plan"
            />
            <InfoRow label="Plan Name" value={p.planName} />
            <InfoRow label="Plan Tier" value={p.planTier} />
            <InfoRow label="Sum Insured" value={formatCurrency(p.sumInsured)} />
            <InfoRow
                label="Annual Premium"
                value={formatCurrency(p.totalPremium)}
            />

            {/* Policy period — always shown */}
            <SectionTitle
                icon={<Calendar className="w-3.5 h-3.5" />}
                title="Policy Period"
            />
            <InfoRow label="Inception" value={formatDate(p.inceptionDate)} />
            <InfoRow label="Expiry" value={formatDate(p.expiryDate)} />
            <InfoRow label="Policy Year" value={`Year ${p.policyYear}`} />

            {/* Insurer & TPA — always shown */}
            <SectionTitle
                icon={<Building2 className="w-3.5 h-3.5" />}
                title="Insurer"
            />
            <InfoRow label="Insurer" value={p.insurerName} />
            <InfoRow label="TPA" value={p.tpaName} />
            <InfoRow label="Agent" value={`${p.agentName} (${p.agentCode})`} />

            {/* Members — collapsible rows for member-related endorsements */}
            {(type === 'MEMBER_ADDITION' || type === 'MEMBER_DELETION') && (
                <>
                    <SectionTitle
                        icon={<Users className="w-3.5 h-3.5" />}
                        title={`Insured Members (${p.memberCount})`}
                    />
                    <div className="space-y-2">
                        {p.members.map((m) => (
                            <MemberRow key={m.name} member={m} />
                        ))}
                    </div>
                    {type === 'MEMBER_ADDITION' && (
                        <>
                            <SectionTitle
                                icon={<Activity className="w-3.5 h-3.5" />}
                                title="Waiting Period"
                            />
                            <InfoRow
                                label="Initial Waiting"
                                value={p.waitingPeriodInitial}
                            />
                            <InfoRow
                                label="PED Waiting"
                                value={p.waitingPeriodPED}
                            />
                        </>
                    )}
                </>
            )}

            {/* Coverage details */}
            {isCoverageType && (
                <>
                    <SectionTitle
                        icon={<Shield className="w-3.5 h-3.5" />}
                        title="Coverage"
                    />
                    <InfoRow label="Zone" value={p.zone} />
                    <InfoRow label="Room Category" value={p.roomCategory} />
                    <InfoRow
                        label="Members"
                        value={`${p.memberCount} insured`}
                    />
                    <InfoRow
                        label="Copay"
                        value={
                            p.copayPercentage > 0
                                ? `${p.copayPercentage}%`
                                : 'Nil'
                        }
                        tooltip="Percentage of the claim amount that the policyholder must pay out of pocket"
                    />
                    <InfoRow
                        label="Deductible"
                        value={
                            p.deductible > 0
                                ? formatCurrency(p.deductible)
                                : 'Nil'
                        }
                        tooltip="Fixed amount deducted from the claim before the insurer pays the rest"
                    />
                    <SectionTitle
                        icon={<Award className="w-3.5 h-3.5" />}
                        title="Cumulative Bonus"
                    />
                    <InfoRow
                        label="NCB Amount"
                        value={formatCurrency(p.cumulativeBonus)}
                        tooltip="No Claim Bonus — additional sum insured earned for each claim-free year"
                    />
                    <InfoRow
                        label="NCB Rate"
                        value={`${p.cumulativeBonusPercentage}% (No claims in Year ${p.policyYear - 1})`}
                        tooltip="Percentage of base SI added as cumulative bonus for each claim-free policy year"
                    />
                    <InfoRow
                        label="Effective SI"
                        value={formatCurrency(p.sumInsured + p.cumulativeBonus)}
                        tooltip="Base Sum Insured + Cumulative Bonus = total coverage available"
                    />
                    <InfoRow
                        label="Cashless Hospitals"
                        value={`${p.cashlessHospitals.toLocaleString('en-IN')} network`}
                    />
                </>
            )}

            {/* Room category */}
            {type === 'ROOM_CATEGORY_CHANGE' && (
                <>
                    <SectionTitle
                        icon={<Home className="w-3.5 h-3.5" />}
                        title="Room"
                    />
                    <InfoRow label="Current Room" value={p.roomCategory} />
                    <InfoRow
                        label="Copay"
                        value={
                            p.copayPercentage > 0
                                ? `${p.copayPercentage}%`
                                : 'Nil'
                        }
                        tooltip="Percentage of the claim amount that the policyholder must pay out of pocket"
                    />
                </>
            )}

            {/* Zone */}
            {type === 'ZONE_CHANGE' && (
                <>
                    <SectionTitle
                        icon={<MapPin className="w-3.5 h-3.5" />}
                        title="Zone"
                    />
                    <InfoRow label="Current Zone" value={p.zone} />
                    <InfoRow label="City" value={p.city} />
                    <InfoRow
                        label="Network Hospitals"
                        value={`${p.hospitalNetworkCount.toLocaleString('en-IN')} in network`}
                    />
                </>
            )}

            {/* Address */}
            {type === 'ADDRESS_CHANGE' && (
                <>
                    <SectionTitle
                        icon={<MapPin className="w-3.5 h-3.5" />}
                        title="Address"
                    />
                    <InfoRow label="Address" value={p.address} />
                    <InfoRow label="City" value={p.city} />
                    <InfoRow label="State" value={p.state} />
                    <InfoRow label="Pincode" value={p.pincode} />
                </>
            )}

            {/* Name */}
            {type === 'NAME_CORRECTION' && (
                <>
                    <SectionTitle
                        icon={<User className="w-3.5 h-3.5" />}
                        title="Policyholder"
                    />
                    <InfoRow label="Current Name" value={p.policyHolderName} />
                    <InfoRow
                        label="Date of Birth"
                        value={formatDate(p.members[0].dob)}
                    />
                </>
            )}

            {/* Nominee */}
            {type === 'NOMINEE_CHANGE' && (
                <>
                    <SectionTitle
                        icon={<User className="w-3.5 h-3.5" />}
                        title="Nominee"
                    />
                    <InfoRow label="Current Nominee" value={p.nomineeName} />
                    <InfoRow
                        label="Relationship"
                        value={p.nomineeRelationship}
                    />
                    <InfoRow
                        label="Date of Birth"
                        value={formatDate(p.nomineeDob)}
                    />
                    <InfoRow label="Share" value="100%" />
                </>
            )}

            {/* Contact */}
            {type === 'CONTACT_UPDATE' && (
                <>
                    <SectionTitle
                        icon={<Phone className="w-3.5 h-3.5" />}
                        title="Contact"
                    />
                    <InfoRow label="Mobile" value={p.mobile} />
                    <InfoRow label="Email" value={p.email} />
                </>
            )}
        </div>
    )
}
