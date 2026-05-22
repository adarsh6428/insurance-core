/**
 * Claims Enquiry Page
 * Search by Policy ID → displays a list of claims in a table.
 * Each row has a ">" chevron to navigate to the Claim Detail page.
 */
import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
    Search,
    FileText,
    AlertCircle,
    Loader2,
    Tag,
    Info,
    ShieldAlert,
    ChevronRight,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { getMasterKeywordValues } from '@/services/masterDataService'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { IconButton } from '@/components/ui'

// ─── Types ────────────────────────────────────────────────────────────────────

interface ClaimReinsurerRecoveryDetail {
    claimreinsurerrecoverydetailid: number
    reinsurercode: string | null
    risicededpercent: number | null
    recoveryamount: number | null
    settlementid: string | null
    settlementstatus: string | null
}

interface ClaimRecoveryDetail {
    claimrecoverydetailid: number
    claimcoverdetailid: number | null
    claimpaymentreqid: number | null
    coveragecode: string | null
    treatycode: string | null
    treatytypecode: string | null
    treatysicededpercent: number | null
    recoveryamount: number | null
    claimreinsurerrecoverydetail: ClaimReinsurerRecoveryDetail[]
}

interface ClaimCoverDetail {
    claimcoverdetailid: number
    coveragecode: string | null
    estimatedloss: number | null
    estimatedlosscurrency: string | null
    lossdescription: string | null
    claimcoverstatus: string | null
}

interface ClaimPaymentDetail {
    claimpaymentdetailid: number
    claimpaymentreqid: string | null
    claimcoverdetailid: number | null
    coveragecode: string | null
    approvedamount: number | null
    approvaldate: string | null
    approvedby: string | null
    status: string | null
    remarks: string | null
}

interface ClaimReserve {
    claimreserveid: number
    claimcoverdetailid: number | null
    coveragecode: string | null
    treatycode: string | null
    treatytypecode: string | null
    amountcategory: string | null
    grossreserve: number | null
    recovery: number | null
    reservereleased: number | null
    netreserve: number | null
    reservedate: string | null
    status: string | null
    remarks: string | null
    closeddate: string | null
}

interface ClaimReserveMovement {
    claimreservemovementid: number
    claimreserveid: number
    claimcoverdetailid: number | null
    claimpaymentdetailid: number | null
    coveragecode: string | null
    transactiontype: string | null
    amountcategory: string | null
    treatycode: string | null
    treatytypecode: string | null
    treatysicededpercent: number | null
    transactionamount: number | null
    grossreserve: number | null
    openingreservebalance: number | null
    paidamount: number | null
    reservechange: number | null
    netreserve: number | null
    oschange: number | null
    cumpaid: number | null
    reservedate: string | null
    transactiondate: string | null
    remarks: string | null
}

interface PreliminaryLossAdvice {
    preliminarylossadviceid: number
    claimcoverdetailid: number | null
    coveragecode: string | null
    planumber: string | null
    treatycode: string | null
    treatytypecode: string | null
    reinsurercode: string | null
    treatysicededpercent: number | null
    risicededpercent: number | null
    estimatedrecoveryamount: number | null
    advicedate: string | null
    sentdate: string | null
    acknowledgeddate: string | null
    bordeauxsubmissiondate: string | null
    status: string | null
    remarks: string | null
}

export interface ClaimDetail {
    claimintimationid: number
    claimid: string | null
    policyid: string | null
    notificationdate: string | null
    dateofloss: string | null
    claimstatus: string | null
    claimtype: string | null
    causeofloss: string | null
    currencycode: string | null
    countrycode: string | null
    accountingperiod: string | null
    coverdetail: ClaimCoverDetail[]
    claimrecoverydetail: ClaimRecoveryDetail[]
    claimpayment: ClaimPaymentDetail[] | null
    claimreserve: ClaimReserve[] | null
    claimreservemovement: ClaimReserveMovement[] | null
    preliminarylossadvice: PreliminaryLossAdvice[] | null
}

interface GetClaimDetailsResponse {
    claimdetail: ClaimDetail[]
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (val?: number | null, decimals = 2): string => {
    if (val == null) return '—'
    return new Intl.NumberFormat('en-IN', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    }).format(val)
}

const claimStatusColors: Record<string, string> = {
    OPEN: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
    REGISTERED:
        'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
    APPROVED:
        'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300',
    CLOSED: 'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400',
    REJECTED: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300',
    PENDING:
        'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
    SETTLED:
        'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300',
    IN_PROGRESS:
        'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function ClaimsEnquiryPage() {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const { data: statusMasterData } = useQuery({
        queryKey: [...queryKeys.masterData.all, 'REINSURANCESTATUS'],
        queryFn: () => getMasterKeywordValues(['REINSURANCESTATUS']),
        ...CACHE_TIMES.LONG,
    })

    const getLabel = useMemo(
        () => (code: string) =>
            statusMasterData
                ?.getValues('REINSURANCESTATUS')
                .find((v) => v.keywordvalue === code.toUpperCase())
                ?.keyworddisplay ?? code,
        [statusMasterData]
    )

    const [policyid, setPolicyid] = useState('')
    const [claimid, setClaimid] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [claims, setClaims] = useState<ClaimDetail[]>([])
    const [searched, setSearched] = useState(false)

    const handleSearch = async () => {
        if (!policyid.trim()) {
            setError(
                t(
                    'reinsurance.enquiry.claims.policyIdRequired',
                    'Please enter a Policy ID to search'
                )
            )
            return
        }
        setLoading(true)
        setError(null)
        setClaims([])
        setSearched(false)
        try {
            const payload: {
                policyid: string
                claimid?: string
                inforequired: Record<string, boolean>
            } = {
                policyid: policyid.trim(),
                inforequired: {
                    APPROVALDETAIL: true,
                    RECOVERYDETAIL: true,
                    PAYMENTDETAIL: true,
                    RESERVEINFO: true,
                    PRELIMINARYLOSSADVICE: true,
                },
            }
            if (claimid.trim()) payload.claimid = claimid.trim()

            const res = await apiClient.post<{
                statusCode: number
                response: GetClaimDetailsResponse
            }>(API_ENDPOINTS.REINSURANCE.GET_CLAIM_DETAILS, payload)

            if (res.data.statusCode === 200) {
                setClaims(res.data.response?.claimdetail ?? [])
                setSearched(true)
            } else {
                setError(
                    t(
                        'reinsurance.enquiry.claims.fetchFailed',
                        'Failed to fetch claim details'
                    )
                )
                setSearched(true)
            }
        } catch (e: unknown) {
            setError(
                e instanceof Error
                    ? e.message
                    : t(
                          'reinsurance.enquiry.claims.fetchFailed',
                          'Failed to fetch claim details'
                      )
            )
        } finally {
            setLoading(false)
        }
    }

    const handleViewClaim = (claim: ClaimDetail) => {
        navigate(`/reinsurance/enquiry/claims/${claim.claimintimationid}`, {
            state: {
                claim,
                policyid: policyid.trim(),
            },
        })
    }

    const hasClaims = claims.length > 0

    return (
        <div className="min-h-full bg-gray-50/50 dark:bg-slate-950/50">
            <div className="max-w-7xl mx-auto p-6 space-y-6">
                {/* ── Page title ── */}
                <div className="flex items-start gap-4">
                    <div className="p-3 bg-gradient-to-br from-rose-500 to-rose-600 rounded-2xl shadow-lg shadow-rose-500/20">
                        <ShieldAlert className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                            {t(
                                'reinsurance.enquiry.claims.title',
                                'Claims Enquiry'
                            )}
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                            {t(
                                'reinsurance.enquiry.claims.subtitle',
                                'Search claims by Policy ID and view detailed RI recovery information'
                            )}
                        </p>
                    </div>
                </div>

                {/* ── Search card ── */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-700 shadow-sm p-6">
                    <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-4">
                        Search Criteria
                    </p>
                    <div className="flex flex-wrap gap-4 items-end">
                        <div className="flex-1 min-w-[240px]">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                Policy ID{' '}
                                <span className="text-red-500 ml-0.5">*</span>
                            </label>
                            <div className="relative">
                                <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input
                                    type="text"
                                    value={policyid}
                                    onChange={(e) =>
                                        setPolicyid(e.target.value)
                                    }
                                    onKeyDown={(e) =>
                                        e.key === 'Enter' && handleSearch()
                                    }
                                    placeholder="e.g. POL000000001184"
                                    className="w-full pl-9 pr-4 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent transition"
                                />
                            </div>
                        </div>
                        <div className="flex-1 min-w-[200px]">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                Claim ID{' '}
                                <span className="text-xs text-gray-400 ml-2 font-normal">
                                    optional
                                </span>
                            </label>
                            <div className="relative">
                                <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input
                                    type="text"
                                    value={claimid}
                                    onChange={(e) => setClaimid(e.target.value)}
                                    onKeyDown={(e) =>
                                        e.key === 'Enter' && handleSearch()
                                    }
                                    placeholder="e.g. CLM00001"
                                    className="w-full pl-9 pr-4 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent transition"
                                />
                            </div>
                        </div>
                        <button
                            onClick={handleSearch}
                            disabled={loading}
                            className="flex items-center gap-2 px-6 py-2.5 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl shadow-sm shadow-rose-500/30 transition-all"
                        >
                            {loading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Search className="w-4 h-4" />
                            )}
                            {loading ? 'Searching…' : 'Search'}
                        </button>
                    </div>
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500">
                        <Info className="w-3 h-3" />
                        Leave Claim ID blank to view all claims for the policy
                    </p>
                </div>

                {/* ── Error ── */}
                {error && (
                    <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-700 dark:text-red-400">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        {error}
                    </div>
                )}

                {/* ── Empty state ── */}
                {searched && !hasClaims && !error && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-700 p-16 flex flex-col items-center text-center">
                        <div className="w-16 h-16 bg-gray-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center mb-4">
                            <ShieldAlert className="w-8 h-8 text-gray-300 dark:text-gray-600" />
                        </div>
                        <p className="text-base font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            No claims found
                        </p>
                        <p className="text-sm text-gray-400 dark:text-gray-500">
                            No RI claim records found for policy{' '}
                            <span className="font-mono font-medium">
                                {policyid}
                            </span>
                            {claimid && (
                                <>
                                    {' '}
                                    with claim ID{' '}
                                    <span className="font-mono font-medium">
                                        {claimid}
                                    </span>
                                </>
                            )}
                        </p>
                    </div>
                )}

                {/* ── Claims Table ── */}
                {hasClaims && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                        <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 dark:border-slate-700/60 bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-400">
                            <ShieldAlert className="w-4 h-4" />
                            <h3 className="text-sm font-semibold">Claims</h3>
                            <span className="ml-auto text-xs bg-white/60 dark:bg-slate-900/60 px-2.5 py-0.5 rounded-full font-medium">
                                {claims.length} claim
                                {claims.length !== 1 ? 's' : ''}
                            </span>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr>
                                        <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide bg-gray-50/80 dark:bg-slate-800/60 border-b border-gray-200 dark:border-slate-700 text-left">
                                            Claim ID
                                        </th>
                                        <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide bg-gray-50/80 dark:bg-slate-800/60 border-b border-gray-200 dark:border-slate-700 text-left">
                                            Status
                                        </th>
                                        <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide bg-gray-50/80 dark:bg-slate-800/60 border-b border-gray-200 dark:border-slate-700 text-left">
                                            Type
                                        </th>
                                        <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide bg-gray-50/80 dark:bg-slate-800/60 border-b border-gray-200 dark:border-slate-700 text-left">
                                            Date of Loss
                                        </th>
                                        <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide bg-gray-50/80 dark:bg-slate-800/60 border-b border-gray-200 dark:border-slate-700 text-left">
                                            Notification
                                        </th>
                                        <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide bg-gray-50/80 dark:bg-slate-800/60 border-b border-gray-200 dark:border-slate-700 text-left">
                                            Cause
                                        </th>
                                        <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide bg-gray-50/80 dark:bg-slate-800/60 border-b border-gray-200 dark:border-slate-700 text-right">
                                            Est. Loss
                                        </th>
                                        <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide bg-gray-50/80 dark:bg-slate-800/60 border-b border-gray-200 dark:border-slate-700 text-right">
                                            RI Recovery
                                        </th>
                                        <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide bg-gray-50/80 dark:bg-slate-800/60 border-b border-gray-200 dark:border-slate-700 w-12"></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {claims.map((claim) => {
                                        const totalEstimated =
                                            claim.coverdetail.reduce(
                                                (s, c) =>
                                                    s + (c.estimatedloss ?? 0),
                                                0
                                            )
                                        const totalRecovery =
                                            claim.claimrecoverydetail.reduce(
                                                (s, r) =>
                                                    s + (r.recoveryamount ?? 0),
                                                0
                                            )
                                        const statusCls =
                                            claimStatusColors[
                                                (
                                                    claim.claimstatus ?? ''
                                                ).toUpperCase()
                                            ] ??
                                            'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400'

                                        return (
                                            <tr
                                                key={claim.claimintimationid}
                                                className="hover:bg-gray-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                                                onClick={() =>
                                                    handleViewClaim(claim)
                                                }
                                            >
                                                <td className="px-4 py-3 text-sm font-mono font-semibold text-gray-900 dark:text-white border-b border-gray-100 dark:border-slate-700/60">
                                                    {claim.claimid ??
                                                        `#${claim.claimintimationid}`}
                                                </td>
                                                <td className="px-4 py-3 text-sm border-b border-gray-100 dark:border-slate-700/60">
                                                    <span
                                                        className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${statusCls}`}
                                                    >
                                                        {getLabel(
                                                            claim.claimstatus ??
                                                                ''
                                                        )}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 border-b border-gray-100 dark:border-slate-700/60">
                                                    {claim.claimtype ?? '—'}
                                                </td>
                                                <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-slate-700/60 whitespace-nowrap">
                                                    {claim.dateofloss ?? '—'}
                                                </td>
                                                <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-slate-700/60 whitespace-nowrap">
                                                    {claim.notificationdate ??
                                                        '—'}
                                                </td>
                                                <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-slate-700/60">
                                                    {claim.causeofloss ?? '—'}
                                                </td>
                                                <td className="px-4 py-3 text-sm font-mono text-right text-amber-600 dark:text-amber-400 font-semibold border-b border-gray-100 dark:border-slate-700/60 whitespace-nowrap">
                                                    {fmt(totalEstimated)}
                                                </td>
                                                <td className="px-4 py-3 text-sm font-mono text-right text-emerald-600 dark:text-emerald-400 font-semibold border-b border-gray-100 dark:border-slate-700/60 whitespace-nowrap">
                                                    {fmt(totalRecovery)}
                                                </td>
                                                <td className="px-4 py-3 border-b border-gray-100 dark:border-slate-700/60">
                                                    <IconButton
                                                        icon={<ChevronRight />}
                                                        variant="ghost"
                                                        size="sm"
                                                        className="text-gray-400 hover:text-rose-600 dark:hover:text-rose-400"
                                                        aria-label="View claim details"
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            handleViewClaim(
                                                                claim
                                                            )
                                                        }}
                                                    />
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
