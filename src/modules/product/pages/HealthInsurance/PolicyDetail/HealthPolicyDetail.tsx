/**
 * HealthPolicyDetail
 *
 * Main policy detail page with header, summary cards, 8-tab layout,
 * and sticky action bar. Mirrors MotorPolicyDetail layout pattern.
 */
import {
    ArrowLeft,
    FileText,
    HeartPulse,
    Users,
    Shield,
    IndianRupee,
    AlertCircle,
    ClipboardList,
    Folder,
    Clock,
    CheckCircle2,
    Download,
    RefreshCw,
    XCircle,
    Activity,
    Calendar,
    CreditCard,
    Building2,
    User,
    Phone,
    Mail,
    MapPin,
    BadgeCheck,
    TrendingUp,
    FileCheck,
    Landmark,
    BookOpen,
    Receipt,
    ArrowUpRight,
    ChevronDown,
    ChevronRight,
    Stethoscope,
    Heart,
    Wine,
    Cigarette,
    Pill,
    AlertTriangle,
    Eye,
} from 'lucide-react'
import React, { useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'

import { PageLoader } from '@/components/ui'
import { Button, IconButton } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'

import { AccountingEntriesTab } from '@/components/shared/AccountingEntriesTab'

import { useHealthPolicyDetail } from './hooks/useHealthPolicyDetail'
import { HEALTH_POLICY_STATUS_CONFIG } from './types'
import type { HealthPolicyDetailTab } from './types'
import type {
    IHealthPolicy,
    IHealthClaimsKPI,
    IHealthTimelineEvent,
    IHealthInsuredMember,
} from '../types/health.types'

// =============================================================================
// Helpers
// =============================================================================

const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(amount)

const formatDate = (dateStr: string) => {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

// =============================================================================
// Tab Config
// =============================================================================

interface ITabConfig {
    id: HealthPolicyDetailTab
    label: string
    icon: React.ReactNode
}

const TabButton: React.FC<{
    tab: ITabConfig
    isActive: boolean
    onClick: () => void
}> = ({ tab, isActive, onClick }) => (
    <button
        type="button"
        onClick={onClick}
        className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
            isActive
                ? 'border-primary-500 text-primary-600 dark:text-primary-400 dark:border-primary-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
        }`}
    >
        {tab.icon}
        {tab.label}
    </button>
)

// =============================================================================
// Summary Cards
// =============================================================================

const SummaryCard: React.FC<{
    label: string
    value: string
    sub?: string
    icon: React.ReactNode
    accent?: string
}> = ({
    label,
    value,
    sub,
    icon,
    accent = 'text-primary-600 dark:text-primary-400',
}) => (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex items-start gap-3 shadow-sm">
        <div className={`mt-0.5 ${accent}`}>{icon}</div>
        <div className="min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wide">
                {label}
            </p>
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                {value}
            </p>
            {sub && (
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                    {sub}
                </p>
            )}
        </div>
    </div>
)

const HealthSummaryCards: React.FC<{
    policy: IHealthPolicy
    claimsKPI: IHealthClaimsKPI
}> = ({ policy, claimsKPI }) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <SummaryCard
            label="Plan"
            value={policy.planName}
            sub={policy.planType.replace(/_/g, ' ')}
            icon={<HeartPulse className="w-5 h-5" />}
        />
        <SummaryCard
            label="Sum Insured"
            value={formatCurrency(policy.sumInsured)}
            sub={`Zone: ${policy.zone}`}
            icon={<Shield className="w-5 h-5" />}
            accent="text-emerald-600 dark:text-emerald-400"
        />
        <SummaryCard
            label="Total Premium"
            value={formatCurrency(policy.totalPremium)}
            sub="Annual"
            icon={<IndianRupee className="w-5 h-5" />}
            accent="text-violet-600 dark:text-violet-400"
        />
        <SummaryCard
            label="Members"
            value={`${policy.insuredMembers.length} Insured`}
            sub={policy.insuredMembers.map((m) => m.relationship).join(' + ')}
            icon={<Users className="w-5 h-5" />}
            accent="text-blue-600 dark:text-blue-400"
        />
        <SummaryCard
            label="Status"
            value={
                HEALTH_POLICY_STATUS_CONFIG[policy.policyStatus]?.label ??
                policy.policyStatus
            }
            sub={`${formatDate(policy.policyStartDate)} – ${formatDate(policy.policyEndDate)}`}
            icon={<CheckCircle2 className="w-5 h-5" />}
            accent={
                claimsKPI.openClaims > 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
            }
        />
        <SummaryCard
            label="Cumul. Bonus"
            value={formatCurrency(policy.cumulativeBonus)}
            sub={`${policy.cumulativeBonusPercentage}% NCB`}
            icon={<TrendingUp className="w-5 h-5" />}
            accent="text-teal-600 dark:text-teal-400"
        />
    </div>
)

// =============================================================================
// Tab: Overview
// =============================================================================

const InfoRow: React.FC<{
    label: string
    value: string | number | undefined | null
}> = ({ label, value }) => (
    <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-4 py-2 border-b border-slate-100 dark:border-slate-700 last:border-0">
        <span className="text-xs text-slate-500 dark:text-slate-400 sm:w-44 shrink-0">
            {label}
        </span>
        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
            {value ?? '—'}
        </span>
    </div>
)

const SectionHeading: React.FC<{ icon: React.ReactNode; title: string }> = ({
    icon,
    title,
}) => (
    <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2 mb-3">
        <span className="text-primary-500">{icon}</span>
        {title}
    </h3>
)

const OverviewTab: React.FC<{ policy: IHealthPolicy }> = ({ policy }) => {
    const { proposerDetails: pd, nomineeDetails: nd } = policy
    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Plan Info */}
            <div>
                <SectionHeading
                    icon={<HeartPulse className="w-4 h-4" />}
                    title="Plan Information"
                />
                <InfoRow label="Plan Name" value={policy.planName} />
                <InfoRow
                    label="Plan Type"
                    value={policy.planType.replace(/_/g, ' ')}
                />
                <InfoRow label="Plan Tier" value={policy.planTier} />
                <InfoRow label="Zone" value={policy.zone} />
                <InfoRow label="Room Category" value={policy.roomCategory} />
                <InfoRow label="TPA" value={policy.tpaName} />
                <InfoRow
                    label="Network Hospitals"
                    value={`${policy.networkHospitals.toLocaleString('en-IN')}+`}
                />
                <InfoRow label="Insurer" value={policy.insurerName} />
                <InfoRow label="Broker" value={policy.brokerName} />
                <InfoRow label="Branch" value={policy.branchName} />
                <InfoRow label="RM / Agent" value={policy.rmName} />
            </div>

            {/* Proposer Details */}
            <div className="space-y-6">
                <div>
                    <SectionHeading
                        icon={<User className="w-4 h-4" />}
                        title="Proposer Details"
                    />
                    <InfoRow label="Name" value={pd.name} />
                    <InfoRow label="Date of Birth" value={formatDate(pd.dob)} />
                    <InfoRow label="PAN" value={pd.pan} />
                    <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-4 py-2 border-b border-slate-100 dark:border-slate-700">
                        <span className="text-xs text-slate-500 dark:text-slate-400 sm:w-44 shrink-0">
                            Mobile
                        </span>
                        <span className="flex items-center gap-1.5 text-sm font-medium text-slate-800 dark:text-slate-200">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            {pd.mobile}
                        </span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-4 py-2 border-b border-slate-100 dark:border-slate-700">
                        <span className="text-xs text-slate-500 dark:text-slate-400 sm:w-44 shrink-0">
                            Email
                        </span>
                        <span className="flex items-center gap-1.5 text-sm font-medium text-slate-800 dark:text-slate-200">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                            {pd.email}
                        </span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-start gap-0.5 sm:gap-4 py-2">
                        <span className="text-xs text-slate-500 dark:text-slate-400 sm:w-44 shrink-0">
                            Address
                        </span>
                        <span className="flex items-start gap-1.5 text-sm font-medium text-slate-800 dark:text-slate-200">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                            {pd.address}, {pd.city}, {pd.state} – {pd.pincode}
                        </span>
                    </div>
                </div>

                {/* Nominee */}
                <div>
                    <SectionHeading
                        icon={<BadgeCheck className="w-4 h-4" />}
                        title="Nominee Details"
                    />
                    <InfoRow label="Name" value={nd.name} />
                    <InfoRow label="Relationship" value={nd.relationship} />
                    <InfoRow label="Date of Birth" value={formatDate(nd.dob)} />
                    <InfoRow label="Share %" value={`${nd.sharePercentage}%`} />
                    {nd.isMinor && <InfoRow label="Minor" value="Yes" />}
                    {nd.appointeeName && (
                        <InfoRow label="Appointee" value={nd.appointeeName} />
                    )}
                </div>
            </div>
        </div>
    )
}

// =============================================================================
// Tab: Members
// =============================================================================

const WAITING_PERIOD_BADGE: Record<string, string> = {
    COMPLETED:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    ACTIVE: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
}

const BMI_COLOR: Record<string, string> = {
    Normal: 'text-emerald-600 dark:text-emerald-400',
    Overweight: 'text-amber-600 dark:text-amber-400',
    Obese: 'text-red-600 dark:text-red-400',
    Underweight: 'text-blue-600 dark:text-blue-400',
}

const CHECKUP_BADGE: Record<string, string> = {
    Normal: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400',
    'Under Observation':
        'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400',
    'Requires Follow-up':
        'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400',
}

const MemberTagList: React.FC<{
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

const MemberDetailRow: React.FC<{
    label: string
    children: React.ReactNode
}> = ({ label, children }) => (
    <div className="flex justify-between items-start py-1.5">
        <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0 w-32">
            {label}
        </span>
        <div className="text-[11px] text-slate-600 dark:text-slate-300 text-right">
            {children}
        </div>
    </div>
)

const MemberExpandedPanel: React.FC<{
    m: IHealthInsuredMember
}> = ({ m }) => (
    <tr>
        <td
            colSpan={8}
            className="px-3 py-0 bg-slate-50/80 dark:bg-slate-800/40"
        >
            <div className="py-3 px-2 grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Vitals */}
                <div>
                    <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">
                        <Stethoscope className="w-3 h-3" />
                        Vitals & Physical
                    </p>
                    {m.height && (
                        <MemberDetailRow label="Height">
                            {m.height}
                        </MemberDetailRow>
                    )}
                    {m.weight && (
                        <MemberDetailRow label="Weight">
                            {m.weight}
                        </MemberDetailRow>
                    )}
                    {m.bloodGroup && (
                        <MemberDetailRow label="Blood Group">
                            {m.bloodGroup}
                        </MemberDetailRow>
                    )}
                    {m.bmi != null && (
                        <MemberDetailRow label="BMI">
                            <span
                                className={BMI_COLOR[m.bmiCategory ?? ''] ?? ''}
                            >
                                {m.bmi} ({m.bmiCategory})
                            </span>
                        </MemberDetailRow>
                    )}

                    {/* Lifestyle */}
                    <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5 mt-3">
                        <Wine className="w-3 h-3" />
                        Lifestyle
                    </p>
                    <div className="flex flex-wrap gap-1.5">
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
                            {m.tobaccoUse ? 'Tobacco' : 'No Tobacco'}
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
                            Alcohol: {m.alcoholConsumption ?? 'N/A'}
                        </span>
                    </div>
                </div>

                {/* Medical History */}
                <div>
                    <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">
                        <Heart className="w-3 h-3" />
                        Medical History
                    </p>
                    <MemberDetailRow label="PED / Conditions">
                        <MemberTagList
                            items={m.preExistingConditions ?? []}
                            color="amber"
                        />
                    </MemberDetailRow>
                    <MemberDetailRow label="Surgeries">
                        <MemberTagList items={m.surgeries ?? []} />
                    </MemberDetailRow>
                    <MemberDetailRow label="Allergies">
                        <MemberTagList items={m.allergies ?? []} color="red" />
                    </MemberDetailRow>

                    {(m.currentMedications?.length ?? 0) > 0 && (
                        <>
                            <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5 mt-3">
                                <Pill className="w-3 h-3" />
                                Current Medications
                            </p>
                            <MemberTagList
                                items={m.currentMedications ?? []}
                                color="blue"
                            />
                        </>
                    )}
                </div>

                {/* Family History + Checkup + Claims */}
                <div>
                    {(m.familyHistory?.length ?? 0) > 0 && (
                        <>
                            <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">
                                <Users className="w-3 h-3" />
                                Family Medical History
                            </p>
                            <div className="space-y-1 mb-3">
                                {m.familyHistory!.map((fh) => (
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
                        </>
                    )}

                    {m.lastHealthCheckup && (
                        <>
                            <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">
                                Last Health Checkup
                            </p>
                            <div className="flex items-center gap-2 mb-3">
                                <span className="text-[11px] text-slate-600 dark:text-slate-300">
                                    {formatDate(m.lastHealthCheckup)}
                                </span>
                                {m.healthCheckupStatus && (
                                    <span
                                        className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${CHECKUP_BADGE[m.healthCheckupStatus] ?? ''}`}
                                    >
                                        {m.healthCheckupStatus}
                                    </span>
                                )}
                            </div>
                        </>
                    )}

                    {(m.claimHistory?.length ?? 0) > 0 && (
                        <>
                            <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">
                                Claim History
                            </p>
                            {m.claimHistory!.map((c) => (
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
                        </>
                    )}
                </div>
            </div>
        </td>
    </tr>
)

const MemberRow: React.FC<{
    m: IHealthInsuredMember
}> = ({ m }) => {
    const [expanded, setExpanded] = useState(false)
    const hasPED = m.preExistingConditions && m.preExistingConditions.length > 0

    return (
        <>
            <tr
                className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors cursor-pointer"
                onClick={() => setExpanded(!expanded)}
            >
                <td className="py-3 px-3 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                        {expanded ? (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                            {m.name}
                        </span>
                        {hasPED && (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        )}
                    </div>
                </td>
                <td className="py-3 px-3">
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400">
                        {m.relationship}
                    </span>
                </td>
                <td className="py-3 px-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {formatDate(m.dob)}
                </td>
                <td className="py-3 px-3 text-slate-600 dark:text-slate-400">
                    {m.age}Y
                </td>
                <td className="py-3 px-3 text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                        <span>{m.gender}</span>
                        {m.bloodGroup && (
                            <span className="text-[10px] font-medium px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400">
                                {m.bloodGroup}
                            </span>
                        )}
                    </div>
                </td>
                <td className="py-3 px-3 whitespace-nowrap">
                    <div>
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                            {formatCurrency(m.sumInsured)}
                        </span>
                        {m.bmi != null && (
                            <span
                                className={`ml-2 text-[10px] font-medium ${BMI_COLOR[m.bmiCategory ?? ''] ?? ''}`}
                            >
                                BMI {m.bmi}
                            </span>
                        )}
                    </div>
                </td>
                <td className="py-3 px-3">
                    {hasPED ? (
                        m.preExistingConditions!.map((c) => (
                            <span
                                key={c}
                                className="inline-block bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 text-xs px-2 py-0.5 rounded-full mr-1"
                            >
                                {c}
                            </span>
                        ))
                    ) : (
                        <span className="text-slate-400 text-xs">None</span>
                    )}
                </td>
                <td className="py-3 px-3">
                    {m.waitingPeriodStatus ? (
                        <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${WAITING_PERIOD_BADGE[m.waitingPeriodStatus] ?? ''}`}
                        >
                            {m.waitingPeriodStatus}
                        </span>
                    ) : (
                        '—'
                    )}
                </td>
            </tr>
            {expanded && <MemberExpandedPanel m={m} />}
        </>
    )
}

const MembersTab: React.FC<{ policy: IHealthPolicy }> = ({ policy }) => (
    <div>
        <SectionHeading
            icon={<Users className="w-4 h-4" />}
            title={`Insured Members (${policy.insuredMembers.length})`}
        />
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            Click on a member row to view detailed health profile, medical
            history, and lifestyle information.
        </p>
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                        {[
                            'Name',
                            'Relationship',
                            'DOB',
                            'Age',
                            'Gender',
                            'Sum Insured',
                            'Pre-Existing',
                            'Waiting Period',
                        ].map((h) => (
                            <th
                                key={h}
                                className="text-left py-2 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide whitespace-nowrap"
                            >
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {policy.insuredMembers.map((m) => (
                        <MemberRow key={m.memberId} m={m} />
                    ))}
                </tbody>
            </table>
        </div>
    </div>
)

// =============================================================================
// Tab: Coverage
// =============================================================================

const COVER_CATEGORY_BADGE: Record<string, string> = {
    BASE: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    ADDON: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
    RIDER: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
}

const CoverageTab: React.FC<{ policy: IHealthPolicy }> = ({ policy }) => (
    <div>
        <SectionHeading
            icon={<Shield className="w-4 h-4" />}
            title={`Covers & Benefits (${policy.covers.length})`}
        />
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                        {[
                            'Code',
                            'Cover Name',
                            'Category',
                            'Coverage Limit',
                            'Waiting Period',
                            'Premium',
                            'Status',
                        ].map((h) => (
                            <th
                                key={h}
                                className="text-left py-2 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide whitespace-nowrap"
                            >
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {policy.covers.map((c) => (
                        <tr
                            key={c.code}
                            className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
                        >
                            <td className="py-3 px-3 text-xs text-slate-500 dark:text-slate-400 font-mono">
                                {c.code}
                            </td>
                            <td className="py-3 px-3 font-medium text-slate-800 dark:text-slate-200">
                                {c.name}
                            </td>
                            <td className="py-3 px-3">
                                <span
                                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${COVER_CATEGORY_BADGE[c.category] ?? ''}`}
                                >
                                    {c.category}
                                </span>
                            </td>
                            <td className="py-3 px-3 text-slate-600 dark:text-slate-400 max-w-xs">
                                {c.coverageLimit}
                            </td>
                            <td className="py-3 px-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                {c.waitingPeriod ?? '—'}
                            </td>
                            <td className="py-3 px-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                {c.premium > 0 ? (
                                    formatCurrency(c.premium)
                                ) : (
                                    <span className="text-slate-400 text-xs">
                                        Included
                                    </span>
                                )}
                            </td>
                            <td className="py-3 px-3">
                                <span
                                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${c.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'}`}
                                >
                                    {c.status}
                                </span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </div>
)

// =============================================================================
// Tab: Premium
// =============================================================================

const PremiumTab: React.FC<{ policy: IHealthPolicy }> = ({ policy }) => (
    <div className="space-y-8">
        {/* Breakdown */}
        <div>
            <SectionHeading
                icon={<IndianRupee className="w-4 h-4" />}
                title="Premium Breakdown"
            />
            <div className="max-w-2xl">
                {policy.premiumBreakdown.map((line, i) => (
                    <div
                        key={i}
                        className={`flex items-center justify-between py-2.5 border-b border-slate-100 dark:border-slate-700/50 last:border-0 ${
                            line.isTotal
                                ? 'font-bold text-slate-900 dark:text-slate-100 text-base border-t-2 border-slate-300 dark:border-slate-500 mt-1'
                                : line.isSubtotal
                                  ? 'font-semibold text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-700/30 px-3 rounded'
                                  : ''
                        }`}
                    >
                        <span
                            className={`text-sm ${line.isDiscount ? 'text-emerald-700 dark:text-emerald-400' : line.isTotal ? '' : 'text-slate-600 dark:text-slate-400'}`}
                        >
                            {line.label}
                        </span>
                        <span
                            className={`text-sm font-medium tabular-nums ${
                                line.isDiscount
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : line.isTotal
                                      ? 'text-primary-600 dark:text-primary-400 text-base font-bold'
                                      : 'text-slate-800 dark:text-slate-200'
                            }`}
                        >
                            {line.isDiscount && line.amount < 0 ? '– ' : ''}
                            {formatCurrency(Math.abs(line.amount))}
                        </span>
                    </div>
                ))}
            </div>
        </div>

        {/* Payment History */}
        <div>
            <SectionHeading
                icon={<CreditCard className="w-4 h-4" />}
                title="Payment History"
            />
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-700">
                            {[
                                'Date',
                                'Description',
                                'Debit (₹)',
                                'Credit (₹)',
                                'Balance (₹)',
                                'Ref No.',
                            ].map((h) => (
                                <th
                                    key={h}
                                    className="text-left py-2 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide whitespace-nowrap"
                                >
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {policy.paymentHistory.map((pay) => (
                            <tr
                                key={pay.id}
                                className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
                            >
                                <td className="py-3 px-3 whitespace-nowrap text-slate-600 dark:text-slate-400">
                                    {formatDate(pay.date)}
                                </td>
                                <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                                    {pay.description}
                                </td>
                                <td className="py-3 px-3 text-red-600 dark:text-red-400 font-medium tabular-nums whitespace-nowrap">
                                    {pay.debit > 0
                                        ? formatCurrency(pay.debit)
                                        : '—'}
                                </td>
                                <td className="py-3 px-3 text-emerald-600 dark:text-emerald-400 font-medium tabular-nums whitespace-nowrap">
                                    {pay.credit > 0
                                        ? formatCurrency(pay.credit)
                                        : '—'}
                                </td>
                                <td className="py-3 px-3 text-slate-800 dark:text-slate-200 font-semibold tabular-nums whitespace-nowrap">
                                    {formatCurrency(pay.balance)}
                                </td>
                                <td className="py-3 px-3 text-xs text-slate-500 dark:text-slate-400 font-mono">
                                    {pay.transactionRef ?? '—'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    </div>
)

// =============================================================================
// Tab: Claims
// =============================================================================

const CLAIM_STATUS_BADGE: Record<string, string> = {
    INTIMATED:
        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    DOCUMENTS_PENDING:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    UNDER_REVIEW:
        'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    PRE_AUTH_APPROVED:
        'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
    APPROVED:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    SETTLED:
        'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    REJECTED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    CLOSED: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
}

const ClaimsKPICard: React.FC<{
    label: string
    value: string
    sub?: string
    color?: string
}> = ({ label, value, sub, color = 'text-slate-800 dark:text-slate-200' }) => (
    <div className="bg-slate-50 dark:bg-slate-700/40 rounded-lg border border-slate-200 dark:border-slate-700 p-4">
        <p className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wide font-medium">
            {label}
        </p>
        <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
        {sub && (
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                {sub}
            </p>
        )}
    </div>
)

const ClaimsTab: React.FC<{
    policy: IHealthPolicy
    claimsKPI: IHealthClaimsKPI
}> = ({ policy, claimsKPI }) => (
    <div className="space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <ClaimsKPICard
                label="Total Claims"
                value={String(claimsKPI.totalClaims)}
            />
            <ClaimsKPICard
                label="Open Claims"
                value={String(claimsKPI.openClaims)}
                color={
                    claimsKPI.openClaims > 0
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                }
            />
            <ClaimsKPICard
                label="Pending Docs"
                value={String(claimsKPI.pendingDocuments)}
                color={
                    claimsKPI.pendingDocuments > 0
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-slate-800 dark:text-slate-200'
                }
            />
            <ClaimsKPICard
                label="Total Settled"
                value={formatCurrency(claimsKPI.totalSettledAmount)}
                color="text-emerald-600 dark:text-emerald-400"
            />
            <ClaimsKPICard
                label="Avg. Settlement"
                value={`${claimsKPI.avgSettlementDays} days`}
                sub="Turnaround time"
            />
            <ClaimsKPICard
                label="Claim Ratio"
                value={`${(claimsKPI.claimRatio * 100).toFixed(1)}%`}
                sub="Loss ratio"
            />
        </div>

        {/* Claims Table */}
        <div>
            <SectionHeading
                icon={<Activity className="w-4 h-4" />}
                title={`Claims (${policy.claims.length})`}
            />
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-700">
                            {[
                                'Claim No.',
                                'Type',
                                'Member',
                                'Hospital',
                                'Admission',
                                'Discharge',
                                'Claimed',
                                'Approved',
                                'Settled',
                                'Status',
                            ].map((h) => (
                                <th
                                    key={h}
                                    className="text-left py-2 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide whitespace-nowrap"
                                >
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {policy.claims.map((c) => (
                            <tr
                                key={c.claimId}
                                className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
                            >
                                <td className="py-3 px-3 font-mono text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                    {c.claimNumber}
                                </td>
                                <td className="py-3 px-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                    {c.claimType.replace(/_/g, ' ')}
                                </td>
                                <td className="py-3 px-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                    {c.memberName}
                                </td>
                                <td className="py-3 px-3 text-slate-600 dark:text-slate-400">
                                    {c.hospitalName}
                                </td>
                                <td className="py-3 px-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                    {formatDate(c.admissionDate)}
                                </td>
                                <td className="py-3 px-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                    {c.dischargeDate
                                        ? formatDate(c.dischargeDate)
                                        : '—'}
                                </td>
                                <td className="py-3 px-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap tabular-nums">
                                    {formatCurrency(c.claimAmount)}
                                </td>
                                <td className="py-3 px-3 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums">
                                    {c.approvedAmount > 0
                                        ? formatCurrency(c.approvedAmount)
                                        : '—'}
                                </td>
                                <td className="py-3 px-3 font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap tabular-nums">
                                    {c.settledAmount > 0
                                        ? formatCurrency(c.settledAmount)
                                        : '—'}
                                </td>
                                <td className="py-3 px-3">
                                    <span
                                        className={`text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${CLAIM_STATUS_BADGE[c.claimStatus] ?? ''}`}
                                    >
                                        {c.claimStatus.replace(/_/g, ' ')}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    </div>
)

// =============================================================================
// Tab: Endorsements
// =============================================================================

const ENDORSEMENT_STATUS_BADGE: Record<string, string> = {
    PENDING:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    IN_REVIEW:
        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    APPROVED:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    REJECTED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
}

const EndorsementsTab: React.FC<{
    policy: IHealthPolicy
    navigate: ReturnType<typeof useNavigate>
}> = ({ policy, navigate }) => {
    const totalAdditional = policy.endorsements.reduce(
        (s, e) => s + e.additionalPremium,
        0
    )
    const totalRefund = policy.endorsements.reduce(
        (s, e) => s + e.refundPremium,
        0
    )
    const netImpact = totalAdditional - totalRefund

    return (
        <div>
            <SectionHeading
                icon={<ClipboardList className="w-4 h-4" />}
                title={`Endorsements (${policy.endorsements.length})`}
            />

            {/* Premium Impact Summary */}
            {policy.endorsements.length > 0 && (
                <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="rounded-lg bg-rose-50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-800/30 px-4 py-3">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-rose-500 dark:text-rose-400 mb-0.5">
                            Total Additional
                        </p>
                        <p className="text-sm font-semibold text-rose-700 dark:text-rose-300 tabular-nums">
                            {totalAdditional > 0
                                ? `+${formatCurrency(totalAdditional)}`
                                : '—'}
                        </p>
                    </div>
                    <div className="rounded-lg bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-800/30 px-4 py-3">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-emerald-500 dark:text-emerald-400 mb-0.5">
                            Total Refund
                        </p>
                        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                            {totalRefund > 0
                                ? `-${formatCurrency(totalRefund)}`
                                : '—'}
                        </p>
                    </div>
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-700/30 border border-slate-200 dark:border-slate-600 px-4 py-3">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-0.5">
                            Net Impact
                        </p>
                        <p
                            className={`text-sm font-semibold tabular-nums ${netImpact > 0 ? 'text-rose-700 dark:text-rose-300' : netImpact < 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500'}`}
                        >
                            {formatCurrency(netImpact)}
                        </p>
                    </div>
                </div>
            )}

            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-700">
                            {[
                                'Endorsement No.',
                                'Type',
                                'Request Date',
                                'Effective Date',
                                'Description',
                                'Addl. Premium',
                                'Refund',
                                'Approved By',
                                'Status',
                                '',
                            ].map((h) => (
                                <th
                                    key={h || 'action'}
                                    className="text-left py-2 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide whitespace-nowrap"
                                >
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {policy.endorsements.map((e) => (
                            <tr
                                key={e.endorsementId}
                                onClick={() =>
                                    navigate(
                                        `/product/health-ins/endorsement/${e.endorsementId}`
                                    )
                                }
                                className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors cursor-pointer"
                            >
                                <td className="py-3 px-3 font-mono text-xs text-primary-600 dark:text-primary-400 whitespace-nowrap underline decoration-dotted">
                                    {e.endorsementNumber}
                                </td>
                                <td className="py-3 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                    {e.endorsementType.replace(/_/g, ' ')}
                                </td>
                                <td className="py-3 px-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                    {formatDate(e.requestDate)}
                                </td>
                                <td className="py-3 px-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                    {e.effectiveDate
                                        ? formatDate(e.effectiveDate)
                                        : '—'}
                                </td>
                                <td
                                    className="py-3 px-3 text-slate-600 dark:text-slate-400 max-w-xs truncate"
                                    title={e.description}
                                >
                                    {e.description}
                                </td>
                                <td className="py-3 px-3 font-medium whitespace-nowrap tabular-nums">
                                    {e.additionalPremium > 0 ? (
                                        <span className="text-red-600 dark:text-red-400">
                                            +
                                            {formatCurrency(
                                                e.additionalPremium
                                            )}
                                        </span>
                                    ) : (
                                        <span className="text-slate-400 text-xs">
                                            —
                                        </span>
                                    )}
                                </td>
                                <td className="py-3 px-3 font-medium whitespace-nowrap tabular-nums">
                                    {e.refundPremium > 0 ? (
                                        <span className="text-emerald-600 dark:text-emerald-400">
                                            -{formatCurrency(e.refundPremium)}
                                        </span>
                                    ) : (
                                        <span className="text-slate-400 text-xs">
                                            —
                                        </span>
                                    )}
                                </td>
                                <td className="py-3 px-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                    {e.approvedBy ?? '—'}
                                </td>
                                <td className="py-3 px-3">
                                    <span
                                        className={`text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${ENDORSEMENT_STATUS_BADGE[e.endorsementStatus] ?? ''}`}
                                    >
                                        {e.endorsementStatus}
                                    </span>
                                </td>
                                <td className="py-3 px-3">
                                    <Eye className="w-4 h-4 text-slate-400 group-hover:text-primary-500" />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

// =============================================================================
// Tab: Documents
// =============================================================================

const DOC_TYPE_BADGE: Record<string, string> = {
    POLICY: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    CLAIMS: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    KYC: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
    ENDORSEMENT:
        'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
    MEDICAL: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    OTHER: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
}

const DocumentsTab: React.FC<{ policy: IHealthPolicy }> = ({ policy }) => (
    <div>
        <SectionHeading
            icon={<Folder className="w-4 h-4" />}
            title={`Documents (${policy.documents.length})`}
        />
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                        {[
                            'Document Name',
                            'Type',
                            'Upload Date',
                            'Size',
                            'Action',
                        ].map((h) => (
                            <th
                                key={h}
                                className="text-left py-2 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide whitespace-nowrap"
                            >
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {policy.documents.map((doc) => (
                        <tr
                            key={doc.docId}
                            className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
                        >
                            <td className="py-3 px-3">
                                <div className="flex items-center gap-2">
                                    <FileCheck className="w-4 h-4 text-slate-400 shrink-0" />
                                    <span className="font-medium text-slate-800 dark:text-slate-200">
                                        {doc.docName}
                                    </span>
                                </div>
                            </td>
                            <td className="py-3 px-3">
                                <span
                                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${DOC_TYPE_BADGE[doc.docType] ?? DOC_TYPE_BADGE.OTHER}`}
                                >
                                    {doc.docType}
                                </span>
                            </td>
                            <td className="py-3 px-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                {formatDate(doc.uploadDate)}
                            </td>
                            <td className="py-3 px-3 text-slate-500 dark:text-slate-400 text-xs">
                                {doc.fileSize}
                            </td>
                            <td className="py-3 px-3">
                                <button
                                    type="button"
                                    className="flex items-center gap-1.5 text-xs text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 font-medium transition-colors"
                                    onClick={() => {
                                        /* download handler */
                                    }}
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    Download
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </div>
)

// =============================================================================
// Tab: Timeline
// =============================================================================

const TIMELINE_ICON_MAP: Record<IHealthTimelineEvent['type'], React.ReactNode> =
    {
        ISSUANCE: <FileText className="w-4 h-4" />,
        ENDORSEMENT: <ClipboardList className="w-4 h-4" />,
        CLAIM: <Building2 className="w-4 h-4" />,
        RENEWAL: <RefreshCw className="w-4 h-4" />,
        PREMIUM: <Landmark className="w-4 h-4" />,
        SERVICE: <HeartPulse className="w-4 h-4" />,
    }

const TIMELINE_ICON_COLOR: Record<IHealthTimelineEvent['type'], string> = {
    ISSUANCE:
        'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400',
    ENDORSEMENT:
        'bg-violet-100 text-violet-600 dark:bg-violet-900/40 dark:text-violet-400',
    CLAIM: 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400',
    RENEWAL: 'bg-teal-100 text-teal-600 dark:bg-teal-900/40 dark:text-teal-400',
    PREMIUM:
        'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400',
    SERVICE: 'bg-pink-100 text-pink-600 dark:bg-pink-900/40 dark:text-pink-400',
}

const STATUS_DOT: Record<string, string> = {
    COMPLETED: 'bg-emerald-500',
    IN_PROGRESS: 'bg-amber-500',
    PENDING: 'bg-slate-400',
}

const TimelineTab: React.FC<{ policy: IHealthPolicy }> = ({ policy }) => (
    <div>
        <SectionHeading
            icon={<Clock className="w-4 h-4" />}
            title={`Policy Timeline (${policy.timeline.length} events)`}
        />
        <div className="relative">
            {/* Vertical line */}
            <div className="absolute left-5 top-0 bottom-0 w-px bg-slate-200 dark:bg-slate-700" />

            <div className="space-y-0">
                {[...policy.timeline].reverse().map((event) => (
                    <div
                        key={event.id}
                        className="relative flex items-start gap-4 pb-6 last:pb-0"
                    >
                        {/* Icon */}
                        <div
                            className={`relative z-10 flex items-center justify-center w-10 h-10 rounded-full shrink-0 ${TIMELINE_ICON_COLOR[event.type]}`}
                        >
                            {TIMELINE_ICON_MAP[event.type]}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0 pt-1.5">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                                <p className="font-semibold text-sm text-slate-800 dark:text-slate-200">
                                    {event.title}
                                </p>
                                <span
                                    className={`w-2 h-2 rounded-full shrink-0 ${STATUS_DOT[event.status] ?? 'bg-slate-400'}`}
                                />
                                <span className="text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap">
                                    {formatDate(event.date)}
                                </span>
                            </div>
                            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                                {event.description}
                            </p>
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                                <span className="font-medium">
                                    {event.actor}
                                </span>
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    </div>
)

// =============================================================================
// Tab: Accounting
// =============================================================================

const AccountingTab: React.FC<{ policy: IHealthPolicy }> = ({ policy }) => {
    if (!policy.accountsentryids?.length) {
        return (
            <div className="flex flex-col items-center justify-center py-16">
                <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-3" />
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    No accounting entries posted yet
                </p>
            </div>
        )
    }
    return (
        <div>
            <SectionHeading
                icon={<BookOpen className="w-4 h-4" />}
                title={`Accounting Entries (${policy.accountsentryids.length} journals)`}
            />
            <AccountingEntriesTab
                entries={policy.accounting}
                accountsentryids={policy.accountsentryids}
            />
        </div>
    )
}

// =============================================================================
// Tab: Receipts
// =============================================================================

const RECEIPT_STATUS_BADGE: Record<string, string> = {
    SUBM: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
    ACPT: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    DEPS: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    RLSD: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    BNCD: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    CNCL: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
}

const RECEIPT_STATUS_LABEL: Record<string, string> = {
    SUBM: 'Submitted',
    ACPT: 'Accepted',
    DEPS: 'Deposited',
    RLSD: 'Realised',
    BNCD: 'Bounced',
    CNCL: 'Cancelled',
}

const PURPOSE_LABEL: Record<string, string> = {
    NWBS: 'New Business',
    RNWL: 'Renewal',
    ENDR: 'Endorsement',
    REFU: 'Refund',
}

const ReceiptsTab: React.FC<{ policy: IHealthPolicy }> = ({ policy }) => {
    const receipts = policy.receipts ?? []
    if (!receipts.length) {
        return (
            <div className="flex flex-col items-center justify-center py-16">
                <Receipt className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-3" />
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    No receipts recorded yet
                </p>
            </div>
        )
    }
    return (
        <div>
            <SectionHeading
                icon={<Receipt className="w-4 h-4" />}
                title={`Receipts (${receipts.length})`}
            />
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-700">
                            {[
                                'Receipt ID',
                                'Date',
                                'Purpose',
                                'Instrument',
                                'Payer',
                                'Received',
                                'Utilized',
                                'Balance',
                                'Status',
                            ].map((h) => (
                                <th
                                    key={h}
                                    className="text-left py-2 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide whitespace-nowrap"
                                >
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {receipts.map((r) => (
                            <tr
                                key={r.receiptid}
                                className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
                            >
                                <td className="py-3 px-3 font-mono text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                    {r.receiptid}
                                </td>
                                <td className="py-3 px-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                    {formatDate(r.effectivedate)}
                                </td>
                                <td className="py-3 px-3">
                                    <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400">
                                        {PURPOSE_LABEL[r.purpose] ?? r.purpose}
                                    </span>
                                </td>
                                <td className="py-3 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                    {r.instrument}
                                </td>
                                <td className="py-3 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                    {r.payername}
                                </td>
                                <td className="py-3 px-3 font-medium tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                    {formatCurrency(r.receivedamount)}
                                </td>
                                <td className="py-3 px-3 tabular-nums text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                                    {formatCurrency(r.utilizedamount)}
                                </td>
                                <td className="py-3 px-3 tabular-nums whitespace-nowrap">
                                    {r.balanceamount > 0 ? (
                                        <span className="text-amber-600 dark:text-amber-400 font-medium">
                                            {formatCurrency(r.balanceamount)}
                                        </span>
                                    ) : (
                                        <span className="text-slate-400 text-xs">
                                            —
                                        </span>
                                    )}
                                </td>
                                <td className="py-3 px-3">
                                    <span
                                        className={`text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${RECEIPT_STATUS_BADGE[r.receiptstatus] ?? ''}`}
                                    >
                                        {RECEIPT_STATUS_LABEL[
                                            r.receiptstatus
                                        ] ?? r.receiptstatus}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

// =============================================================================
// Tab: Payouts
// =============================================================================

const PAYOUT_STATUS_BADGE: Record<string, string> = {
    PENDING:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    APPROVED:
        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    PROCESSED:
        'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
    SETTLED:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    REJECTED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
}

const PayoutsTab: React.FC<{ policy: IHealthPolicy }> = ({ policy }) => {
    const payouts = policy.payouts ?? []
    if (!payouts.length) {
        return (
            <div className="flex flex-col items-center justify-center py-16">
                <ArrowUpRight className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-3" />
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    No payouts recorded yet
                </p>
            </div>
        )
    }
    return (
        <div>
            <SectionHeading
                icon={<ArrowUpRight className="w-4 h-4" />}
                title={`Payouts (${payouts.length})`}
            />
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-700">
                            {[
                                'Payout ID',
                                'Date',
                                'Source',
                                'Payee',
                                'Amount',
                                'Payment',
                                'Status',
                            ].map((h) => (
                                <th
                                    key={h}
                                    className="text-left py-2 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide whitespace-nowrap"
                                >
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {payouts.map((p) => (
                            <tr
                                key={p.payoutid}
                                className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
                            >
                                <td className="py-3 px-3 font-mono text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                    {p.payoutid}
                                </td>
                                <td className="py-3 px-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                    {formatDate(p.effectivedate)}
                                </td>
                                <td className="py-3 px-3 text-slate-700 dark:text-slate-300 max-w-xs truncate">
                                    {p.payoutsource}
                                </td>
                                <td className="py-3 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                    {p.payeename}
                                </td>
                                <td className="py-3 px-3 font-semibold tabular-nums text-red-600 dark:text-red-400 whitespace-nowrap">
                                    {formatCurrency(p.payoutamount)}
                                </td>
                                <td className="py-3 px-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                    {p.paymentstatus}
                                </td>
                                <td className="py-3 px-3">
                                    <span
                                        className={`text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${PAYOUT_STATUS_BADGE[p.approvalstatus] ?? ''}`}
                                    >
                                        {p.approvalstatus}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

// =============================================================================
// Main Component
// =============================================================================

export const HealthPolicyDetail = overridable('HealthPolicyDetail', () => {
    const { policyId } = useParams<{ policyId: string }>()
    const { t } = useTranslation()
    const navigate = useNavigate()

    const { policy, claimsKPI, isLoading, activeTab, setActiveTab } =
        useHealthPolicyDetail(policyId ?? '')

    const tabs: ITabConfig[] = useMemo(
        () => [
            {
                id: 'overview',
                label: t('health.policyDetail.tabs.overview', 'Overview'),
                icon: <FileText className="w-4 h-4" />,
            },
            {
                id: 'members',
                label: t('health.policyDetail.tabs.members', 'Members'),
                icon: <Users className="w-4 h-4" />,
            },
            {
                id: 'coverage',
                label: t('health.policyDetail.tabs.coverage', 'Coverage'),
                icon: <Shield className="w-4 h-4" />,
            },
            {
                id: 'premium',
                label: t('health.policyDetail.tabs.premium', 'Premium'),
                icon: <IndianRupee className="w-4 h-4" />,
            },
            {
                id: 'accounting',
                label: t('health.policyDetail.tabs.accounting', 'Accounting'),
                icon: <BookOpen className="w-4 h-4" />,
            },
            {
                id: 'receipts',
                label: t('health.policyDetail.tabs.receipts', 'Receipts'),
                icon: <Receipt className="w-4 h-4" />,
            },
            {
                id: 'payouts',
                label: t('health.policyDetail.tabs.payouts', 'Payouts'),
                icon: <ArrowUpRight className="w-4 h-4" />,
            },
            {
                id: 'claims',
                label: t('health.policyDetail.tabs.claims', 'Claims'),
                icon: <AlertCircle className="w-4 h-4" />,
            },
            {
                id: 'endorsements',
                label: t(
                    'health.policyDetail.tabs.endorsements',
                    'Endorsements'
                ),
                icon: <ClipboardList className="w-4 h-4" />,
            },
            {
                id: 'documents',
                label: t('health.policyDetail.tabs.documents', 'Documents'),
                icon: <Folder className="w-4 h-4" />,
            },
            {
                id: 'timeline',
                label: t('health.policyDetail.tabs.timeline', 'Timeline'),
                icon: <Clock className="w-4 h-4" />,
            },
        ],
        [t]
    )

    if (isLoading) return <PageLoader />

    if (!policyId) {
        return (
            <div className="p-6">
                <div className="flex flex-col items-center justify-center py-20">
                    <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t('health.policyDetail.noPolicyId', 'No Policy ID')}
                    </h3>
                </div>
            </div>
        )
    }

    const statusConfig =
        HEALTH_POLICY_STATUS_CONFIG[policy.policyStatus] ??
        HEALTH_POLICY_STATUS_CONFIG.PENDING_ISSUANCE

    return (
        <ErrorBoundary label="Health Policy Detail">
            <div className="flex flex-col min-h-full pb-24">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-4">
                        <IconButton
                            icon={<ArrowLeft />}
                            variant="ghost"
                            aria-label="Back to workspace"
                            onClick={() =>
                                navigate('/product/health-ins/workspace')
                            }
                            className="text-slate-600! dark:text-slate-400! hover:bg-slate-100! dark:hover:bg-slate-800!"
                        />
                        <div className="flex flex-col">
                            <div className="flex items-center gap-3">
                                <HeartPulse className="w-5 h-5 text-primary-500" />
                                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                                    {policy.policyNumber}
                                </h1>
                                <span
                                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${statusConfig.color}`}
                                >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {statusConfig.label}
                                </span>
                            </div>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                {policy.policyHolderName} — {policy.planName} —{' '}
                                {policy.insuredMembers.length} members
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{formatDate(policy.policyStartDate)}</span>
                        <span>→</span>
                        <span>{formatDate(policy.policyEndDate)}</span>
                    </div>
                </div>

                {/* Summary Cards */}
                <HealthSummaryCards policy={policy} claimsKPI={claimsKPI} />

                {/* Tabbed Content */}
                <div className="flex-1 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                    {/* Tab Bar */}
                    <div className="border-b border-slate-200 dark:border-slate-700 px-4 overflow-x-auto">
                        <div className="flex gap-1">
                            {tabs.map((tab) => (
                                <TabButton
                                    key={tab.id}
                                    tab={tab}
                                    isActive={activeTab === tab.id}
                                    onClick={() =>
                                        setActiveTab(
                                            tab.id as HealthPolicyDetailTab
                                        )
                                    }
                                />
                            ))}
                        </div>
                    </div>

                    {/* Tab Content */}
                    <div className="p-6">
                        {activeTab === 'overview' && (
                            <OverviewTab policy={policy} />
                        )}
                        {activeTab === 'members' && (
                            <MembersTab policy={policy} />
                        )}
                        {activeTab === 'coverage' && (
                            <CoverageTab policy={policy} />
                        )}
                        {activeTab === 'premium' && (
                            <PremiumTab policy={policy} />
                        )}
                        {activeTab === 'claims' && (
                            <ClaimsTab policy={policy} claimsKPI={claimsKPI} />
                        )}
                        {activeTab === 'endorsements' && (
                            <EndorsementsTab
                                policy={policy}
                                navigate={navigate}
                            />
                        )}
                        {activeTab === 'documents' && (
                            <DocumentsTab policy={policy} />
                        )}
                        {activeTab === 'timeline' && (
                            <TimelineTab policy={policy} />
                        )}
                        {activeTab === 'accounting' && (
                            <AccountingTab policy={policy} />
                        )}
                        {activeTab === 'receipts' && (
                            <ReceiptsTab policy={policy} />
                        )}
                        {activeTab === 'payouts' && (
                            <PayoutsTab policy={policy} />
                        )}
                    </div>
                </div>

                {/* Sticky Action Bar */}
                <div className="fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 shadow-lg">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
                        <div className="flex items-center justify-between gap-3">
                            <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                                {t(
                                    'health.policyDetail.policyActions',
                                    'Policy Actions'
                                )}
                            </p>
                            <div className="flex items-center gap-2 flex-wrap">
                                {policy.policyStatus === 'INFORCE' && (
                                    <Button
                                        size="sm"
                                        className="px-4! py-2! text-sm! font-medium! bg-blue-600! hover:bg-blue-700! dark:bg-blue-500! dark:hover:bg-blue-600! text-white!"
                                        onClick={() =>
                                            navigate(
                                                `/product/health-ins/endorsement/new/${policy.policyId}`
                                            )
                                        }
                                    >
                                        <ClipboardList className="w-4 h-4 inline mr-1.5" />
                                        {t(
                                            'health.policyDetail.endorse',
                                            'Endorse'
                                        )}
                                    </Button>
                                )}
                                {(policy.policyStatus === 'INFORCE' ||
                                    policy.policyStatus === 'EXPIRED') && (
                                    <Button
                                        size="sm"
                                        className="px-4! py-2! text-sm! font-medium! bg-violet-600! hover:bg-violet-700! dark:bg-violet-500! dark:hover:bg-violet-600! text-white!"
                                        onClick={() =>
                                            navigate(
                                                `/product/health-ins/renewal/${policy.policyId}`
                                            )
                                        }
                                    >
                                        <RefreshCw className="w-4 h-4 inline mr-1.5" />
                                        {t(
                                            'health.policyDetail.renew',
                                            'Renew'
                                        )}
                                    </Button>
                                )}
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="px-4! py-2! text-sm! font-medium! bg-slate-100! dark:bg-slate-700! text-slate-700! dark:text-slate-300! hover:bg-slate-200! dark:hover:bg-slate-600!"
                                >
                                    <Download className="w-4 h-4 inline mr-1.5" />
                                    {t(
                                        'health.policyDetail.downloadSchedule',
                                        'Download Schedule'
                                    )}
                                </Button>
                                {policy.policyStatus === 'INFORCE' && (
                                    <Button
                                        size="sm"
                                        className="px-4! py-2! text-sm! font-medium! bg-red-100! dark:bg-red-900/20! text-red-700! dark:text-red-400! hover:bg-red-200! dark:hover:bg-red-900/40!"
                                    >
                                        <XCircle className="w-4 h-4 inline mr-1.5" />
                                        {t(
                                            'health.policyDetail.cancel',
                                            'Cancel Policy'
                                        )}
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </ErrorBoundary>
    )
})
