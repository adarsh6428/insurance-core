/**
 * ClaimDetailPage
 * Tabbed detail view for a single RI claim.
 * Tabs: Overview, Cover Details, RI Recovery, Payments, Reserves, Reserve Movements
 */
import { useState, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
    ShieldAlert,
    Shield,
    BarChart2,
    Users,
    Wallet,
    Activity,
    Layers,
    CheckCircle2,
    ChevronRight,
    Info,
    FileText,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { getMasterKeywordValues } from '@/services/masterDataService'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { useGoBack } from '@/hooks'
import { Tabs, TabPanel } from '@/components/ui/Tabs'
import { SlidePanel } from '@/components/ui/SlidePanel'

import { RiPageHeader } from '../shared'
import { useCoverageNames } from '../../hooks/useCoverageNames'
import type { ClaimDetail } from './ClaimsEnquiryPage'

// ─── Route state ──────────────────────────────────────────────────────────────

interface ClaimDetailRouteState {
    claim?: ClaimDetail
    policyid?: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (val?: number | null, decimals = 2): string => {
    if (val == null) return '—'
    return new Intl.NumberFormat('en-IN', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    }).format(val)
}

const fmtPct = (val?: number | null): string =>
    val == null ? '—' : `${(val * 100).toFixed(2)}%`

// ─── Badges ───────────────────────────────────────────────────────────────────

const claimStatusColors: Record<string, string> = {
    OPEN: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
    REGISTERED:
        'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
    APPROVED:
        'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300',
    CLOSED: 'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400',
    CLSD: 'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400',
    REJECTED: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300',
    PENDING:
        'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
    SETTLED:
        'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300',
    IN_PROGRESS:
        'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
}

// Backend claim statuses that represent an "Open" claim
const OPEN_CLAIM_STATUSES = new Set(['RGST', 'ASMT', 'INVS'])

function StatusBadge({
    status,
    getLabel,
}: {
    status: string | null
    getLabel: (c: string) => string
}) {
    if (!status) return <span className="text-gray-400">—</span>
    const upper = status.toUpperCase()
    const isOpen = OPEN_CLAIM_STATUSES.has(upper)
    const displayStatus = isOpen ? 'OPEN' : upper
    const cls =
        claimStatusColors[displayStatus] ??
        'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400'
    return (
        <span
            className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${cls}`}
        >
            {isOpen ? 'Open' : getLabel(status)}
        </span>
    )
}

function TreatyTypeBadge({ type }: { type: string }) {
    const cfg: Record<string, string> = {
        OBLIGATORY:
            'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
        QUOTASHARE:
            'bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300',
        NETRETENTION:
            'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300',
        SURPLUSSHARE:
            'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
    }
    const cls =
        cfg[type.toUpperCase()] ??
        'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400'
    return (
        <span
            className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${cls}`}
        >
            {type}
        </span>
    )
}

// ─── Table primitives ─────────────────────────────────────────────────────────

function Th({
    children,
    right,
}: {
    children: React.ReactNode
    right?: boolean
}) {
    return (
        <th
            className={`px-3 py-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide bg-gray-50/80 dark:bg-slate-800/60 border-b border-gray-200 dark:border-slate-700 whitespace-nowrap ${right ? 'text-right' : 'text-left'}`}
        >
            {children}
        </th>
    )
}

function Td({
    children,
    right,
    mono,
    muted,
}: {
    children: React.ReactNode
    right?: boolean
    mono?: boolean
    muted?: boolean
}) {
    return (
        <td
            className={`px-3 py-2.5 text-sm border-b border-gray-100 dark:border-slate-700/60 whitespace-nowrap ${right ? 'text-right' : 'text-left'} ${mono ? 'font-mono' : ''} ${muted ? 'text-gray-400 dark:text-gray-500' : 'text-gray-800 dark:text-gray-200'}`}
        >
            {children}
        </td>
    )
}

// ─── Info Card ────────────────────────────────────────────────────────────────

function InfoCard({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className="bg-gray-50 dark:bg-slate-800/50 rounded-lg p-3">
            <div className="text-xs text-gray-400 dark:text-gray-500 mb-0.5">
                {label}
            </div>
            <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                {value ?? '—'}
            </div>
        </div>
    )
}

// ─── Tab: Overview ────────────────────────────────────────────────────────────

function OverviewTab({
    claim,
    getLabel,
}: {
    claim: ClaimDetail
    getLabel: (c: string) => string
}) {
    const totalEstimated = claim.coverdetail.reduce(
        (s, c) => s + (c.estimatedloss ?? 0),
        0
    )
    const totalRecovery = claim.claimrecoverydetail.reduce(
        (s, r) => s + (r.recoveryamount ?? 0),
        0
    )

    return (
        <div className="space-y-6">
            {/* Summary cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 border border-amber-200 dark:border-amber-800/40">
                    <div className="text-xs text-amber-600 dark:text-amber-400 font-medium mb-1">
                        Total Estimated Loss
                    </div>
                    <div className="text-lg font-bold font-mono text-amber-700 dark:text-amber-300">
                        {fmt(totalEstimated)}
                    </div>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800/40">
                    <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mb-1">
                        Total RI Recovery
                    </div>
                    <div className="text-lg font-bold font-mono text-emerald-700 dark:text-emerald-300">
                        {fmt(totalRecovery)}
                    </div>
                </div>
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800/40">
                    <div className="text-xs text-blue-600 dark:text-blue-400 font-medium mb-1">
                        Cover Items
                    </div>
                    <div className="text-lg font-bold text-blue-700 dark:text-blue-300">
                        {claim.coverdetail.length}
                    </div>
                </div>
                <div className="bg-violet-50 dark:bg-violet-900/20 rounded-xl p-4 border border-violet-200 dark:border-violet-800/40">
                    <div className="text-xs text-violet-600 dark:text-violet-400 font-medium mb-1">
                        Status
                    </div>
                    <div className="mt-1">
                        <StatusBadge
                            status={claim.claimstatus}
                            getLabel={getLabel}
                        />
                    </div>
                </div>
            </div>

            {/* Claim details grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                <InfoCard label="Claim ID" value={claim.claimid} />
                <InfoCard label="Policy ID" value={claim.policyid} />
                <InfoCard label="Claim Type" value={claim.claimtype} />
                <InfoCard label="Cause of Loss" value={claim.causeofloss} />
                <InfoCard label="Date of Loss" value={claim.dateofloss} />
                <InfoCard
                    label="Notification Date"
                    value={claim.notificationdate}
                />
                <InfoCard label="Currency" value={claim.currencycode} />
                <InfoCard label="Country" value={claim.countrycode} />
            </div>
        </div>
    )
}

// ─── Tab: Cover Details ───────────────────────────────────────────────────────

function CoverDetailsTab({
    claim,
    getLabel,
    getCoverageNameAndCode,
}: {
    claim: ClaimDetail
    getLabel: (c: string) => string
    getCoverageNameAndCode: (c: string | null) => { name: string; code: string }
}) {
    if (claim.coverdetail.length === 0) {
        return (
            <EmptyTabState
                icon={BarChart2}
                message="No cover details available"
            />
        )
    }
    return (
        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-700">
            <table className="w-full">
                <thead>
                    <tr>
                        <Th>Coverage</Th>
                        <Th>Description</Th>
                        <Th>Status</Th>
                        <Th right>Estimated Loss</Th>
                        <Th right>Currency</Th>
                    </tr>
                </thead>
                <tbody>
                    {claim.coverdetail.map((cover) => (
                        <tr
                            key={cover.claimcoverdetailid}
                            className="hover:bg-amber-50/20 dark:hover:bg-amber-900/10 transition-colors"
                        >
                            <Td>
                                <div className="flex flex-col">
                                    <span>
                                        {
                                            getCoverageNameAndCode(
                                                cover.coveragecode
                                            ).name
                                        }
                                    </span>
                                    {getCoverageNameAndCode(cover.coveragecode)
                                        .code && (
                                        <span className="text-[10px] text-gray-400 dark:text-gray-500 font-mono">
                                            {
                                                getCoverageNameAndCode(
                                                    cover.coveragecode
                                                ).code
                                            }
                                        </span>
                                    )}
                                </div>
                            </Td>
                            <Td muted>{cover.lossdescription ?? '—'}</Td>
                            <Td>
                                <StatusBadge
                                    status={cover.claimcoverstatus}
                                    getLabel={getLabel}
                                />
                            </Td>
                            <Td right mono>
                                {fmt(cover.estimatedloss)}
                            </Td>
                            <Td right muted>
                                {cover.estimatedlosscurrency ?? '—'}
                            </Td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

// ─── Tab: RI Recovery ─────────────────────────────────────────────────────────

function RIRecoveryTab({
    claim,
    getCoverageName,
    getReinsurerName,
}: {
    claim: ClaimDetail
    getLabel: (c: string) => string
    getCoverageName: (c: string | null) => string
    getReinsurerName: (c: string | null) => string
}) {
    const [selectedReinsurer, setSelectedReinsurer] = useState<string | null>(
        null
    )

    if (claim.claimrecoverydetail.length === 0) {
        return (
            <EmptyTabState
                icon={Users}
                message="No RI recovery details available"
            />
        )
    }

    // Separate RI vs Retention
    const riRecoveries = claim.claimrecoverydetail.filter(
        (rec) => rec.treatytypecode?.toUpperCase() !== 'NETRETENTION'
    )
    const retentionRecoveries = claim.claimrecoverydetail.filter(
        (rec) => rec.treatytypecode?.toUpperCase() === 'NETRETENTION'
    )

    // Flatten RI reinsurer-level rows with parent treaty info
    type DetailRow = {
        claimreinsurerrecoverydetailid: number
        reinsurercode: string | null
        risicededpercent: number | null
        recoveryamount: number | null
        treatycode: string | null
        treatytypecode: string | null
        coveragecode: string | null
        treatysicededpercent: number | null
    }

    const riRows: DetailRow[] = []
    riRecoveries.forEach((rec) => {
        rec.claimreinsurerrecoverydetail.forEach((ri) => {
            riRows.push({
                claimreinsurerrecoverydetailid:
                    ri.claimreinsurerrecoverydetailid,
                reinsurercode: ri.reinsurercode,
                risicededpercent: ri.risicededpercent,
                recoveryamount: ri.recoveryamount,
                treatycode: rec.treatycode,
                treatytypecode: rec.treatytypecode,
                coveragecode: rec.coveragecode,
                treatysicededpercent: rec.treatysicededpercent,
            })
        })
    })

    // Group by reinsurer
    const byReinsurer = riRows.reduce<
        Record<
            string,
            { totalRecovery: number; treatyCount: number; rows: DetailRow[] }
        >
    >((acc, row) => {
        const key = row.reinsurercode ?? 'UNKNOWN'
        if (!acc[key]) acc[key] = { totalRecovery: 0, treatyCount: 0, rows: [] }
        acc[key].totalRecovery += row.recoveryamount ?? 0
        acc[key].rows.push(row)
        const treaties = new Set(acc[key].rows.map((r) => r.treatycode))
        acc[key].treatyCount = treaties.size
        return acc
    }, {})

    // Totals
    const totalRiRecovery = Object.values(byReinsurer).reduce(
        (s, g) => s + g.totalRecovery,
        0
    )
    const totalRetention = retentionRecoveries.reduce(
        (s, r) => s + (r.recoveryamount ?? 0),
        0
    )

    // Flatten retention rows for display
    type RetentionRow = {
        claimreinsurerrecoverydetailid: number
        risicededpercent: number | null
        recoveryamount: number | null
        treatycode: string | null
        coveragecode: string | null
    }
    const retentionRows: RetentionRow[] = []
    retentionRecoveries.forEach((rec) => {
        rec.claimreinsurerrecoverydetail.forEach((ri) => {
            retentionRows.push({
                claimreinsurerrecoverydetailid:
                    ri.claimreinsurerrecoverydetailid,
                risicededpercent: ri.risicededpercent,
                recoveryamount: ri.recoveryamount,
                treatycode: rec.treatycode,
                coveragecode: rec.coveragecode,
            })
        })
    })

    // Selected reinsurer's detail rows for SlidePanel
    const selectedGroup = selectedReinsurer
        ? byReinsurer[selectedReinsurer]
        : null

    return (
        <div className="space-y-6">
            {/* Summary cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="bg-teal-50 dark:bg-teal-900/20 rounded-xl p-4 border border-teal-200 dark:border-teal-800/40">
                    <div className="text-xs text-teal-600 dark:text-teal-400 font-medium mb-1">
                        Total RI Recovery
                    </div>
                    <div className="text-lg font-bold font-mono text-teal-700 dark:text-teal-300">
                        {fmt(totalRiRecovery)}
                    </div>
                </div>
                <div className="bg-orange-50 dark:bg-orange-900/20 rounded-xl p-4 border border-orange-200 dark:border-orange-800/40">
                    <div className="text-xs text-orange-600 dark:text-orange-400 font-medium mb-1">
                        Total Retention
                    </div>
                    <div className="text-lg font-bold font-mono text-orange-700 dark:text-orange-300">
                        {fmt(totalRetention)}
                    </div>
                </div>
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800/40">
                    <div className="text-xs text-blue-600 dark:text-blue-400 font-medium mb-1">
                        Reinsurers
                    </div>
                    <div className="text-lg font-bold text-blue-700 dark:text-blue-300">
                        {Object.keys(byReinsurer).length}
                    </div>
                </div>
            </div>

            {/* RI Recovery by Reinsurer — summary table */}
            {Object.keys(byReinsurer).length > 0 && (
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <Layers className="w-3.5 h-3.5 text-teal-500" />
                        <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                            Recovery by Reinsurer
                        </span>
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-700">
                        <table className="w-full">
                            <thead>
                                <tr>
                                    <Th>Reinsurer</Th>
                                    <Th right>Treaties</Th>
                                    <Th right>Total Recovery</Th>
                                    <Th> </Th>
                                </tr>
                            </thead>
                            <tbody>
                                {Object.entries(byReinsurer).map(
                                    ([reinsurerCode, group]) => {
                                        const isSelected =
                                            selectedReinsurer === reinsurerCode

                                        return (
                                            <tr
                                                key={reinsurerCode}
                                                className={`transition-colors cursor-pointer ${
                                                    isSelected
                                                        ? 'bg-teal-100 dark:bg-teal-900/30'
                                                        : 'hover:bg-teal-50/30 dark:hover:bg-teal-900/10'
                                                }`}
                                                onClick={() =>
                                                    setSelectedReinsurer(
                                                        isSelected
                                                            ? null
                                                            : reinsurerCode
                                                    )
                                                }
                                            >
                                                <Td>
                                                    <span className="font-medium">
                                                        {getReinsurerName(
                                                            reinsurerCode
                                                        )}
                                                    </span>
                                                </Td>
                                                <Td right>
                                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                                        {group.treatyCount}
                                                    </span>
                                                </Td>
                                                <Td right mono>
                                                    {fmt(group.totalRecovery)}
                                                </Td>
                                                <Td>
                                                    <ChevronRight
                                                        className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isSelected ? 'rotate-90' : ''}`}
                                                    />
                                                </Td>
                                            </tr>
                                        )
                                    }
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Retention */}
            {retentionRows.length > 0 && (
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <Shield className="w-3.5 h-3.5 text-orange-500" />
                        <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                            Retention
                        </span>
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-orange-200 dark:border-orange-900/40">
                        <table className="w-full">
                            <thead>
                                <tr>
                                    <Th>Treaty</Th>
                                    <Th>Coverage</Th>
                                    <Th right>SI Ceded %</Th>
                                    <Th right>Recovery Amount</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {retentionRows.map((ri) => (
                                    <tr
                                        key={ri.claimreinsurerrecoverydetailid}
                                        className="hover:bg-orange-50/20 dark:hover:bg-orange-900/10 transition-colors"
                                    >
                                        <Td mono>{ri.treatycode ?? '—'}</Td>
                                        <Td>
                                            {getCoverageName(ri.coveragecode)}
                                        </Td>
                                        <Td right mono>
                                            {fmtPct(ri.risicededpercent)}
                                        </Td>
                                        <Td right mono>
                                            {fmt(ri.recoveryamount)}
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Detail SlidePanel */}
            <SlidePanel
                isOpen={!!selectedReinsurer}
                onClose={() => setSelectedReinsurer(null)}
                title={`Recovery Details — ${selectedReinsurer ? getReinsurerName(selectedReinsurer) : ''}`}
                size="wide"
                position="right"
                contentClassName="p-5"
            >
                {selectedGroup && (
                    <div className="space-y-4">
                        {/* Reinsurer summary cards */}
                        <div className="grid grid-cols-3 gap-3">
                            <InfoCard
                                label="Reinsurer"
                                value={getReinsurerName(selectedReinsurer)}
                            />
                            <InfoCard
                                label="Total Recovery"
                                value={fmt(selectedGroup.totalRecovery)}
                            />
                            <InfoCard
                                label="Treaties"
                                value={selectedGroup.treatyCount}
                            />
                        </div>

                        {/* Treaty detail table */}
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <Layers className="w-3.5 h-3.5 text-teal-500" />
                                <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                                    Treaty Breakdown (
                                    {selectedGroup.rows.length})
                                </span>
                            </div>
                            <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-700">
                                <table className="w-full">
                                    <thead>
                                        <tr>
                                            <Th>Treaty</Th>
                                            <Th>Type</Th>
                                            <Th>Coverage</Th>
                                            <Th right>SI Ceded %</Th>
                                            <Th right>RI SI Ceded %</Th>
                                            <Th right>Recovery</Th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {selectedGroup.rows.map((row) => (
                                            <tr
                                                key={
                                                    row.claimreinsurerrecoverydetailid
                                                }
                                                className="hover:bg-teal-50/20 dark:hover:bg-teal-900/10 transition-colors"
                                            >
                                                <Td mono>
                                                    {row.treatycode ?? '—'}
                                                </Td>
                                                <Td>
                                                    {row.treatytypecode ? (
                                                        <TreatyTypeBadge
                                                            type={
                                                                row.treatytypecode
                                                            }
                                                        />
                                                    ) : (
                                                        '—'
                                                    )}
                                                </Td>
                                                <Td>
                                                    {getCoverageName(
                                                        row.coveragecode
                                                    )}
                                                </Td>
                                                <Td right mono>
                                                    {fmtPct(
                                                        row.treatysicededpercent
                                                    )}
                                                </Td>
                                                <Td right mono>
                                                    {fmtPct(
                                                        row.risicededpercent
                                                    )}
                                                </Td>
                                                <Td right mono>
                                                    {fmt(row.recoveryamount)}
                                                </Td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
            </SlidePanel>
        </div>
    )
}

// ─── Tab: Payments ────────────────────────────────────────────────────────────

function PaymentsTab({
    claim,
    getLabel,
    getCoverageName,
    getReinsurerName,
}: {
    claim: ClaimDetail
    getLabel: (c: string) => string
    getCoverageName: (c: string | null) => string
    getReinsurerName: (c: string | null) => string
}) {
    const payments = claim.claimpayment ?? []
    const [selectedPayment, setSelectedPayment] = useState<
        NonNullable<ClaimDetail['claimpayment']>[0] | null
    >(null)

    // Group recovery details by claimpaymentreqid
    // Recovery's claimpaymentreqid (number) can match either payment's claimpaymentdetailid (number PK)
    // or payment's claimpaymentreqid (string display ID)
    const getRecoveriesForPayment = useMemo(() => {
        return (pmt: NonNullable<ClaimDetail['claimpayment']>[0]) => {
            return claim.claimrecoverydetail.filter((rec) => {
                if (rec.claimpaymentreqid == null) return false
                // Match by numeric PK
                if (rec.claimpaymentreqid === pmt.claimpaymentdetailid)
                    return true
                // Match by string display ID
                if (
                    String(rec.claimpaymentreqid) ===
                    String(pmt.claimpaymentreqid)
                )
                    return true
                return false
            })
        }
    }, [claim.claimrecoverydetail])

    if (payments.length === 0) {
        return (
            <EmptyTabState
                icon={CheckCircle2}
                message="No payment records available"
            />
        )
    }

    const selectedRecoveries = selectedPayment
        ? getRecoveriesForPayment(selectedPayment)
        : []

    return (
        <div className="space-y-3">
            <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-700">
                <table className="w-full">
                    <thead>
                        <tr>
                            <Th>Payment Req ID</Th>
                            <Th>Coverage</Th>
                            <Th>Date</Th>
                            <Th right>Approved Amount</Th>
                            <Th> </Th>
                        </tr>
                    </thead>
                    <tbody>
                        {payments.map((pmt) => {
                            const recoveryCount =
                                getRecoveriesForPayment(pmt).length
                            const isSelected =
                                selectedPayment?.claimpaymentdetailid ===
                                pmt.claimpaymentdetailid

                            return (
                                <tr
                                    key={pmt.claimpaymentdetailid}
                                    className={`transition-colors cursor-pointer ${
                                        isSelected
                                            ? 'bg-blue-100 dark:bg-blue-900/30'
                                            : 'hover:bg-blue-50/30 dark:hover:bg-blue-900/10'
                                    }`}
                                    onClick={() =>
                                        setSelectedPayment(
                                            isSelected ? null : pmt
                                        )
                                    }
                                >
                                    <Td>
                                        <div className="flex items-center gap-1.5">
                                            <span className="font-mono">
                                                {pmt.claimpaymentreqid ?? '—'}
                                            </span>
                                            {recoveryCount > 0 && (
                                                <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-500 dark:text-emerald-400 font-medium">
                                                    <Layers className="w-3 h-3" />
                                                    {recoveryCount}
                                                </span>
                                            )}
                                        </div>
                                    </Td>
                                    <Td>{getCoverageName(pmt.coveragecode)}</Td>
                                    <Td muted>{pmt.approvaldate ?? '—'}</Td>
                                    <Td right mono>
                                        {fmt(pmt.approvedamount)}
                                    </Td>
                                    <Td>
                                        <ChevronRight
                                            className={`w-4 h-4 text-gray-400 transition-transform ${isSelected ? 'rotate-90' : ''}`}
                                        />
                                    </Td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>

            {/* Recovery detail SlidePanel */}
            <SlidePanel
                isOpen={!!selectedPayment}
                onClose={() => setSelectedPayment(null)}
                title={`Recovery Details — ${selectedPayment?.claimpaymentreqid ?? ''}`}
                size="wide"
                position="right"
                contentClassName="p-5"
            >
                {selectedPayment && (
                    <div className="space-y-4">
                        {/* Payment summary */}
                        <div className="grid grid-cols-2 gap-3">
                            <InfoCard
                                label="Payment Req ID"
                                value={selectedPayment.claimpaymentreqid ?? '—'}
                            />
                            <InfoCard
                                label="Coverage"
                                value={getCoverageName(
                                    selectedPayment.coveragecode
                                )}
                            />
                            <InfoCard
                                label="Approved Amount"
                                value={fmt(selectedPayment.approvedamount)}
                            />
                            <InfoCard
                                label="Date"
                                value={selectedPayment.approvaldate ?? '—'}
                            />
                        </div>

                        {/* Per-treaty recovery breakdown */}
                        {selectedRecoveries.length > 0 ? (
                            <div className="space-y-3">
                                <div className="flex items-center gap-2 mb-2">
                                    <Layers className="w-3.5 h-3.5 text-emerald-500" />
                                    <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                                        Treaty Recovery Breakdown (
                                        {selectedRecoveries.length})
                                    </span>
                                </div>
                                {selectedRecoveries.map((rec) => (
                                    <div
                                        key={rec.claimrecoverydetailid}
                                        className="border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden"
                                    >
                                        <div className="flex items-center gap-3 px-3 py-2 bg-emerald-50/50 dark:bg-emerald-900/10 text-xs">
                                            <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                                                {rec.treatycode ?? '—'}
                                            </span>
                                            {rec.treatytypecode && (
                                                <TreatyTypeBadge
                                                    type={rec.treatytypecode}
                                                />
                                            )}
                                            <span className="text-gray-500">
                                                Coverage:{' '}
                                                {getCoverageName(
                                                    rec.coveragecode
                                                )}
                                            </span>
                                            <span className="text-gray-500">
                                                SI Ceded:{' '}
                                                {fmtPct(
                                                    rec.treatysicededpercent
                                                )}
                                            </span>
                                            <span className="ml-auto font-mono font-bold text-emerald-700 dark:text-emerald-400">
                                                {fmt(rec.recoveryamount)}
                                            </span>
                                        </div>
                                        {rec.claimreinsurerrecoverydetail
                                            .length > 0 && (
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-xs">
                                                    <thead>
                                                        <tr>
                                                            <Th>Reinsurer</Th>
                                                            <Th right>
                                                                RI SI Ceded %
                                                            </Th>
                                                            <Th right>
                                                                Recovery Amount
                                                            </Th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {rec.claimreinsurerrecoverydetail.map(
                                                            (ri) => (
                                                                <tr
                                                                    key={
                                                                        ri.claimreinsurerrecoverydetailid
                                                                    }
                                                                    className="hover:bg-emerald-50/20 dark:hover:bg-emerald-900/10 transition-colors"
                                                                >
                                                                    <Td>
                                                                        {getReinsurerName(
                                                                            ri.reinsurercode
                                                                        )}
                                                                    </Td>
                                                                    <Td
                                                                        right
                                                                        mono
                                                                    >
                                                                        {fmtPct(
                                                                            ri.risicededpercent
                                                                        )}
                                                                    </Td>
                                                                    <Td
                                                                        right
                                                                        mono
                                                                    >
                                                                        {fmt(
                                                                            ri.recoveryamount
                                                                        )}
                                                                    </Td>
                                                                </tr>
                                                            )
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center py-8 text-center">
                                <Layers className="w-6 h-6 text-gray-300 dark:text-gray-600 mb-2" />
                                <p className="text-sm text-gray-400 dark:text-gray-500">
                                    No recovery details for this payment
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </SlidePanel>
        </div>
    )
}

// ─── Tab: PLA (Preliminary Loss Advice) ──────────────────────────────────────

function PLATab({
    claim,
    getLabel,
    getCoverageName,
    getReinsurerName,
}: {
    claim: ClaimDetail
    getLabel: (c: string) => string
    getCoverageName: (c: string | null) => string
    getReinsurerName: (c: string | null) => string
}) {
    const plaList = claim.preliminarylossadvice ?? []

    if (plaList.length === 0) {
        return (
            <EmptyTabState
                icon={FileText}
                message="No preliminary loss advice available"
            />
        )
    }

    // Separate RI vs Retention
    const riPLA = plaList.filter(
        (p) => p.treatytypecode?.toUpperCase() !== 'NETRETENTION'
    )
    const retentionPLA = plaList.filter(
        (p) => p.treatytypecode?.toUpperCase() === 'NETRETENTION'
    )

    const totalRiEstimated = riPLA.reduce(
        (s, p) => s + (p.estimatedrecoveryamount ?? 0),
        0
    )
    const totalRetention = retentionPLA.reduce(
        (s, p) => s + (p.estimatedrecoveryamount ?? 0),
        0
    )

    return (
        <div className="space-y-6">
            {/* Summary cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="bg-teal-50 dark:bg-teal-900/20 rounded-xl p-4 border border-teal-200 dark:border-teal-800/40">
                    <div className="text-xs text-teal-600 dark:text-teal-400 font-medium mb-1">
                        Total RI Estimated Recovery
                    </div>
                    <div className="text-lg font-bold font-mono text-teal-700 dark:text-teal-300">
                        {fmt(totalRiEstimated)}
                    </div>
                </div>
                <div className="bg-orange-50 dark:bg-orange-900/20 rounded-xl p-4 border border-orange-200 dark:border-orange-800/40">
                    <div className="text-xs text-orange-600 dark:text-orange-400 font-medium mb-1">
                        Total Retention
                    </div>
                    <div className="text-lg font-bold font-mono text-orange-700 dark:text-orange-300">
                        {fmt(totalRetention)}
                    </div>
                </div>
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800/40">
                    <div className="text-xs text-blue-600 dark:text-blue-400 font-medium mb-1">
                        PLA Count
                    </div>
                    <div className="text-lg font-bold text-blue-700 dark:text-blue-300">
                        {plaList.length}
                    </div>
                </div>
            </div>

            {/* RI PLA */}
            {riPLA.length > 0 && (
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <FileText className="w-3.5 h-3.5 text-teal-500" />
                        <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                            RI Preliminary Loss Advice ({riPLA.length})
                        </span>
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-700">
                        <table className="w-full">
                            <thead>
                                <tr>
                                    <Th>PLA Number</Th>
                                    <Th>Coverage</Th>
                                    <Th>Treaty</Th>
                                    <Th>Type</Th>
                                    <Th>Reinsurer</Th>
                                    <Th right>SI Ceded %</Th>
                                    <Th right>RI Ceded %</Th>
                                    <Th right>Est. Recovery</Th>
                                    <Th>Advice Date</Th>
                                    <Th>Status</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {riPLA.map((p) => (
                                    <tr
                                        key={p.preliminarylossadviceid}
                                        className="hover:bg-teal-50/20 dark:hover:bg-teal-900/10 transition-colors"
                                    >
                                        <Td mono>{p.planumber ?? '—'}</Td>
                                        <Td>
                                            {getCoverageName(p.coveragecode)}
                                        </Td>
                                        <Td mono>{p.treatycode ?? '—'}</Td>
                                        <Td>
                                            {p.treatytypecode ? (
                                                <TreatyTypeBadge
                                                    type={p.treatytypecode}
                                                />
                                            ) : (
                                                '—'
                                            )}
                                        </Td>
                                        <Td>
                                            {getReinsurerName(p.reinsurercode)}
                                        </Td>
                                        <Td right mono>
                                            {fmtPct(p.treatysicededpercent)}
                                        </Td>
                                        <Td right mono>
                                            {fmtPct(p.risicededpercent)}
                                        </Td>
                                        <Td right mono>
                                            {fmt(p.estimatedrecoveryamount)}
                                        </Td>
                                        <Td muted>{p.advicedate ?? '—'}</Td>
                                        <Td>
                                            <StatusBadge
                                                status={p.status}
                                                getLabel={getLabel}
                                            />
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Retention PLA */}
            {retentionPLA.length > 0 && (
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <Shield className="w-3.5 h-3.5 text-orange-500" />
                        <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                            Retention ({retentionPLA.length})
                        </span>
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-orange-200 dark:border-orange-900/40">
                        <table className="w-full">
                            <thead>
                                <tr>
                                    <Th>PLA Number</Th>
                                    <Th>Coverage</Th>
                                    <Th>Treaty</Th>
                                    <Th right>SI Ceded %</Th>
                                    <Th right>Est. Recovery</Th>
                                    <Th>Advice Date</Th>
                                    <Th>Status</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {retentionPLA.map((p) => (
                                    <tr
                                        key={p.preliminarylossadviceid}
                                        className="hover:bg-orange-50/20 dark:hover:bg-orange-900/10 transition-colors"
                                    >
                                        <Td mono>{p.planumber ?? '—'}</Td>
                                        <Td>
                                            {getCoverageName(p.coveragecode)}
                                        </Td>
                                        <Td mono>{p.treatycode ?? '—'}</Td>
                                        <Td right mono>
                                            {fmtPct(p.treatysicededpercent)}
                                        </Td>
                                        <Td right mono>
                                            {fmt(p.estimatedrecoveryamount)}
                                        </Td>
                                        <Td muted>{p.advicedate ?? '—'}</Td>
                                        <Td>
                                            <StatusBadge
                                                status={p.status}
                                                getLabel={getLabel}
                                            />
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    )
}

// ─── Tab: Reserves (table) + Movements (side panel) ──────────────────────────

function ReservesTab({
    claim,
    getLabel,
    getCoverageName,
    getCoverageNameAndCode,
}: {
    claim: ClaimDetail
    getLabel: (c: string) => string
    getCoverageName: (c: string | null) => string
    getCoverageNameAndCode: (c: string | null) => { name: string; code: string }
}) {
    const [coverageFilter, setCoverageFilter] = useState('')
    const [amountTypeFilter, setAmountTypeFilter] = useState('')
    const [treatyCodeFilter, setTreatyCodeFilter] = useState('')
    const [selectedReserve, setSelectedReserve] = useState<
        NonNullable<ClaimDetail['claimreserve']>[0] | null
    >(null)
    const [showAllMovements, setShowAllMovements] = useState(false)

    const reserves = claim.claimreserve ?? []
    const movements = claim.claimreservemovement ?? []

    // Group movements by claimreserveid
    const movementsByReserveId = useMemo(() => {
        const map = new Map<number, typeof movements>()
        movements.forEach((m) => {
            const key = m.claimreserveid
            if (!map.has(key)) map.set(key, [])
            map.get(key)!.push(m)
        })
        return map
    }, [movements])

    // Unique values for filters
    const coverageCodes = useMemo(() => {
        const codes = new Set<string>()
        reserves.forEach((r) => {
            if (r.coveragecode) codes.add(r.coveragecode)
        })
        return Array.from(codes).sort()
    }, [reserves])

    const amountTypes = useMemo(() => {
        const types = new Set<string>()
        reserves.forEach((r) => {
            if (r.amountcategory) types.add(r.amountcategory)
        })
        return Array.from(types).sort()
    }, [reserves])

    const treatyCodes = useMemo(() => {
        const codes = new Set<string>()
        reserves.forEach((r) => {
            if (r.treatycode) codes.add(r.treatycode)
        })
        return Array.from(codes).sort()
    }, [reserves])

    // Filtered reserves
    const filteredReserves = useMemo(() => {
        return reserves.filter((r) => {
            if (
                coverageFilter &&
                r.coveragecode?.toUpperCase() !== coverageFilter.toUpperCase()
            )
                return false
            if (
                amountTypeFilter &&
                r.amountcategory?.toUpperCase() !==
                    amountTypeFilter.toUpperCase()
            )
                return false
            if (
                treatyCodeFilter &&
                r.treatycode?.toUpperCase() !== treatyCodeFilter.toUpperCase()
            )
                return false
            return true
        })
    }, [reserves, coverageFilter, amountTypeFilter, treatyCodeFilter])

    if (reserves.length === 0) {
        return (
            <EmptyTabState
                icon={Wallet}
                message="No reserve information available"
            />
        )
    }

    const selectedMovements = selectedReserve
        ? (movementsByReserveId.get(selectedReserve.claimreserveid) ?? [])
        : []

    const hasActiveFilters =
        coverageFilter || amountTypeFilter || treatyCodeFilter

    const filterSelectClass =
        'px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-violet-500 focus:border-violet-500'

    return (
        <div className="space-y-3">
            {/* Filter bar */}
            <div className="flex items-center gap-4 flex-wrap">
                {coverageCodes.length > 1 && (
                    <div className="flex items-center gap-2">
                        <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                            Coverage:
                        </label>
                        <select
                            value={coverageFilter}
                            onChange={(e) => setCoverageFilter(e.target.value)}
                            className={filterSelectClass}
                        >
                            <option value="">All</option>
                            {coverageCodes.map((code) => (
                                <option key={code} value={code}>
                                    {getCoverageName(code)}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
                {amountTypes.length > 1 && (
                    <div className="flex items-center gap-2">
                        <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                            Amount Category:
                        </label>
                        <select
                            value={amountTypeFilter}
                            onChange={(e) =>
                                setAmountTypeFilter(e.target.value)
                            }
                            className={filterSelectClass}
                        >
                            <option value="">All</option>
                            {amountTypes.map((type) => (
                                <option key={type} value={type}>
                                    {type}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
                {treatyCodes.length > 1 && (
                    <div className="flex items-center gap-2">
                        <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                            Treaty:
                        </label>
                        <select
                            value={treatyCodeFilter}
                            onChange={(e) =>
                                setTreatyCodeFilter(e.target.value)
                            }
                            className={filterSelectClass}
                        >
                            <option value="">All</option>
                            {treatyCodes.map((code) => (
                                <option key={code} value={code}>
                                    {code}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
                {hasActiveFilters && (
                    <button
                        onClick={() => {
                            setCoverageFilter('')
                            setAmountTypeFilter('')
                            setTreatyCodeFilter('')
                        }}
                        className="text-xs text-violet-600 dark:text-violet-400 hover:underline"
                    >
                        Clear filters
                    </button>
                )}
                <div className="flex items-center gap-3 ml-auto text-xs text-gray-400 dark:text-gray-500">
                    <span>
                        {filteredReserves.length} reserve
                        {filteredReserves.length !== 1 ? 's' : ''}
                        {hasActiveFilters ? ` of ${reserves.length}` : ''}
                    </span>
                    {movements.length > 0 && (
                        <>
                            <span>
                                {movements.length} movement
                                {movements.length !== 1 ? 's' : ''}
                            </span>
                            <button
                                onClick={() => setShowAllMovements(true)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800/40 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/30 transition-colors"
                            >
                                <Activity className="w-3 h-3" />
                                View All Movements
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Reserves table */}
            <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-700">
                <table className="w-full">
                    <thead>
                        <tr>
                            <Th>Coverage</Th>
                            <Th>Amount Category</Th>
                            <Th>Treaty</Th>
                            <Th>Treaty Type</Th>
                            <Th right>Gross Reserve</Th>
                            <Th right>Recovery</Th>
                            <Th right>Released</Th>
                            <Th right>Net Reserve</Th>
                            <Th>Reserve Date</Th>
                            <Th>Closed Date</Th>
                            <Th>Status</Th>
                            <Th> </Th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredReserves.map((r) => {
                            const childCount = (
                                movementsByReserveId.get(r.claimreserveid) ?? []
                            ).length
                            const isSelected =
                                selectedReserve?.claimreserveid ===
                                r.claimreserveid

                            return (
                                <tr
                                    key={r.claimreserveid}
                                    className={`transition-colors cursor-pointer ${
                                        isSelected
                                            ? 'bg-violet-100 dark:bg-violet-900/30'
                                            : 'hover:bg-violet-50/30 dark:hover:bg-violet-900/10'
                                    }`}
                                    onClick={() =>
                                        setSelectedReserve(
                                            isSelected ? null : r
                                        )
                                    }
                                >
                                    <Td>
                                        <div className="flex items-center gap-1.5">
                                            <div className="flex flex-col">
                                                <span>
                                                    {
                                                        getCoverageNameAndCode(
                                                            r.coveragecode
                                                        ).name
                                                    }
                                                </span>
                                                {getCoverageNameAndCode(
                                                    r.coveragecode
                                                ).code && (
                                                    <span className="text-[10px] text-gray-400 dark:text-gray-500 font-mono">
                                                        {
                                                            getCoverageNameAndCode(
                                                                r.coveragecode
                                                            ).code
                                                        }
                                                    </span>
                                                )}
                                            </div>
                                            {childCount > 0 && (
                                                <span className="inline-flex items-center gap-0.5 text-[10px] text-indigo-500 dark:text-indigo-400 font-medium">
                                                    <Activity className="w-3 h-3" />
                                                    {childCount}
                                                </span>
                                            )}
                                        </div>
                                    </Td>
                                    <Td>{r.amountcategory ?? '—'}</Td>
                                    <Td mono>{r.treatycode ?? '—'}</Td>
                                    <Td>
                                        {r.treatytypecode ? (
                                            <TreatyTypeBadge
                                                type={r.treatytypecode}
                                            />
                                        ) : (
                                            '—'
                                        )}
                                    </Td>
                                    <Td right mono>
                                        {fmt(r.grossreserve)}
                                    </Td>
                                    <Td right mono>
                                        {fmt(r.recovery)}
                                    </Td>
                                    <Td right mono>
                                        {fmt(r.reservereleased)}
                                    </Td>
                                    <Td right mono>
                                        {fmt(r.netreserve)}
                                    </Td>
                                    <Td muted>{r.reservedate ?? '—'}</Td>
                                    <Td muted>{r.closeddate ?? '—'}</Td>
                                    <Td>
                                        <StatusBadge
                                            status={r.status}
                                            getLabel={getLabel}
                                        />
                                    </Td>
                                    <Td>
                                        <ChevronRight
                                            className={`w-4 h-4 text-gray-400 transition-transform ${isSelected ? 'rotate-90' : ''}`}
                                        />
                                    </Td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>

            {/* Movements SlidePanel */}
            <SlidePanel
                isOpen={!!selectedReserve}
                onClose={() => setSelectedReserve(null)}
                title={`Reserve Movements — ${getCoverageName(selectedReserve?.coveragecode ?? null)}`}
                size="wide"
                position="right"
                contentClassName="p-5"
            >
                {selectedReserve && (
                    <div className="space-y-4">
                        {/* Reserve summary cards */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <InfoCard
                                label="Amount Category"
                                value={selectedReserve.amountcategory ?? '—'}
                            />
                            <InfoCard
                                label="Treaty Type"
                                value={selectedReserve.treatytypecode ?? '—'}
                            />
                            <InfoCard
                                label="Treaty"
                                value={selectedReserve.treatycode ?? '—'}
                            />
                            <InfoCard
                                label="Gross Reserve"
                                value={fmt(selectedReserve.grossreserve)}
                            />
                            <InfoCard
                                label="Net Reserve"
                                value={fmt(selectedReserve.netreserve)}
                            />
                            <InfoCard
                                label="Recovery"
                                value={fmt(selectedReserve.recovery)}
                            />
                            <InfoCard
                                label="Released"
                                value={fmt(selectedReserve.reservereleased)}
                            />
                            <InfoCard
                                label="Reserve Date"
                                value={selectedReserve.reservedate ?? '—'}
                            />
                            <InfoCard
                                label="Status"
                                value={
                                    <StatusBadge
                                        status={selectedReserve.status}
                                        getLabel={getLabel}
                                    />
                                }
                            />
                        </div>

                        {/* Movements table */}
                        {selectedMovements.length > 0 ? (
                            <div>
                                <div className="flex items-center gap-2 mb-2">
                                    <Activity className="w-3.5 h-3.5 text-indigo-500" />
                                    <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                                        Movements ({selectedMovements.length})
                                    </span>
                                </div>
                                <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-700">
                                    <table className="w-full">
                                        <thead>
                                            <tr>
                                                <Th>Transaction</Th>
                                                <Th>Category</Th>
                                                <Th right>Opening Reserve</Th>
                                                <Th right>Paid</Th>
                                                <Th right>Reserve Change</Th>
                                                <Th right>Net Reserve</Th>
                                                <Th>Date</Th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {selectedMovements.map((m) => (
                                                <tr
                                                    key={
                                                        m.claimreservemovementid
                                                    }
                                                    className="hover:bg-indigo-50/20 dark:hover:bg-indigo-900/10 transition-colors"
                                                >
                                                    <Td>
                                                        {m.transactiontype ? (
                                                            <span className="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                                                                {
                                                                    m.transactiontype
                                                                }
                                                            </span>
                                                        ) : (
                                                            '—'
                                                        )}
                                                    </Td>
                                                    <Td>
                                                        {m.amountcategory ??
                                                            '—'}
                                                    </Td>
                                                    <Td right mono>
                                                        {fmt(
                                                            m.openingreservebalance
                                                        )}
                                                    </Td>
                                                    <Td right mono>
                                                        {fmt(m.paidamount)}
                                                    </Td>
                                                    <Td right mono>
                                                        {fmt(m.oschange)}
                                                    </Td>
                                                    <Td right mono>
                                                        {fmt(m.netreserve)}
                                                    </Td>
                                                    <Td muted>
                                                        {m.reservedate ?? '—'}
                                                    </Td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center py-8 text-center">
                                <Activity className="w-6 h-6 text-gray-300 dark:text-gray-600 mb-2" />
                                <p className="text-sm text-gray-400 dark:text-gray-500">
                                    No movements for this reserve
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </SlidePanel>

            {/* All Movements SlidePanel */}
            <SlidePanel
                isOpen={showAllMovements}
                onClose={() => setShowAllMovements(false)}
                title={`All Reserve Movements (${movements.length})`}
                size="wide"
                position="right"
                contentClassName="p-5"
            >
                {movements.length > 0 && (
                    <AllMovementsPanel
                        movements={movements}
                        getCoverageName={getCoverageName}
                    />
                )}
            </SlidePanel>
        </div>
    )
}

// ─── All Movements Panel (inside SlidePanel) ────────────────────────────────

function AllMovementsPanel({
    movements,
    getCoverageName,
}: {
    movements: NonNullable<ClaimDetail['claimreservemovement']>
    getCoverageName: (c: string | null) => string
}) {
    const [mvCoverageFilter, setMvCoverageFilter] = useState('')
    const [mvTreatyFilter, setMvTreatyFilter] = useState('')
    const [viewMode, setViewMode] = useState<'treaty' | 'overall'>('treaty')

    // Unique values for filters
    const mvCoverageCodes = useMemo(() => {
        const codes = new Set<string>()
        movements.forEach((m) => {
            if (m.coveragecode) codes.add(m.coveragecode)
        })
        return Array.from(codes).sort()
    }, [movements])

    const mvTreatyCodes = useMemo(() => {
        const codes = new Set<string>()
        movements.forEach((m) => {
            if (m.treatycode) codes.add(m.treatycode)
        })
        return Array.from(codes).sort()
    }, [movements])

    // Filtered movements
    const filteredMovements = useMemo(() => {
        return movements.filter((m) => {
            if (
                mvCoverageFilter &&
                m.coveragecode?.toUpperCase() !== mvCoverageFilter.toUpperCase()
            )
                return false
            if (
                mvTreatyFilter &&
                m.treatycode?.toUpperCase() !== mvTreatyFilter.toUpperCase()
            )
                return false
            return true
        })
    }, [movements, mvCoverageFilter, mvTreatyFilter])

    // Overall aggregated rows: group by coverage + transactiontype + amountcategory + date
    type AggregatedRow = {
        key: string
        coveragecode: string | null
        transactiontype: string | null
        amountcategory: string | null
        reservedate: string | null
        treatyCount: number
        openingreservebalance: number
        transactionamount: number
        paidamount: number
        reservechange: number
        grossreserve: number
        netreserve: number
        oschange: number
        cumpaid: number
    }

    const aggregatedRows = useMemo((): AggregatedRow[] => {
        const map = new Map<string, AggregatedRow>()
        filteredMovements.forEach((m) => {
            const key = `${m.coveragecode ?? ''}|${m.transactiontype ?? ''}|${m.amountcategory ?? ''}|${m.reservedate ?? ''}`
            const existing = map.get(key)
            if (existing) {
                existing.openingreservebalance += m.openingreservebalance ?? 0
                existing.transactionamount += m.transactionamount ?? 0
                existing.paidamount += m.paidamount ?? 0
                existing.reservechange += m.reservechange ?? 0
                existing.grossreserve += m.grossreserve ?? 0
                existing.netreserve += m.netreserve ?? 0
                existing.oschange += m.oschange ?? 0
                existing.cumpaid += m.cumpaid ?? 0
                existing.treatyCount += 1
            } else {
                map.set(key, {
                    key,
                    coveragecode: m.coveragecode,
                    transactiontype: m.transactiontype,
                    amountcategory: m.amountcategory,
                    reservedate: m.reservedate,
                    treatyCount: 1,
                    openingreservebalance: m.openingreservebalance ?? 0,
                    transactionamount: m.transactionamount ?? 0,
                    paidamount: m.paidamount ?? 0,
                    reservechange: m.reservechange ?? 0,
                    grossreserve: m.grossreserve ?? 0,
                    netreserve: m.netreserve ?? 0,
                    oschange: m.oschange ?? 0,
                    cumpaid: m.cumpaid ?? 0,
                })
            }
        })
        return Array.from(map.values())
    }, [filteredMovements])

    // Overall totals from filtered movements
    const totals = useMemo(() => {
        return filteredMovements.reduce(
            (acc, m) => ({
                transactionamount:
                    acc.transactionamount + (m.transactionamount ?? 0),
                paidamount: acc.paidamount + (m.paidamount ?? 0),
                reservechange: acc.reservechange + (m.reservechange ?? 0),
                grossreserve: acc.grossreserve + (m.grossreserve ?? 0),
                netreserve: acc.netreserve + (m.netreserve ?? 0),
                oschange: acc.oschange + (m.oschange ?? 0),
                cumpaid: acc.cumpaid + (m.cumpaid ?? 0),
            }),
            {
                transactionamount: 0,
                paidamount: 0,
                reservechange: 0,
                grossreserve: 0,
                netreserve: 0,
                oschange: 0,
                cumpaid: 0,
            }
        )
    }, [filteredMovements])

    const hasFilters = mvCoverageFilter || mvTreatyFilter
    const selectCls =
        'px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500'
    const toggleBtnCls = (active: boolean) =>
        `px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
            active
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-700'
        }`

    return (
        <div className="space-y-4">
            {/* View toggle + Filters */}
            <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-1 rounded-lg border border-gray-200 dark:border-slate-700 p-0.5">
                    <button
                        onClick={() => setViewMode('treaty')}
                        className={toggleBtnCls(viewMode === 'treaty')}
                    >
                        By Treaty
                    </button>
                    <button
                        onClick={() => setViewMode('overall')}
                        className={toggleBtnCls(viewMode === 'overall')}
                    >
                        Overall
                    </button>
                </div>
                {mvCoverageCodes.length > 1 && (
                    <div className="flex items-center gap-2">
                        <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                            Coverage:
                        </label>
                        <select
                            value={mvCoverageFilter}
                            onChange={(e) =>
                                setMvCoverageFilter(e.target.value)
                            }
                            className={selectCls}
                        >
                            <option value="">All</option>
                            {mvCoverageCodes.map((code) => (
                                <option key={code} value={code}>
                                    {getCoverageName(code)}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
                {viewMode === 'treaty' && mvTreatyCodes.length > 1 && (
                    <div className="flex items-center gap-2">
                        <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                            Treaty:
                        </label>
                        <select
                            value={mvTreatyFilter}
                            onChange={(e) => setMvTreatyFilter(e.target.value)}
                            className={selectCls}
                        >
                            <option value="">All</option>
                            {mvTreatyCodes.map((code) => (
                                <option key={code} value={code}>
                                    {code}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
                {hasFilters && (
                    <button
                        onClick={() => {
                            setMvCoverageFilter('')
                            setMvTreatyFilter('')
                        }}
                        className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                        Clear filters
                    </button>
                )}
                <span className="ml-auto text-xs text-gray-400 dark:text-gray-500">
                    {viewMode === 'overall'
                        ? `${aggregatedRows.length} aggregated row${aggregatedRows.length !== 1 ? 's' : ''} from ${filteredMovements.length} movement${filteredMovements.length !== 1 ? 's' : ''}`
                        : `${filteredMovements.length} movement${filteredMovements.length !== 1 ? 's' : ''}${hasFilters ? ` of ${movements.length}` : ''}`}
                </span>
            </div>

            {/* Overall summary cards */}
            <div className="grid grid-cols-3 gap-3">
                <InfoCard
                    label="Total Paid"
                    value={
                        <span className="font-mono">
                            {fmt(totals.paidamount)}
                        </span>
                    }
                />
                <InfoCard
                    label="Total Reserve Change"
                    value={
                        <span className="font-mono">
                            {fmt(totals.oschange)}
                        </span>
                    }
                />
                <InfoCard
                    label="Net Reserve"
                    value={
                        <span className="font-mono">
                            {fmt(totals.netreserve)}
                        </span>
                    }
                />
            </div>

            {/* Table — By Treaty view */}
            {viewMode === 'treaty' && (
                <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-700">
                    <table className="w-full">
                        <thead>
                            <tr>
                                <Th>Coverage</Th>
                                <Th>Transaction</Th>
                                <Th>Category</Th>
                                <Th>Treaty</Th>
                                <Th right>Opening Reserve</Th>
                                <Th right>Paid</Th>
                                <Th right>Reserve Change</Th>
                                <Th right>Net Reserve</Th>
                                <Th>Date</Th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredMovements.map((m) => (
                                <tr
                                    key={m.claimreservemovementid}
                                    className="hover:bg-indigo-50/20 dark:hover:bg-indigo-900/10 transition-colors"
                                >
                                    <Td>{getCoverageName(m.coveragecode)}</Td>
                                    <Td>
                                        {m.transactiontype ? (
                                            <span className="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                                                {m.transactiontype}
                                            </span>
                                        ) : (
                                            '—'
                                        )}
                                    </Td>
                                    <Td>{m.amountcategory ?? '—'}</Td>
                                    <Td mono>{m.treatycode ?? '—'}</Td>
                                    <Td right mono>
                                        {fmt(m.openingreservebalance)}
                                    </Td>
                                    <Td right mono>
                                        {fmt(m.paidamount)}
                                    </Td>
                                    <Td right mono>
                                        {fmt(m.oschange)}
                                    </Td>
                                    <Td right mono>
                                        {fmt(m.netreserve)}
                                    </Td>
                                    <Td muted>{m.reservedate ?? '—'}</Td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Table — Overall view (aggregated across treaties) */}
            {viewMode === 'overall' && (
                <div className="overflow-x-auto rounded-xl border border-indigo-200 dark:border-indigo-800/40">
                    <table className="w-full">
                        <thead>
                            <tr>
                                <Th>Coverage</Th>
                                <Th>Transaction</Th>
                                <Th>Category</Th>
                                <Th right>Opening Reserve</Th>
                                <Th right>Paid</Th>
                                <Th right>Reserve Change</Th>
                                <Th right>Net Reserve</Th>
                                <Th>Date</Th>
                            </tr>
                        </thead>
                        <tbody>
                            {aggregatedRows.map((row) => (
                                <tr
                                    key={row.key}
                                    className="hover:bg-indigo-50/20 dark:hover:bg-indigo-900/10 transition-colors"
                                >
                                    <Td>{getCoverageName(row.coveragecode)}</Td>
                                    <Td>
                                        {row.transactiontype ? (
                                            <span className="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                                                {row.transactiontype}
                                            </span>
                                        ) : (
                                            '—'
                                        )}
                                    </Td>
                                    <Td>{row.amountcategory ?? '—'}</Td>
                                    <Td right mono>
                                        {fmt(row.openingreservebalance)}
                                    </Td>
                                    <Td right mono>
                                        {fmt(row.paidamount)}
                                    </Td>
                                    <Td right mono>
                                        {fmt(row.oschange)}
                                    </Td>
                                    <Td right mono>
                                        {fmt(row.netreserve)}
                                    </Td>
                                    <Td muted>{row.reservedate ?? '—'}</Td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}

// ─── Empty Tab State ──────────────────────────────────────────────────────────

function EmptyTabState({
    icon: Icon,
    message,
}: {
    icon: React.FC<{ className?: string }>
    message: string
}) {
    return (
        <div className="flex flex-col items-center py-12 text-center">
            <div className="w-12 h-12 bg-gray-100 dark:bg-slate-800 rounded-xl flex items-center justify-center mb-3">
                <Icon className="w-6 h-6 text-gray-300 dark:text-gray-600" />
            </div>
            <p className="text-sm text-gray-400 dark:text-gray-500">
                {message}
            </p>
        </div>
    )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function ClaimDetailPage() {
    const { t } = useTranslation()
    const location = useLocation()
    const goBack = useGoBack('/reinsurance/enquiry/claims')

    const routeState = location.state as ClaimDetailRouteState | null
    const claim = routeState?.claim ?? null
    const policyid = routeState?.policyid ?? ''

    const [activeTab, setActiveTab] = useState('overview')

    // ── Master data queries ──
    const { data: statusMasterData } = useQuery({
        queryKey: [...queryKeys.masterData.all, 'REINSURANCESTATUS'],
        queryFn: () => getMasterKeywordValues(['REINSURANCESTATUS']),
        ...CACHE_TIMES.LONG,
    })

    const { data: reinsurerMasterData } = useQuery({
        queryKey: [...queryKeys.masterData.all, 'REINSURER_MASTER'],
        queryFn: async () => {
            const { companycode, regcode } = getSelectedConfig()
            const res = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_REINSURER_MASTER,
                { companycode, regcode }
            )
            return (
                res.data?.statusCode === 200 ? res.data.response : []
            ) as Array<{ reinsurercode: string; reinsurername: string }>
        },
        ...CACHE_TIMES.LONG,
    })

    // Coverage name resolution (policyid → productid → coverage names)
    const { getCoverageName, getCoverageNameAndCode } = useCoverageNames(
        policyid || claim?.policyid
    )

    const getLabel = useMemo(
        () => (code: string) =>
            statusMasterData
                ?.getValues('REINSURANCESTATUS')
                .find((v) => v.keywordvalue === code.toUpperCase())
                ?.keyworddisplay ?? code,
        [statusMasterData]
    )

    const getReinsurerName = useMemo(
        () => (code: string | null) => {
            if (!code) return '—'
            return (
                reinsurerMasterData?.find(
                    (r) => r.reinsurercode?.toUpperCase() === code.toUpperCase()
                )?.reinsurername ?? code
            )
        },
        [reinsurerMasterData]
    )

    // ── No claim data (direct URL access) ──
    if (!claim) {
        return (
            <div className="p-6">
                <RiPageHeader
                    title={t(
                        'reinsurance.enquiry.claims.detailTitle',
                        'Claim Details'
                    )}
                    subtitle=""
                    icon={ShieldAlert}
                    onBack={goBack}
                />
                <div className="mt-8 flex flex-col items-center py-16 text-center">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center mb-4">
                        <Info className="w-8 h-8 text-gray-300 dark:text-gray-600" />
                    </div>
                    <p className="text-base font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        No claim data
                    </p>
                    <p className="text-sm text-gray-400 dark:text-gray-500">
                        Please navigate from the Claims Enquiry search page.
                    </p>
                </div>
            </div>
        )
    }

    const claimTitle = claim.claimid ?? `#${claim.claimintimationid}`
    const subtitle = `${policyid ? `Policy: ${policyid}` : ''}${claim.claimtype ? ` — ${claim.claimtype}` : ''}`

    const tabs = [
        {
            id: 'overview',
            label: t('reinsurance.enquiry.claims.tabOverview', 'Overview'),
            icon: <Info className="w-4 h-4" />,
        },
        {
            id: 'covers',
            label: t('reinsurance.enquiry.claims.tabCovers', 'Cover Details'),
            icon: <BarChart2 className="w-4 h-4" />,
            badge: claim.coverdetail.length || undefined,
        },
        {
            id: 'recovery',
            label: t('reinsurance.enquiry.claims.tabRecovery', 'RI Recovery'),
            icon: <Users className="w-4 h-4" />,
            badge: claim.claimrecoverydetail.length || undefined,
        },
        {
            id: 'payments',
            label: t('reinsurance.enquiry.claims.tabPayments', 'Payments'),
            icon: <CheckCircle2 className="w-4 h-4" />,
            badge: claim.claimpayment?.length || undefined,
        },
        {
            id: 'pla',
            label: t('reinsurance.enquiry.claims.tabPLA', 'PLA'),
            icon: <FileText className="w-4 h-4" />,
            badge: claim.preliminarylossadvice?.length || undefined,
        },
        {
            id: 'reserves',
            label: t('reinsurance.enquiry.claims.tabReserves', 'Reserves'),
            icon: <Wallet className="w-4 h-4" />,
            badge:
                (claim.claimreserve?.length ?? 0) +
                    (claim.claimreservemovement?.length ?? 0) || undefined,
        },
    ]

    return (
        <div className="p-6">
            <RiPageHeader
                title={`${t('reinsurance.enquiry.claims.detailTitle', 'Claim')} ${claimTitle}`}
                subtitle={subtitle}
                icon={ShieldAlert}
                onBack={goBack}
            />

            <div className="mt-6 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                {/* Tabs */}
                <div className="border-b border-gray-200 dark:border-slate-700 px-4">
                    <Tabs
                        tabs={tabs}
                        activeTab={activeTab}
                        onChange={setActiveTab}
                        variant="underline"
                        size="sm"
                    />
                </div>

                {/* Tab Content */}
                <div className="p-5">
                    <TabPanel tabId="overview" activeTab={activeTab}>
                        <OverviewTab claim={claim} getLabel={getLabel} />
                    </TabPanel>
                    <TabPanel tabId="covers" activeTab={activeTab}>
                        <CoverDetailsTab
                            claim={claim}
                            getLabel={getLabel}
                            getCoverageNameAndCode={getCoverageNameAndCode}
                        />
                    </TabPanel>
                    <TabPanel tabId="recovery" activeTab={activeTab}>
                        <RIRecoveryTab
                            claim={claim}
                            getLabel={getLabel}
                            getCoverageName={getCoverageName}
                            getReinsurerName={getReinsurerName}
                        />
                    </TabPanel>
                    <TabPanel tabId="payments" activeTab={activeTab}>
                        <PaymentsTab
                            claim={claim}
                            getLabel={getLabel}
                            getCoverageName={getCoverageName}
                            getReinsurerName={getReinsurerName}
                        />
                    </TabPanel>
                    <TabPanel tabId="pla" activeTab={activeTab}>
                        <PLATab
                            claim={claim}
                            getLabel={getLabel}
                            getCoverageName={getCoverageName}
                            getReinsurerName={getReinsurerName}
                        />
                    </TabPanel>
                    <TabPanel tabId="reserves" activeTab={activeTab}>
                        <ReservesTab
                            claim={claim}
                            getLabel={getLabel}
                            getCoverageName={getCoverageName}
                            getCoverageNameAndCode={getCoverageNameAndCode}
                        />
                    </TabPanel>
                </div>
            </div>
        </div>
    )
}
