/**
 * HealthEndorsementDetail
 * Detail view for a single health insurance endorsement — tabbed layout
 */
import React, { useMemo, useState } from 'react'
import {
    AlertTriangle,
    ArrowLeft,
    Calendar,
    CheckCircle2,
    FileText,
    Clock,
    User,
    IndianRupee,
    BookOpen,
    Printer,
    Receipt,
    ArrowUpRight,
    ClipboardList,
    Download,
    HeartPulse,
    Mail,
    MessageSquare,
    RefreshCw,
    Shield,
    XCircle,
} from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'

import { AccountingEntriesTab } from '@/components/shared/AccountingEntriesTab'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { Modal } from '@/components/ui/Modal'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

import {
    DEMO_HEALTH_ENDORSEMENTS,
    DEMO_ENDORSEMENT_POLICY,
} from './constants/endorsement.constants'
import type {
    HealthEndorsementStatus,
    IHealthEndorsementListItem,
} from '../types/health.types'

// ─── Types ───────────────────────────────────────────────────────────────────

type EndorsementDetailTab =
    | 'details'
    | 'changes'
    | 'documents'
    | 'accounting'
    | 'receipts'
    | 'payouts'
    | 'communications'

// ─── Helpers ─────────────────────────────────────────────────────────────────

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

const STATUS_BADGE: Record<HealthEndorsementStatus, string> = {
    PENDING:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    IN_REVIEW:
        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    APPROVED:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    REJECTED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
}

const ENDORSEMENT_TYPE_LABEL: Record<string, string> = {
    MEMBER_ADDITION: 'Member Addition',
    MEMBER_DELETION: 'Member Deletion',
    SUM_INSURED_ENHANCEMENT: 'Sum Insured Enhancement',
    SUM_INSURED_REDUCTION: 'Sum Insured Reduction',
    ROOM_CATEGORY_CHANGE: 'Room Category Change',
    PLAN_UPGRADE: 'Plan Upgrade',
    PLAN_DOWNGRADE: 'Plan Downgrade',
    ADDRESS_CHANGE: 'Address Change',
    NAME_CORRECTION: 'Name Correction',
    NOMINEE_CHANGE: 'Nominee Change',
    CONTACT_UPDATE: 'Contact Update',
    ZONE_CHANGE: 'Zone Change',
}

// ─── Info Row ────────────────────────────────────────────────────────────────

const InfoRow: React.FC<{
    label: string
    value: string | number | undefined | null
}> = ({ label, value }) => (
    <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-4 py-2.5 border-b border-slate-100 dark:border-slate-700/50 last:border-0">
        <span className="text-xs text-slate-500 dark:text-slate-400 sm:w-40 shrink-0 font-medium">
            {label}
        </span>
        <span className="text-sm text-slate-800 dark:text-slate-200">
            {value ?? '—'}
        </span>
    </div>
)

// ─── Tab: Details ────────────────────────────────────────────────────────────

const DetailsTab: React.FC<{ endorsement: IHealthEndorsementListItem }> = ({
    endorsement,
}) => (
    <div className="space-y-4">
        <InfoRow
            label="Type"
            value={ENDORSEMENT_TYPE_LABEL[endorsement.endorsementType]}
        />
        <InfoRow label="Policy No." value={endorsement.policyNumber} />
        <InfoRow label="Plan" value={endorsement.planName} />
        <InfoRow label="Description" value={endorsement.description} />
        <InfoRow label="Requested By" value={endorsement.requestedBy} />
        <InfoRow label="Approved By" value={endorsement.approvedBy} />
        <InfoRow
            label="Request Date"
            value={formatDate(endorsement.requestDate)}
        />
        <InfoRow
            label="Effective Date"
            value={
                endorsement.effectiveDate
                    ? formatDate(endorsement.effectiveDate)
                    : '—'
            }
        />
        <InfoRow
            label="Approved Date"
            value={
                endorsement.approvedDate
                    ? formatDate(endorsement.approvedDate)
                    : '—'
            }
        />
    </div>
)

// ─── Tab: Changes ────────────────────────────────────────────────────────────

const ChangesTab: React.FC<{ endorsement: IHealthEndorsementListItem }> = ({
    endorsement,
}) => {
    const changes = Object.entries(endorsement.changesSummary)
    if (changes.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <RefreshCw className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-2" />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    No changes recorded
                </p>
            </div>
        )
    }
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                        <th className="text-left py-2 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                            Field
                        </th>
                        <th className="text-left py-2 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                            From
                        </th>
                        <th className="text-left py-2 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                            To
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {changes.map(([field, change]) => (
                        <tr
                            key={field}
                            className="border-b border-slate-100 dark:border-slate-700/50 last:border-0"
                        >
                            <td className="py-2.5 px-3 font-medium text-slate-700 dark:text-slate-300">
                                {field}
                            </td>
                            <td className="py-2.5 px-3 text-red-600 dark:text-red-400 line-through">
                                {change.from}
                            </td>
                            <td className="py-2.5 px-3 text-emerald-600 dark:text-emerald-400 font-medium">
                                {change.to}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

// ─── Tab: Documents ──────────────────────────────────────────────────────────

const DocumentsTab: React.FC<{ endorsement: IHealthEndorsementListItem }> = ({
    endorsement,
}) => {
    if (endorsement.documents.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-2" />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    No documents attached
                </p>
            </div>
        )
    }
    return (
        <div className="space-y-2">
            {endorsement.documents.map((doc) => (
                <div
                    key={doc.docId}
                    className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-slate-50 dark:bg-slate-700/30"
                >
                    <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-slate-400" />
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {doc.docName}
                        </span>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        {doc.fileSize} • {formatDate(doc.uploadDate)}
                    </span>
                </div>
            ))}
        </div>
    )
}

// ─── Tab: Accounting ─────────────────────────────────────────────────────────

const EndorsementAccountingTab: React.FC<{
    endorsement: IHealthEndorsementListItem
}> = ({ endorsement }) => {
    if (
        !endorsement.accountsentryids ||
        endorsement.accountsentryids.length === 0
    ) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-2" />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    No accounting entries
                </p>
            </div>
        )
    }
    return (
        <AccountingEntriesTab
            entries={endorsement.accounting}
            accountsentryids={endorsement.accountsentryids}
        />
    )
}

// ─── Tab: Receipts ───────────────────────────────────────────────────────────

const ReceiptsTab: React.FC<{ endorsement: IHealthEndorsementListItem }> = ({
    endorsement,
}) => {
    if (!endorsement.receipts || endorsement.receipts.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <Receipt className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-2" />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    No receipts recorded
                </p>
            </div>
        )
    }
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                        {[
                            'Receipt ID',
                            'Date',
                            'Instrument',
                            'Payer',
                            'Amount',
                            'Status',
                        ].map((h) => (
                            <th
                                key={h}
                                className="text-left py-2 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase"
                            >
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {endorsement.receipts.map((r) => (
                        <tr
                            key={r.receiptid}
                            className="border-b border-slate-100 dark:border-slate-700/50"
                        >
                            <td className="py-2.5 px-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                                {r.receiptid}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">
                                {formatDate(r.effectivedate)}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                                {r.instrument}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                                {r.payername}
                            </td>
                            <td className="py-2.5 px-3 font-medium tabular-nums text-slate-800 dark:text-slate-200">
                                {formatCurrency(r.receivedamount)}
                            </td>
                            <td className="py-2.5 px-3">
                                <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                                    {r.receiptstatus === 'RLSD'
                                        ? 'Realised'
                                        : r.receiptstatus}
                                </span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

// ─── Tab: Payouts ────────────────────────────────────────────────────────────

const PayoutsTab: React.FC<{ endorsement: IHealthEndorsementListItem }> = ({
    endorsement,
}) => {
    if (!endorsement.payouts || endorsement.payouts.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <ArrowUpRight className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-2" />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    No payouts recorded
                </p>
            </div>
        )
    }
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                        {[
                            'Payout ID',
                            'Date',
                            'Payee',
                            'Source',
                            'Amount',
                            'Status',
                        ].map((h) => (
                            <th
                                key={h}
                                className="text-left py-2 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase"
                            >
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {endorsement.payouts.map((p) => (
                        <tr
                            key={p.payoutid}
                            className="border-b border-slate-100 dark:border-slate-700/50"
                        >
                            <td className="py-2.5 px-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                                {p.payoutid}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">
                                {formatDate(p.effectivedate)}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                                {p.payeename}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                                {p.payoutsource}
                            </td>
                            <td className="py-2.5 px-3 font-semibold tabular-nums text-red-600 dark:text-red-400">
                                {formatCurrency(p.payoutamount)}
                            </td>
                            <td className="py-2.5 px-3">
                                <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                                    {p.approvalstatus}
                                </span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

// ─── Status Stepper ─────────────────────────────────────────────────────────

const WORKFLOW_STEPS = ['Submitted', 'Under Review', 'Approved'] as const
const WORKFLOW_STEPS_REJECTED = [
    'Submitted',
    'Under Review',
    'Rejected',
] as const

function getStepIndex(status: HealthEndorsementStatus): number {
    switch (status) {
        case 'PENDING':
            return 0
        case 'IN_REVIEW':
            return 1
        case 'APPROVED':
            return 2
        case 'REJECTED':
            return 2
    }
}

const StatusStepper: React.FC<{ status: HealthEndorsementStatus }> = ({
    status,
}) => {
    const steps =
        status === 'REJECTED' ? WORKFLOW_STEPS_REJECTED : WORKFLOW_STEPS
    const currentStep = getStepIndex(status)
    const isRejected = status === 'REJECTED'

    return (
        <div className="flex items-center gap-0 w-full">
            {steps.map((step, i) => {
                const isDone = i < currentStep
                const isCurrent = i === currentStep
                const isLast = i === steps.length - 1
                const isRejectStep = isRejected && isCurrent

                return (
                    <React.Fragment key={step}>
                        <div className="flex flex-col items-center gap-1">
                            <div
                                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold ${
                                    isDone
                                        ? 'bg-emerald-500 text-white'
                                        : isCurrent
                                          ? isRejectStep
                                              ? 'bg-red-500 text-white'
                                              : 'bg-primary-500 text-white ring-4 ring-primary-100 dark:ring-primary-900/30'
                                          : 'bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-500'
                                }`}
                            >
                                {isDone ? '✓' : i + 1}
                            </div>
                            <span
                                className={`text-[10px] font-medium whitespace-nowrap ${
                                    isDone
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : isCurrent
                                          ? isRejectStep
                                              ? 'text-red-600 dark:text-red-400'
                                              : 'text-primary-600 dark:text-primary-400'
                                          : 'text-slate-400 dark:text-slate-500'
                                }`}
                            >
                                {step}
                            </span>
                        </div>
                        {!isLast && (
                            <div
                                className={`flex-1 h-0.5 mx-1 mt-[-16px] ${isDone ? 'bg-emerald-400' : 'bg-slate-200 dark:bg-slate-700'}`}
                            />
                        )}
                    </React.Fragment>
                )
            })}
        </div>
    )
}

// ─── SLA Helper ─────────────────────────────────────────────────────────────

function getSlaInfo(
    endorsement: IHealthEndorsementListItem
): { text: string; variant: 'ok' | 'warning' | 'breach' } | null {
    if (
        endorsement.endorsementStatus === 'APPROVED' ||
        endorsement.endorsementStatus === 'REJECTED'
    )
        return null
    const daysSinceRequest = Math.floor(
        (Date.now() - new Date(endorsement.requestDate).getTime()) / 86400000
    )
    const slaLimit = 5
    if (daysSinceRequest <= 3)
        return {
            text: `Day ${daysSinceRequest} of ${slaLimit} — Within SLA`,
            variant: 'ok',
        }
    if (daysSinceRequest <= slaLimit)
        return {
            text: `Day ${daysSinceRequest} of ${slaLimit} — Approaching SLA`,
            variant: 'warning',
        }
    return {
        text: `Day ${daysSinceRequest} of ${slaLimit} — SLA Breached`,
        variant: 'breach',
    }
}

const SLA_BADGE: Record<string, string> = {
    ok: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    warning:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    breach: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
}

// ─── Communications Tab ─────────────────────────────────────────────────────

interface ICommunicationEntry {
    id: string
    type: 'EMAIL' | 'SMS' | 'SYSTEM'
    title: string
    recipient: string
    date: string
    status: 'SENT' | 'DELIVERED' | 'FAILED'
}

function getDemoCommunications(
    endorsement: IHealthEndorsementListItem
): ICommunicationEntry[] {
    const items: ICommunicationEntry[] = [
        {
            id: 'COM-001',
            type: 'EMAIL',
            title: 'Endorsement Request Acknowledgement',
            recipient: DEMO_ENDORSEMENT_POLICY.email,
            date: endorsement.requestDate,
            status: 'DELIVERED',
        },
        {
            id: 'COM-002',
            type: 'SMS',
            title: 'Request received — Ref ' + endorsement.endorsementNumber,
            recipient: DEMO_ENDORSEMENT_POLICY.contactNumber,
            date: endorsement.requestDate,
            status: 'DELIVERED',
        },
    ]
    if (endorsement.endorsementStatus === 'APPROVED') {
        items.push(
            {
                id: 'COM-003',
                type: 'EMAIL',
                title: 'Endorsement Approved — Updated Schedule Attached',
                recipient: DEMO_ENDORSEMENT_POLICY.email,
                date: endorsement.approvedDate ?? endorsement.requestDate,
                status: 'DELIVERED',
            },
            {
                id: 'COM-004',
                type: 'SMS',
                title:
                    'Endorsement ' +
                    endorsement.endorsementNumber +
                    ' approved',
                recipient: DEMO_ENDORSEMENT_POLICY.contactNumber,
                date: endorsement.approvedDate ?? endorsement.requestDate,
                status: 'DELIVERED',
            }
        )
    }
    if (endorsement.endorsementStatus === 'REJECTED') {
        items.push({
            id: 'COM-003',
            type: 'EMAIL',
            title: 'Endorsement Rejected — Reason Provided',
            recipient: DEMO_ENDORSEMENT_POLICY.email,
            date: endorsement.approvedDate ?? endorsement.requestDate,
            status: 'DELIVERED',
        })
    }
    return items
}

const COMM_ICON: Record<string, React.ElementType> = {
    EMAIL: Mail,
    SMS: MessageSquare,
    SYSTEM: Shield,
}
const COMM_STATUS_BADGE: Record<string, string> = {
    SENT: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    DELIVERED:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    FAILED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
}

const CommunicationsTab: React.FC<{
    endorsement: IHealthEndorsementListItem
}> = ({ endorsement }) => {
    const comms = getDemoCommunications(endorsement)
    return (
        <div className="space-y-2">
            {comms.map((c) => {
                const Icon = COMM_ICON[c.type] ?? Mail
                return (
                    <div
                        key={c.id}
                        className="flex items-center gap-3 py-2.5 px-3 rounded-lg bg-slate-50 dark:bg-slate-700/30"
                    >
                        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                            <Icon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
                                {c.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {c.type === 'EMAIL' ? 'To: ' : 'To: '}
                                {c.recipient} • {formatDate(c.date)}
                            </p>
                        </div>
                        <span
                            className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${COMM_STATUS_BADGE[c.status]}`}
                        >
                            {c.status}
                        </span>
                    </div>
                )
            })}
        </div>
    )
}

// ─── Policy Context Card ────────────────────────────────────────────────────

const formatCurrencyShort = (n: number) => `₹${(n / 100000).toFixed(0)}L`

const PolicyContextCard: React.FC = () => (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 bg-emerald-50 dark:bg-emerald-900/20 border-b border-emerald-100 dark:border-emerald-800/50">
            <HeartPulse className="w-4 h-4 text-emerald-500 dark:text-emerald-400 flex-shrink-0" />
            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-200 tracking-wide">
                {DEMO_ENDORSEMENT_POLICY.policyNumber}
            </span>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 p-3">
            <div>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    Policyholder
                </p>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                    {DEMO_ENDORSEMENT_POLICY.policyHolderName}
                </p>
            </div>
            <div>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    Plan
                </p>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                    {DEMO_ENDORSEMENT_POLICY.planName}
                </p>
            </div>
            <div>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    Sum Insured
                </p>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                    {formatCurrencyShort(DEMO_ENDORSEMENT_POLICY.sumInsured)}
                </p>
            </div>
            <div>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    Members
                </p>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                    {DEMO_ENDORSEMENT_POLICY.members}
                </p>
            </div>
        </div>
    </div>
)

// ─── Main Component ──────────────────────────────────────────────────────────

export const HealthEndorsementDetail = overridable(
    'HealthEndorsementDetail',
    () => {
        const { t } = useTranslation()
        const navigate = useNavigate()
        const { endorsementId } = useParams<{ endorsementId: string }>()
        const [activeTab, setActiveTab] =
            useState<EndorsementDetailTab>('details')
        const [showApproveModal, setShowApproveModal] = useState(false)
        const [showRejectModal, setShowRejectModal] = useState(false)
        const [rejectReason, setRejectReason] = useState('')

        const endorsement = useMemo(
            () =>
                DEMO_HEALTH_ENDORSEMENTS.find(
                    (e) => e.endorsementId === endorsementId
                ),
            [endorsementId]
        )

        if (!endorsement) {
            return (
                <div className="min-h-screen bg-gray-50 dark:bg-slate-900 flex items-center justify-center">
                    <div className="text-center">
                        <p className="text-lg font-semibold text-slate-700 dark:text-slate-300">
                            Endorsement not found
                        </p>
                        <button
                            type="button"
                            onClick={() =>
                                navigate('/product/health-ins/endorsements')
                            }
                            className="mt-4 text-sm text-primary-600 dark:text-primary-400 hover:underline"
                        >
                            Back to Endorsements
                        </button>
                    </div>
                </div>
            )
        }

        const tabs: {
            id: EndorsementDetailTab
            label: string
            icon: React.ElementType
            count?: number
        }[] = [
            {
                id: 'details',
                label: t('health.endorsement.tabs.details', 'Details'),
                icon: ClipboardList,
            },
            {
                id: 'changes',
                label: t('health.endorsement.tabs.changes', 'Changes'),
                icon: RefreshCw,
                count: Object.keys(endorsement.changesSummary).length,
            },
            {
                id: 'accounting',
                label: t('health.endorsement.tabs.accounting', 'Accounting'),
                icon: BookOpen,
                count: endorsement.accountsentryids?.length ?? 0,
            },
            {
                id: 'receipts',
                label: t('health.endorsement.tabs.receipts', 'Receipts'),
                icon: Receipt,
                count: endorsement.receipts?.length ?? 0,
            },
            {
                id: 'payouts',
                label: t('health.endorsement.tabs.payouts', 'Payouts'),
                icon: ArrowUpRight,
                count: endorsement.payouts?.length ?? 0,
            },
            {
                id: 'documents',
                label: t('health.endorsement.tabs.documents', 'Documents'),
                icon: FileText,
                count: endorsement.documents.length,
            },
            {
                id: 'communications',
                label: t(
                    'health.endorsement.tabs.communications',
                    'Communications'
                ),
                icon: Mail,
                count: getDemoCommunications(endorsement).length,
            },
        ]

        const slaInfo = getSlaInfo(endorsement)

        return (
            <ErrorBoundary label="Health Endorsement Detail">
                <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                    {/* Back button */}
                    <button
                        type="button"
                        onClick={() =>
                            navigate('/product/health-ins/endorsements')
                        }
                        className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 mb-4 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        {t(
                            'health.endorsement.backToList',
                            'Back to Endorsements'
                        )}
                    </button>

                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                        <div>
                            <div className="flex items-center gap-3">
                                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                                    {endorsement.endorsementNumber}
                                </h1>
                                <span
                                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${STATUS_BADGE[endorsement.endorsementStatus]}`}
                                >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {endorsement.endorsementStatus.replace(
                                        /_/g,
                                        ' '
                                    )}
                                </span>
                            </div>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                {ENDORSEMENT_TYPE_LABEL[
                                    endorsement.endorsementType
                                ] ?? endorsement.endorsementType}{' '}
                                —{' '}
                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            `/product/health-ins/policy-detail/HLT001`
                                        )
                                    }
                                    className="text-primary-600 dark:text-primary-400 hover:underline"
                                >
                                    {endorsement.policyNumber}
                                </button>{' '}
                                • {endorsement.policyHolderName}
                            </p>
                        </div>
                        {/* Action buttons for pending/in-review endorsements */}
                        {(endorsement.endorsementStatus === 'PENDING' ||
                            endorsement.endorsementStatus === 'IN_REVIEW') && (
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                                    title="Print endorsement"
                                >
                                    <Printer className="w-4 h-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowApproveModal(true)}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition-colors"
                                >
                                    <CheckCircle2 className="w-4 h-4" />
                                    {t('health.endorsement.approve', 'Approve')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowRejectModal(true)}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-100 hover:bg-red-200 dark:bg-red-900/20 dark:hover:bg-red-900/40 text-red-700 dark:text-red-400 text-sm font-medium transition-colors"
                                >
                                    <XCircle className="w-4 h-4" />
                                    {t('health.endorsement.reject', 'Reject')}
                                </button>
                            </div>
                        )}
                        {/* Print button for approved/rejected */}
                        {(endorsement.endorsementStatus === 'APPROVED' ||
                            endorsement.endorsementStatus === 'REJECTED') && (
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                                title="Print endorsement"
                            >
                                <Printer className="w-4 h-4" />
                                Print
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Left: Tabs */}
                        <div className="lg:col-span-2 space-y-0">
                            {/* Tab bar */}
                            <div className="bg-white dark:bg-slate-800 rounded-t-xl border border-b-0 border-slate-200 dark:border-slate-700 overflow-x-auto">
                                <div className="flex min-w-max">
                                    {tabs.map((tab) => {
                                        const isActive = activeTab === tab.id
                                        const Icon = tab.icon
                                        return (
                                            <button
                                                key={tab.id}
                                                type="button"
                                                onClick={() =>
                                                    setActiveTab(tab.id)
                                                }
                                                className={`
                                                    flex items-center gap-1.5 px-4 py-3 text-sm font-medium whitespace-nowrap
                                                    border-b-2 transition-colors
                                                    ${
                                                        isActive
                                                            ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                                            : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                                                    }
                                                `}
                                            >
                                                <Icon className="w-4 h-4" />
                                                {tab.label}
                                                {tab.count != null &&
                                                    tab.count > 0 && (
                                                        <span
                                                            className={`ml-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                                                                isActive
                                                                    ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400'
                                                                    : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                                                            }`}
                                                        >
                                                            {tab.count}
                                                        </span>
                                                    )}
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>

                            {/* Tab content */}
                            <div className="bg-white dark:bg-slate-800 rounded-b-xl border border-t-0 border-slate-200 dark:border-slate-700 p-5">
                                {activeTab === 'details' && (
                                    <DetailsTab endorsement={endorsement} />
                                )}
                                {activeTab === 'changes' && (
                                    <ChangesTab endorsement={endorsement} />
                                )}
                                {activeTab === 'documents' && (
                                    <DocumentsTab endorsement={endorsement} />
                                )}
                                {activeTab === 'accounting' && (
                                    <EndorsementAccountingTab
                                        endorsement={endorsement}
                                    />
                                )}
                                {activeTab === 'receipts' && (
                                    <ReceiptsTab endorsement={endorsement} />
                                )}
                                {activeTab === 'payouts' && (
                                    <PayoutsTab endorsement={endorsement} />
                                )}
                                {activeTab === 'communications' && (
                                    <CommunicationsTab
                                        endorsement={endorsement}
                                    />
                                )}
                            </div>
                        </div>

                        {/* Right sidebar */}
                        <div className="space-y-6">
                            {/* Status Stepper */}
                            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
                                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2 mb-4">
                                    <Shield className="w-4 h-4 text-primary-500" />
                                    Workflow Status
                                </h3>
                                <StatusStepper
                                    status={endorsement.endorsementStatus}
                                />
                                {slaInfo && (
                                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/50">
                                        <span
                                            className={`inline-flex items-center gap-1.5 text-[10px] font-medium px-2.5 py-1 rounded-full ${SLA_BADGE[slaInfo.variant]}`}
                                        >
                                            <Clock className="w-3 h-3" />
                                            {slaInfo.text}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Policy Context */}
                            <PolicyContextCard />

                            {/* Premium Impact */}
                            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
                                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2 mb-3">
                                    <IndianRupee className="w-4 h-4 text-primary-500" />
                                    Premium Impact
                                </h3>
                                <div className="space-y-3">
                                    <div className="flex justify-between items-center">
                                        <span
                                            className="text-sm text-slate-600 dark:text-slate-400"
                                            title="Extra premium to be collected from the policyholder for increased coverage"
                                        >
                                            Additional Premium
                                        </span>
                                        <span
                                            className={`text-sm font-semibold ${endorsement.additionalPremium > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-400'}`}
                                        >
                                            {endorsement.additionalPremium > 0
                                                ? `+${formatCurrency(endorsement.additionalPremium)}`
                                                : '—'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span
                                            className="text-sm text-slate-600 dark:text-slate-400"
                                            title="Pro-rata premium refund for reduced coverage for the remaining policy period"
                                        >
                                            Refund
                                        </span>
                                        <span
                                            className={`text-sm font-semibold ${endorsement.refundPremium > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}
                                        >
                                            {endorsement.refundPremium > 0
                                                ? `-${formatCurrency(endorsement.refundPremium)}`
                                                : '—'}
                                        </span>
                                    </div>
                                    <div className="border-t border-slate-200 dark:border-slate-700 pt-3 flex justify-between items-center">
                                        <span
                                            className="text-sm font-semibold text-slate-700 dark:text-slate-300"
                                            title="Net premium adjustment = Additional Premium minus Refund"
                                        >
                                            Net Impact
                                        </span>
                                        <span className="text-base font-bold text-primary-600 dark:text-primary-400">
                                            {formatCurrency(
                                                endorsement.additionalPremium -
                                                    endorsement.refundPremium
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Timeline */}
                            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
                                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2 mb-3">
                                    <Clock className="w-4 h-4 text-primary-500" />
                                    Timeline
                                </h3>
                                <div className="relative">
                                    <div className="absolute left-3 top-0 bottom-0 w-px bg-slate-200 dark:bg-slate-700" />
                                    <div className="space-y-4">
                                        {endorsement.timeline.map((event) => (
                                            <div
                                                key={event.id}
                                                className="relative flex items-start gap-3 pl-8"
                                            >
                                                <div className="absolute left-1.5 top-1.5 w-3 h-3 rounded-full bg-primary-500 border-2 border-white dark:border-slate-800 z-10" />
                                                <div className="flex-1">
                                                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                        {event.title}
                                                    </p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                        {event.description}
                                                    </p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <Calendar className="w-3 h-3 text-slate-400" />
                                                        <span className="text-xs text-slate-400">
                                                            {formatDate(
                                                                event.date
                                                            )}
                                                        </span>
                                                        <User className="w-3 h-3 text-slate-400 ml-2" />
                                                        <span className="text-xs text-slate-400">
                                                            {event.actor}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Download Endorsement Schedule */}
                            <button
                                type="button"
                                onClick={() =>
                                    toast.success(
                                        'Endorsement schedule downloaded'
                                    )
                                }
                                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                            >
                                <Download className="w-4 h-4" />
                                Download Endorsement Schedule
                            </button>
                        </div>
                    </div>
                    {/* Approve Confirmation Modal */}
                    <Modal
                        isOpen={showApproveModal}
                        onClose={() => setShowApproveModal(false)}
                        title="Confirm Approval"
                        size="sm"
                        footer={
                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowApproveModal(false)}
                                    className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowApproveModal(false)
                                        toast.success(
                                            `Endorsement ${endorsement.endorsementNumber} approved successfully`
                                        )
                                    }}
                                    className="px-4 py-2 text-sm font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                                >
                                    Confirm Approval
                                </button>
                            </div>
                        }
                    >
                        <div className="space-y-3">
                            <div className="flex items-start gap-3 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/40">
                                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
                                        Approve this endorsement?
                                    </p>
                                    <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                                        This will update the policy with the
                                        requested changes
                                        {endorsement.additionalPremium > 0 &&
                                            ` and collect additional premium of ${formatCurrency(endorsement.additionalPremium)}`}
                                        {endorsement.refundPremium > 0 &&
                                            ` and initiate refund of ${formatCurrency(endorsement.refundPremium)}`}
                                        .
                                    </p>
                                </div>
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                                <p>
                                    <strong>Endorsement:</strong>{' '}
                                    {endorsement.endorsementNumber}
                                </p>
                                <p>
                                    <strong>Type:</strong>{' '}
                                    {ENDORSEMENT_TYPE_LABEL[
                                        endorsement.endorsementType
                                    ] ?? endorsement.endorsementType}
                                </p>
                                <p>
                                    <strong>Policy:</strong>{' '}
                                    {endorsement.policyNumber}
                                </p>
                            </div>
                        </div>
                    </Modal>

                    {/* Reject Confirmation Modal */}
                    <Modal
                        isOpen={showRejectModal}
                        onClose={() => {
                            setShowRejectModal(false)
                            setRejectReason('')
                        }}
                        title="Reject Endorsement"
                        size="sm"
                        footer={
                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowRejectModal(false)
                                        setRejectReason('')
                                    }}
                                    className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={rejectReason.trim().length < 5}
                                    onClick={() => {
                                        setShowRejectModal(false)
                                        toast.error(
                                            `Endorsement ${endorsement.endorsementNumber} rejected`
                                        )
                                        setRejectReason('')
                                    }}
                                    className="px-4 py-2 text-sm font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Confirm Rejection
                                </button>
                            </div>
                        }
                    >
                        <div className="space-y-3">
                            <div className="flex items-start gap-3 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40">
                                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-sm font-medium text-red-800 dark:text-red-200">
                                        Reject this endorsement?
                                    </p>
                                    <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                                        The policyholder will be notified of the
                                        rejection reason.
                                    </p>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                                    Rejection Reason{' '}
                                    <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    value={rejectReason}
                                    onChange={(e) =>
                                        setRejectReason(e.target.value)
                                    }
                                    placeholder="Enter the reason for rejecting this endorsement..."
                                    rows={3}
                                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500 transition-colors resize-none"
                                />
                                {rejectReason.trim().length > 0 &&
                                    rejectReason.trim().length < 5 && (
                                        <p className="text-[11px] text-red-500 mt-1">
                                            Minimum 5 characters required
                                        </p>
                                    )}
                            </div>
                        </div>
                    </Modal>
                </div>
            </ErrorBoundary>
        )
    }
)
