/**
 * Policy Enquiry Page
 * Search and view RI cession details for a placed policy.
 */
import { useState, createContext, useContext } from 'react'
import {
    Search,
    FileText,
    ChevronDown,
    ChevronRight,
    AlertCircle,
    Loader2,
    Users,
    BarChart2,
    Tag,
    Info,
    Layers,
    AlignJustify,
    LayoutList,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { apiClient } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'

const CompactCtx = createContext(false)
const useCompact = () => useContext(CompactCtx)

// ─── Types ────────────────────────────────────────────────────────────────────

interface ReinsurerDistribution {
    reinsurercode: string
    reinsurername: string
    brokercode: string | null
    brokername: string | null
    reinsurerrole: string
    settlementwith: string
    sharingpercentage: number
    rate: number
    ratetype: string
    ogrpremium: number
    cededpremium: number
    earningtype: string
    earningamount: number
    commissionamount: number
    brokerageamount: number
    nettoreinsurer: number
}

interface CedingDetail {
    sequence: number
    programtreatymapid: number
    treatycode: string
    treatyname: string | null
    treatytype: string
    treatytypename: string
    currencycode: string
    sisharepercentage: number
    cededsuminsured: number | null
    retainedsuminsured: number | null
    ogrpremium: number
    cededpremium: number | null
    retainedpremium: number | null
    earningtype: string
    earningamount: number
    commissionamount: number
    brokerageamount: number
    netpremiumtoreinsurer: number
    reinsurerdistribution: ReinsurerDistribution[]
}

interface FacLayerTreaty {
    treatytype: string
    cessionpercentage: number
    ogrpremium: number
    commissionamount: number
    brokerageamount: number
    nettoreinsurer: number
    reinsurerdistribution: ReinsurerDistribution[]
}

interface FacLayerDetail {
    layersequence: number
    deductible: number
    layerlimit: number
    layerpremium: number | null
    treaties: FacLayerTreaty[]
}

interface FacPropDetail {
    facsuminsured: number
    ogrpremium: number
    commissionamount: number
    brokerageamount: number
    nettoreinsurer: number
    reinsurerdistribution: ReinsurerDistribution[]
}

interface FacNonPropDetail {
    facsuminsured: number
    ogrpremium: number
    layers: FacLayerDetail[]
}

interface FacDetails {
    facarrangementid: number
    status: string
    facplacementtype: string
    totalfacsi: number
    totalogrpremium: number
    facprop: FacPropDetail | null
    facnonprop: FacNonPropDetail | null
}

interface ProgramCession {
    riproductgroupcode: string
    riproductgroupname: string
    programgroupcode: string
    programgroupname: string
    cessiongroupcode: string
    cessiongroupname: string
    programcode: string
    programname: string
    cessionvariation: string | null
    cessiongroupid: number
    cessionprogramgroupid: number | null
    suminsured: number
    grosspremium: number
    cededsuminsured: number
    retainedsuminsured: number
    cededpremium: number
    retainedpremium: number
    commissionamount: number
    brokerageamount: number
    netpremiumtoreinsurer: number
    isfaceligible: boolean
    facdetails: FacDetails | null
    cedingdetail: CedingDetail[]
}

interface PolicyTransaction {
    policyid: string
    productid: number
    lob: string
    transactioncode: string
    programcessions: ProgramCession[]
}

interface GetPolicyCessionDetailsResponse {
    policyid: string
    transactions: PolicyTransaction[]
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

// ─── UI Primitives ────────────────────────────────────────────────────────────

const Th = ({
    children,
    right,
}: {
    children: React.ReactNode
    right?: boolean
}) => {
    const compact = useCompact()
    return (
        <th
            className={`${compact ? 'px-2 py-1' : 'px-3 py-2.5'} text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide bg-gray-50/80 dark:bg-slate-800/60 border-b border-gray-200 dark:border-slate-700 whitespace-nowrap ${right ? 'text-right' : 'text-left'}`}
        >
            {children}
        </th>
    )
}

const Td = ({
    children,
    right,
    mono,
    muted,
}: {
    children: React.ReactNode
    right?: boolean
    mono?: boolean
    muted?: boolean
}) => {
    const compact = useCompact()
    return (
        <td
            className={`${compact ? 'px-2 py-1 text-xs' : 'px-3 py-2.5 text-sm'} border-b border-gray-100 dark:border-slate-700/60 whitespace-nowrap ${right ? 'text-right' : 'text-left'} ${mono ? 'font-mono' : ''} ${muted ? 'text-gray-400 dark:text-gray-500' : 'text-gray-800 dark:text-gray-200'}`}
        >
            {children}
        </td>
    )
}

const StatCard = ({
    label,
    value,
    sub,
    color,
}: {
    label: string
    value: string
    sub?: string
    color: 'blue' | 'emerald' | 'amber' | 'rose' | 'violet'
}) => {
    const compact = useCompact()
    const colors = {
        blue: 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/10 text-blue-700 dark:text-blue-300',
        emerald:
            'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/10 text-emerald-700 dark:text-emerald-300',
        amber: 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/10 text-amber-700 dark:text-amber-300',
        rose: 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-900/10 text-rose-700 dark:text-rose-300',
        violet: 'border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-900/10 text-violet-700 dark:text-violet-300',
    }
    return (
        <div
            className={`rounded-lg border ${compact ? 'px-3 py-2' : 'p-4 rounded-xl'} ${colors[color]}`}
        >
            <p
                className={`font-medium opacity-70 ${compact ? 'text-[10px] mb-0.5' : 'text-xs mb-1'}`}
            >
                {label}
            </p>
            <p
                className={`font-bold font-mono ${compact ? 'text-sm' : 'text-lg'}`}
            >
                {value}
            </p>
            {sub && (
                <p
                    className={`opacity-60 ${compact ? 'text-[10px]' : 'text-xs mt-0.5'}`}
                >
                    {sub}
                </p>
            )}
        </div>
    )
}

const TreatyTypeBadge = ({ type }: { type: string }) => {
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

// ─── Reinsurer Distribution Sub-table ─────────────────────────────────────────

const ReinsurerTable = ({ rows }: { rows: ReinsurerDistribution[] }) => {
    if (rows.length === 0) return null
    return (
        <div className="mt-1 ml-6 border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden">
            <table className="w-full text-xs">
                <thead>
                    <tr>
                        <Th>Reinsurer</Th>
                        <Th>Role</Th>
                        <Th>Broker</Th>
                        <Th right>Share %</Th>
                        <Th right>Rate</Th>
                        <Th right>OGR Premium</Th>
                        <Th right>Ceded Premium</Th>
                        <Th right>Commission</Th>
                        <Th right>Brokerage</Th>
                        <Th right>Net to RI</Th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r, i) => (
                        <tr
                            key={i}
                            className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors"
                        >
                            <td className="px-3 py-2 border-b border-gray-100 dark:border-slate-700/60">
                                <div className="font-medium text-gray-800 dark:text-gray-200">
                                    {r.reinsurername}
                                </div>
                                <div className="text-gray-400 dark:text-gray-500 font-mono">
                                    {r.reinsurercode}
                                </div>
                            </td>
                            <td className="px-3 py-2 border-b border-gray-100 dark:border-slate-700/60">
                                <span
                                    className={`px-2 py-0.5 rounded text-xs font-medium ${r.reinsurerrole === 'leader' ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300' : 'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400'}`}
                                >
                                    {r.reinsurerrole}
                                </span>
                            </td>
                            <td className="px-3 py-2 border-b border-gray-100 dark:border-slate-700/60 text-gray-500 dark:text-gray-400">
                                {r.brokername ?? '—'}
                            </td>
                            <td className="px-3 py-2 border-b border-gray-100 dark:border-slate-700/60 text-right font-mono text-gray-700 dark:text-gray-300">
                                {fmtPct(r.sharingpercentage)}
                            </td>
                            <td className="px-3 py-2 border-b border-gray-100 dark:border-slate-700/60 text-right font-mono text-gray-700 dark:text-gray-300">
                                {fmtPct(r.rate)}
                            </td>
                            <td className="px-3 py-2 border-b border-gray-100 dark:border-slate-700/60 text-right font-mono text-gray-700 dark:text-gray-300">
                                {fmt(r.ogrpremium)}
                            </td>
                            <td className="px-3 py-2 border-b border-gray-100 dark:border-slate-700/60 text-right font-mono text-blue-700 dark:text-blue-400">
                                {fmt(r.cededpremium)}
                            </td>
                            <td className="px-3 py-2 border-b border-gray-100 dark:border-slate-700/60 text-right font-mono text-amber-700 dark:text-amber-400">
                                {fmt(r.commissionamount)}
                            </td>
                            <td className="px-3 py-2 border-b border-gray-100 dark:border-slate-700/60 text-right font-mono text-violet-700 dark:text-violet-400">
                                {fmt(r.brokerageamount)}
                            </td>
                            <td className="px-3 py-2 border-b border-gray-100 dark:border-slate-700/60 text-right font-mono text-rose-700 dark:text-rose-400">
                                {fmt(r.nettoreinsurer)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

// ─── Ceding Detail Table ───────────────────────────────────────────────────────

const CedingDetailTable = ({ rows }: { rows: CedingDetail[] }) => {
    const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set())

    const toggle = (seq: number) =>
        setExpandedRows((prev) => {
            const n = new Set(prev)
            if (n.has(seq)) n.delete(seq)
            else n.add(seq)
            return n
        })

    return (
        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-700">
            <table className="w-full">
                <thead>
                    <tr>
                        <Th>#</Th>
                        <Th>Treaty</Th>
                        <Th>Type</Th>
                        <Th>Currency</Th>
                        <Th right>SI Share %</Th>
                        <Th right>Ceded SI</Th>
                        <Th right>OGR Premium</Th>
                        <Th right>Ceded Premium</Th>
                        <Th right>Retained Premium</Th>
                        <Th right>Commission</Th>
                        <Th right>Brokerage</Th>
                        <Th right>Net to RI</Th>
                        <Th></Th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((d) => {
                        const hasDistribution =
                            d.reinsurerdistribution.length > 0
                        const isExpanded = expandedRows.has(d.sequence)
                        return (
                            <>
                                <tr
                                    key={d.sequence}
                                    className={`hover:bg-gray-50 dark:hover:bg-slate-800/40 transition-colors ${d.treatytype === 'NETRETENTION' ? 'bg-emerald-50/30 dark:bg-emerald-900/5' : ''}`}
                                >
                                    <Td muted mono>
                                        {d.sequence}
                                    </Td>
                                    <Td>
                                        <div className="font-mono font-medium text-gray-900 dark:text-white text-xs">
                                            {d.treatycode}
                                        </div>
                                        {d.treatyname && (
                                            <div className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                                                {d.treatyname}
                                            </div>
                                        )}
                                    </Td>
                                    <Td>
                                        <TreatyTypeBadge type={d.treatytype} />
                                    </Td>
                                    <Td muted mono>
                                        {d.currencycode}
                                    </Td>
                                    <Td right mono>
                                        {fmtPct(d.sisharepercentage)}
                                    </Td>
                                    <Td right mono>
                                        {fmt(d.cededsuminsured)}
                                    </Td>
                                    <Td right mono>
                                        {fmt(d.ogrpremium)}
                                    </Td>
                                    <Td right mono>
                                        {fmt(d.cededpremium)}
                                    </Td>
                                    <Td right mono>
                                        {fmt(d.retainedpremium)}
                                    </Td>
                                    <Td right mono>
                                        {fmt(d.commissionamount)}
                                    </Td>
                                    <Td right mono>
                                        {fmt(d.brokerageamount)}
                                    </Td>
                                    <Td right mono>
                                        {fmt(d.netpremiumtoreinsurer)}
                                    </Td>
                                    <Td>
                                        {hasDistribution && (
                                            <button
                                                onClick={() =>
                                                    toggle(d.sequence)
                                                }
                                                className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline"
                                            >
                                                <Users className="w-3 h-3" />
                                                {d.reinsurerdistribution.length}
                                                {isExpanded ? (
                                                    <ChevronDown className="w-3 h-3" />
                                                ) : (
                                                    <ChevronRight className="w-3 h-3" />
                                                )}
                                            </button>
                                        )}
                                    </Td>
                                </tr>
                                {isExpanded && hasDistribution && (
                                    <tr key={`dist-${d.sequence}`}>
                                        <td
                                            colSpan={13}
                                            className="px-3 py-2 bg-blue-50/30 dark:bg-blue-900/5 border-b border-gray-100 dark:border-slate-700/60"
                                        >
                                            <ReinsurerTable
                                                rows={d.reinsurerdistribution}
                                            />
                                        </td>
                                    </tr>
                                )}
                            </>
                        )
                    })}
                </tbody>
            </table>
        </div>
    )
}

// ─── FAC Section ──────────────────────────────────────────────────────────────

const FacStatusBadge = ({ status }: { status: string | null }) => {
    if (!status) return null
    const cfg: Record<string, string> = {
        PLACED: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        PENDING:
            'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        DRAFT: 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-600',
    }
    const cls = cfg[status.toUpperCase()] ?? cfg.DRAFT
    return (
        <span
            className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold border ${cls}`}
        >
            {status}
        </span>
    )
}

const FacSection = ({ facdetails }: { facdetails: FacDetails }) => {
    const { facprop, facnonprop } = facdetails

    return (
        <div className="border border-amber-200 dark:border-amber-800/50 rounded-xl overflow-hidden">
            {/* FAC header */}
            <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 bg-amber-50 dark:bg-amber-900/10 border-b border-amber-200 dark:border-amber-800/50">
                <Layers className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide">
                    Facultative Placement
                </span>
                <FacStatusBadge status={facdetails.status} />
                <span className="text-xs text-amber-600 dark:text-amber-500">
                    Type:{' '}
                    <span className="font-semibold">
                        {facdetails.facplacementtype}
                    </span>
                </span>
                <span className="text-xs text-amber-600 dark:text-amber-500">
                    Total FAC SI:{' '}
                    <span className="font-mono font-semibold">
                        {fmt(facdetails.totalfacsi)}
                    </span>
                </span>
                <span className="text-xs text-amber-600 dark:text-amber-500">
                    OGR Prem:{' '}
                    <span className="font-mono font-semibold">
                        {fmt(facdetails.totalogrpremium)}
                    </span>
                </span>
            </div>

            <div className="p-4 space-y-5 bg-white dark:bg-slate-900">
                {/* Proportionate FAC */}
                {facprop && (
                    <div>
                        <div className="flex flex-wrap items-center gap-3 mb-2">
                            <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                                Proportionate (FACPROP)
                            </span>
                            <span className="text-xs text-gray-400 dark:text-gray-500">
                                SI:{' '}
                                <span className="font-mono">
                                    {fmt(facprop.facsuminsured)}
                                </span>
                            </span>
                            <span className="text-xs text-gray-400 dark:text-gray-500">
                                OGR:{' '}
                                <span className="font-mono">
                                    {fmt(facprop.ogrpremium)}
                                </span>
                            </span>
                            <span className="text-xs text-gray-400 dark:text-gray-500">
                                Comm:{' '}
                                <span className="font-mono text-amber-600 dark:text-amber-400">
                                    {fmt(facprop.commissionamount)}
                                </span>
                            </span>
                            <span className="text-xs text-gray-400 dark:text-gray-500">
                                Net to RI:{' '}
                                <span className="font-mono text-rose-600 dark:text-rose-400">
                                    {fmt(facprop.nettoreinsurer)}
                                </span>
                            </span>
                        </div>
                        {facprop.reinsurerdistribution.length > 0 && (
                            <ReinsurerTable
                                rows={facprop.reinsurerdistribution}
                            />
                        )}
                    </div>
                )}

                {/* Non-Proportionate FAC */}
                {facnonprop && facnonprop.layers.length > 0 && (
                    <div>
                        <div className="flex flex-wrap items-center gap-3 mb-3">
                            <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                                Non-Proportionate (FACNONPROP)
                            </span>
                            <span className="text-xs text-gray-400 dark:text-gray-500">
                                SI:{' '}
                                <span className="font-mono">
                                    {fmt(facnonprop.facsuminsured)}
                                </span>
                            </span>
                            <span className="text-xs text-gray-400 dark:text-gray-500">
                                OGR:{' '}
                                <span className="font-mono">
                                    {fmt(facnonprop.ogrpremium)}
                                </span>
                            </span>
                        </div>
                        <div className="space-y-3">
                            {facnonprop.layers.map((layer) => (
                                <div
                                    key={layer.layersequence}
                                    className="border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden"
                                >
                                    {/* Layer header */}
                                    <div className="flex flex-wrap items-center gap-3 px-3 py-2 bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                                        <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                                            Layer {layer.layersequence}
                                        </span>
                                        <span className="text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800 font-mono">
                                            {fmt(layer.layerlimit, 0)} XS{' '}
                                            {fmt(layer.deductible, 0)}
                                        </span>
                                        {layer.layerpremium != null && (
                                            <span className="text-xs text-gray-500 dark:text-gray-400">
                                                Layer Prem:{' '}
                                                <span className="font-mono">
                                                    {fmt(layer.layerpremium)}
                                                </span>
                                            </span>
                                        )}
                                    </div>
                                    {/* Treaties */}
                                    <div className="divide-y divide-gray-100 dark:divide-slate-700">
                                        {layer.treaties.map((treaty, tIdx) => (
                                            <div
                                                key={tIdx}
                                                className="px-3 py-3"
                                            >
                                                <div className="flex flex-wrap items-center gap-3 mb-2">
                                                    <span className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                                        Treaty {tIdx + 1}
                                                    </span>
                                                    <TreatyTypeBadge
                                                        type={treaty.treatytype}
                                                    />
                                                    <span className="text-xs text-gray-400 dark:text-gray-500">
                                                        Cession:{' '}
                                                        <span className="font-mono">
                                                            {fmtPct(
                                                                treaty.cessionpercentage
                                                            )}
                                                        </span>
                                                    </span>
                                                    <span className="text-xs text-gray-400 dark:text-gray-500">
                                                        OGR:{' '}
                                                        <span className="font-mono">
                                                            {fmt(
                                                                treaty.ogrpremium
                                                            )}
                                                        </span>
                                                    </span>
                                                    <span className="text-xs text-gray-400 dark:text-gray-500">
                                                        Comm:{' '}
                                                        <span className="font-mono text-amber-600 dark:text-amber-400">
                                                            {fmt(
                                                                treaty.commissionamount
                                                            )}
                                                        </span>
                                                    </span>
                                                    <span className="text-xs text-gray-400 dark:text-gray-500">
                                                        Net to RI:{' '}
                                                        <span className="font-mono text-rose-600 dark:text-rose-400">
                                                            {fmt(
                                                                treaty.nettoreinsurer
                                                            )}
                                                        </span>
                                                    </span>
                                                </div>
                                                {treaty.reinsurerdistribution
                                                    .length > 0 && (
                                                    <ReinsurerTable
                                                        rows={
                                                            treaty.reinsurerdistribution
                                                        }
                                                    />
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

// ─── Program Cession Card ──────────────────────────────────────────────────────

const ProgramCessionCard = ({
    cession,
    index,
}: {
    cession: ProgramCession
    index: number
}) => {
    const [isOpen, setIsOpen] = useState(false)
    const compact = useCompact()

    const regularRows = cession.cedingdetail.filter(
        (d) => !['FACPROP', 'FACNONPROP'].includes(d.treatytype)
    )
    const hasFac = cession.facdetails != null

    return (
        <div className="border border-gray-200 dark:border-slate-700 rounded-2xl overflow-hidden">
            {/* Header */}
            <button
                onClick={() => setIsOpen((v) => !v)}
                className="w-full flex items-center gap-3 px-5 py-4 bg-gradient-to-r from-gray-50 to-white dark:from-slate-800/60 dark:to-slate-900 hover:from-blue-50 dark:hover:from-blue-900/10 transition-colors text-left group"
            >
                <div
                    className={`p-1.5 rounded-lg transition-colors ${isOpen ? 'bg-blue-100 dark:bg-blue-900/40' : 'bg-gray-200 dark:bg-slate-700 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/40'}`}
                >
                    {isOpen ? (
                        <ChevronDown className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
                    )}
                </div>

                <div className="flex flex-1 flex-wrap items-center gap-x-5 gap-y-1.5">
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400 font-mono">
                            #{index + 1}
                        </span>
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">
                            {cession.cessiongroupname}
                        </span>
                        <span className="text-xs text-gray-400 dark:text-gray-500">
                            ·
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                            {cession.programname}
                        </span>
                        <span className="text-xs bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-gray-400 px-2 py-0.5 rounded font-mono">
                            {cession.programcode}
                        </span>
                    </div>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
                        <span className="text-gray-500">
                            SI{' '}
                            <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                                {fmt(cession.suminsured)}
                            </span>
                        </span>
                        <span className="text-gray-500">
                            GWP{' '}
                            <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                                {fmt(cession.grosspremium)}
                            </span>
                        </span>
                        <span className="text-gray-500">
                            Ceded{' '}
                            <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                                {fmt(cession.cededpremium)}
                            </span>
                        </span>
                        <span className="text-gray-500">
                            Retained{' '}
                            <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                                {fmt(cession.retainedpremium)}
                            </span>
                        </span>
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                        {cession.isfaceligible && (
                            <span className="text-xs bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded font-medium">
                                FAC Eligible
                            </span>
                        )}
                        {cession.facdetails?.status && (
                            <FacStatusBadge
                                status={cession.facdetails.status}
                            />
                        )}
                        <span className="text-xs text-gray-400">
                            {regularRows.length} treat
                            {regularRows.length !== 1 ? 'ies' : 'y'}
                        </span>
                    </div>
                </div>
            </button>

            {isOpen && (
                <div
                    className={`border-t border-gray-100 dark:border-slate-700/60 bg-white dark:bg-slate-900 ${compact ? 'px-3 py-3 space-y-3' : 'px-5 py-5 space-y-5'}`}
                >
                    {/* Group info */}
                    <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                        <span>
                            RI Product Group:{' '}
                            <span className="text-gray-700 dark:text-gray-300 font-medium">
                                {cession.riproductgroupname}
                            </span>
                        </span>
                        <span>
                            Program Group:{' '}
                            <span className="text-gray-700 dark:text-gray-300 font-medium">
                                {cession.programgroupname}
                            </span>
                        </span>
                        <span>
                            Cession Group:{' '}
                            <span className="font-mono text-gray-700 dark:text-gray-300">
                                {cession.cessiongroupcode}
                            </span>
                        </span>
                    </div>

                    {/* Financial summary */}
                    {compact ? (
                        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs bg-gray-50 dark:bg-slate-800/50 rounded-lg px-3 py-2">
                            {[
                                {
                                    label: 'SI',
                                    value: fmt(cession.suminsured),
                                    color: 'text-gray-700 dark:text-gray-300',
                                },
                                {
                                    label: 'Ceded SI',
                                    value: fmt(cession.cededsuminsured),
                                    color: 'text-blue-700 dark:text-blue-400',
                                },
                                {
                                    label: 'GWP',
                                    value: fmt(cession.grosspremium),
                                    color: 'text-gray-700 dark:text-gray-300',
                                },
                                {
                                    label: 'Ceded Prem',
                                    value: fmt(cession.cededpremium),
                                    color: 'text-blue-700 dark:text-blue-400',
                                },
                                {
                                    label: 'Retained',
                                    value: fmt(cession.retainedpremium),
                                    color: 'text-emerald-700 dark:text-emerald-400',
                                },
                                {
                                    label: 'Comm',
                                    value: fmt(cession.commissionamount),
                                    color: 'text-amber-700 dark:text-amber-400',
                                },
                                {
                                    label: 'Brokerage',
                                    value: fmt(cession.brokerageamount),
                                    color: 'text-violet-700 dark:text-violet-400',
                                },
                                {
                                    label: 'Net to RI',
                                    value: fmt(cession.netpremiumtoreinsurer),
                                    color: 'text-rose-700 dark:text-rose-400',
                                },
                            ].map((item) => (
                                <span
                                    key={item.label}
                                    className="text-gray-400 dark:text-gray-500"
                                >
                                    {item.label}{' '}
                                    <span
                                        className={`font-mono font-semibold ${item.color}`}
                                    >
                                        {item.value}
                                    </span>
                                </span>
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-6 gap-3">
                            {[
                                {
                                    label: 'Sum Insured',
                                    value: fmt(cession.suminsured),
                                    color: 'text-gray-800 dark:text-gray-200',
                                },
                                {
                                    label: 'Ceded SI',
                                    value: fmt(cession.cededsuminsured),
                                    color: 'text-blue-700 dark:text-blue-400',
                                },
                                {
                                    label: 'Gross Premium',
                                    value: fmt(cession.grosspremium),
                                    color: 'text-gray-800 dark:text-gray-200',
                                },
                                {
                                    label: 'Ceded Premium',
                                    value: fmt(cession.cededpremium),
                                    color: 'text-blue-700 dark:text-blue-400',
                                },
                                {
                                    label: 'Retained Premium',
                                    value: fmt(cession.retainedpremium),
                                    color: 'text-emerald-700 dark:text-emerald-400',
                                },
                                {
                                    label: 'Commission',
                                    value: fmt(cession.commissionamount),
                                    color: 'text-amber-700 dark:text-amber-400',
                                },
                                {
                                    label: 'Brokerage',
                                    value: fmt(cession.brokerageamount),
                                    color: 'text-violet-700 dark:text-violet-400',
                                },
                                {
                                    label: 'Net to RI',
                                    value: fmt(cession.netpremiumtoreinsurer),
                                    color: 'text-rose-700 dark:text-rose-400',
                                },
                            ].map((item) => (
                                <div
                                    key={item.label}
                                    className="bg-gray-50 dark:bg-slate-800/50 rounded-xl p-3"
                                >
                                    <div className="text-xs text-gray-400 mb-0.5">
                                        {item.label}
                                    </div>
                                    <div
                                        className={`text-sm font-bold font-mono ${item.color}`}
                                    >
                                        {item.value}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Treaty cessions */}
                    {regularRows.length > 0 && (
                        <div>
                            <div className="flex items-center gap-2 mb-3">
                                <BarChart2 className="w-3.5 h-3.5 text-amber-500" />
                                <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                                    Treaty Breakdown ({regularRows.length})
                                </span>
                            </div>
                            <CedingDetailTable rows={regularRows} />
                        </div>
                    )}

                    {/* FAC section — shown separately */}
                    {hasFac && <FacSection facdetails={cession.facdetails!} />}
                </div>
            )}
        </div>
    )
}

// ─── Page component ───────────────────────────────────────────────────────────

export function PolicyEnquiryPage() {
    const { t } = useTranslation()

    const [policyid, setPolicyid] = useState('')
    const [transactioncode, setTransactioncode] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [result, setResult] =
        useState<GetPolicyCessionDetailsResponse | null>(null)
    const [searched, setSearched] = useState(false)
    const [compact, setCompact] = useState(false)

    const handleSearch = async () => {
        if (!policyid.trim()) {
            setError(
                t(
                    'reinsurance.enquiry.policy.policyIdRequired',
                    'Please enter a Policy ID to search'
                )
            )
            return
        }
        setLoading(true)
        setError(null)
        setResult(null)
        setSearched(false)
        try {
            const cessionPayload: {
                policyid: string
                transactioncode?: string
            } = {
                policyid: policyid.trim(),
            }
            if (transactioncode.trim())
                cessionPayload.transactioncode = transactioncode.trim()

            const cessionRes = await apiClient.post<{
                statusCode: number
                response: GetPolicyCessionDetailsResponse
            }>(
                API_ENDPOINTS.REINSURANCE.GET_POLICY_CESSION_DETAILS,
                cessionPayload
            )

            if (cessionRes.data.statusCode === 200) {
                setResult(cessionRes.data.response)
                setSearched(true)
            } else {
                setError(
                    t(
                        'reinsurance.enquiry.policy.fetchFailed',
                        'Failed to fetch policy cession details'
                    )
                )
            }
        } catch (e: unknown) {
            setError(
                e instanceof Error
                    ? e.message
                    : t(
                          'reinsurance.enquiry.policy.fetchFailed',
                          'Failed to fetch policy cession details'
                      )
            )
        } finally {
            setLoading(false)
        }
    }

    // Aggregate summary metrics
    const allCessions =
        result?.transactions.flatMap((t) => t.programcessions) ?? []
    const totalSI = allCessions.reduce((s, c) => s + (c.suminsured ?? 0), 0)
    const totalGWP = allCessions.reduce((s, c) => s + (c.grosspremium ?? 0), 0)
    const totalCeded = allCessions.reduce(
        (s, c) => s + (c.cededpremium ?? 0),
        0
    )
    const totalRetained = allCessions.reduce(
        (s, c) => s + (c.retainedpremium ?? 0),
        0
    )

    const firstTxn = result?.transactions[0]
    const hasData = result && result.transactions.length > 0

    return (
        <div className="min-h-full bg-gray-50/50 dark:bg-slate-950/50">
            <div className="max-w-7xl mx-auto p-6 space-y-6">
                {/* ── Page title ── */}
                <div className="flex items-start gap-4">
                    <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg shadow-blue-500/20">
                        <Search className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                            {t(
                                'reinsurance.enquiry.policy.title',
                                'Policy Enquiry'
                            )}
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                            {t(
                                'reinsurance.enquiry.policy.subtitle',
                                'View full RI placement details — program cessions, treaty breakdown, and reinsurer allocations'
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
                                    className="w-full pl-9 pr-4 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                                />
                            </div>
                        </div>
                        <div className="flex-1 min-w-[200px]">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                Transaction Code{' '}
                                <span className="text-xs text-gray-400 ml-2 font-normal">
                                    optional
                                </span>
                            </label>
                            <div className="relative">
                                <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input
                                    type="text"
                                    value={transactioncode}
                                    onChange={(e) =>
                                        setTransactioncode(e.target.value)
                                    }
                                    onKeyDown={(e) =>
                                        e.key === 'Enter' && handleSearch()
                                    }
                                    placeholder="e.g. ISSU, ENDT, RENW"
                                    className="w-full pl-9 pr-4 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                                />
                            </div>
                        </div>
                        <button
                            onClick={handleSearch}
                            disabled={loading}
                            className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl shadow-sm shadow-blue-500/30 transition-all"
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
                        Leave Transaction Code blank to view all transactions
                        for the policy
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
                {searched && !hasData && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-700 p-16 flex flex-col items-center text-center">
                        <div className="w-16 h-16 bg-gray-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center mb-4">
                            <FileText className="w-8 h-8 text-gray-300 dark:text-gray-600" />
                        </div>
                        <p className="text-base font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            No cession records found
                        </p>
                        <p className="text-sm text-gray-400 dark:text-gray-500">
                            No RI placement data exists for policy{' '}
                            <span className="font-mono font-medium">
                                {policyid}
                            </span>
                            {transactioncode && (
                                <>
                                    {' '}
                                    with transaction code{' '}
                                    <span className="font-mono font-medium">
                                        {transactioncode}
                                    </span>
                                </>
                            )}
                        </p>
                    </div>
                )}

                {/* ── Results ── */}
                {hasData && (
                    <CompactCtx.Provider value={compact}>
                        <div className={compact ? 'space-y-3' : 'space-y-5'}>
                            {/* Compact toggle */}
                            <div className="flex justify-end">
                                <button
                                    onClick={() => setCompact((v) => !v)}
                                    className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
                                >
                                    {compact ? (
                                        <>
                                            <LayoutList className="w-3.5 h-3.5" />
                                            Normal view
                                        </>
                                    ) : (
                                        <>
                                            <AlignJustify className="w-3.5 h-3.5" />
                                            Compact view
                                        </>
                                    )}
                                </button>
                            </div>
                            {/* Summary stat cards */}
                            <div
                                className={`grid grid-cols-2 sm:grid-cols-4 ${compact ? 'gap-2' : 'gap-4'}`}
                            >
                                <StatCard
                                    label="Total Sum Insured"
                                    value={fmt(totalSI)}
                                    color="blue"
                                />
                                <StatCard
                                    label="Gross Premium"
                                    value={fmt(totalGWP)}
                                    color="violet"
                                />
                                <StatCard
                                    label="Ceded Premium"
                                    value={fmt(totalCeded)}
                                    sub={
                                        totalGWP
                                            ? `${((totalCeded / totalGWP) * 100).toFixed(1)}% of GWP`
                                            : undefined
                                    }
                                    color="amber"
                                />
                                <StatCard
                                    label="Retained Premium"
                                    value={fmt(totalRetained)}
                                    sub={
                                        totalGWP
                                            ? `${((totalRetained / totalGWP) * 100).toFixed(1)}% of GWP`
                                            : undefined
                                    }
                                    color="emerald"
                                />
                            </div>

                            {/* Policy identity strip */}
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-700 px-5 py-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
                                <div className="flex items-center gap-2 text-gray-500">
                                    <FileText className="w-3.5 h-3.5" />
                                    <span className="text-xs font-medium">
                                        Policy
                                    </span>
                                    <span className="font-mono font-semibold text-gray-900 dark:text-white">
                                        {result!.policyid}
                                    </span>
                                </div>
                                {firstTxn && (
                                    <>
                                        <div className="flex items-center gap-2 text-gray-500 text-xs">
                                            <span className="font-medium">
                                                Product
                                            </span>
                                            <span className="font-mono text-gray-800 dark:text-gray-200">
                                                {firstTxn.productid}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 text-gray-500 text-xs">
                                            <span className="font-medium">
                                                LOB
                                            </span>
                                            <span className="font-mono text-gray-800 dark:text-gray-200">
                                                {firstTxn.lob}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 text-gray-500 text-xs">
                                            <span className="font-medium">
                                                Transaction
                                            </span>
                                            <span className="font-mono text-gray-800 dark:text-gray-200">
                                                {firstTxn.transactioncode}
                                            </span>
                                        </div>
                                    </>
                                )}
                                <div className="ml-auto text-xs text-gray-400">
                                    {result!.transactions.length} transaction
                                    {result!.transactions.length !== 1
                                        ? 's'
                                        : ''}{' '}
                                    · {allCessions.length} cession group
                                    {allCessions.length !== 1 ? 's' : ''}
                                </div>
                            </div>

                            {/* Per-transaction sections */}
                            {result!.transactions.map((txn, tIdx) => (
                                <div
                                    key={tIdx}
                                    className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-700 overflow-hidden"
                                >
                                    {/* Transaction header */}
                                    <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 dark:border-slate-700/60 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400">
                                        <Layers className="w-4 h-4" />
                                        <h3 className="text-sm font-semibold">
                                            Transaction:{' '}
                                            <span className="font-mono">
                                                {txn.transactioncode}
                                            </span>
                                        </h3>
                                        <span className="text-xs bg-white/60 dark:bg-slate-900/60 px-2 py-0.5 rounded font-mono">
                                            {txn.lob}
                                        </span>
                                        <span className="ml-auto text-xs bg-white/60 dark:bg-slate-900/60 px-2.5 py-0.5 rounded-full font-medium">
                                            {txn.programcessions.length} program
                                            cession
                                            {txn.programcessions.length !== 1
                                                ? 's'
                                                : ''}
                                        </span>
                                    </div>

                                    {/* Program cessions */}
                                    <div className="p-5 space-y-3">
                                        {txn.programcessions.map(
                                            (cession, cIdx) => (
                                                <ProgramCessionCard
                                                    key={cession.cessiongroupid}
                                                    cession={cession}
                                                    index={cIdx}
                                                />
                                            )
                                        )}
                                    </div>
                                </div>
                            ))}

                            {/* Reinsurer summary across all cessions */}
                            {(() => {
                                const allDistributions = allCessions.flatMap(
                                    (c) =>
                                        c.cedingdetail.flatMap(
                                            (d) => d.reinsurerdistribution
                                        )
                                )
                                if (allDistributions.length === 0) return null

                                const byReinsurer = new Map<
                                    string,
                                    {
                                        name: string
                                        ceded: number
                                        commission: number
                                        net: number
                                    }
                                >()
                                allDistributions.forEach((r) => {
                                    const existing = byReinsurer.get(
                                        r.reinsurercode
                                    )
                                    if (existing) {
                                        existing.ceded += r.cededpremium
                                        existing.commission +=
                                            r.commissionamount
                                        existing.net += r.nettoreinsurer
                                    } else {
                                        byReinsurer.set(r.reinsurercode, {
                                            name: r.reinsurername,
                                            ceded: r.cededpremium,
                                            commission: r.commissionamount,
                                            net: r.nettoreinsurer,
                                        })
                                    }
                                })

                                return (
                                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                                        <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 dark:border-slate-700/60 bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-400">
                                            <Users className="w-4 h-4" />
                                            <h3 className="text-sm font-semibold">
                                                Reinsurer Summary
                                            </h3>
                                            <span className="ml-auto text-xs bg-white/60 dark:bg-slate-900/60 px-2.5 py-0.5 rounded-full font-medium">
                                                {byReinsurer.size} reinsurer
                                                {byReinsurer.size !== 1
                                                    ? 's'
                                                    : ''}
                                            </span>
                                        </div>
                                        <div className="p-5">
                                            <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-700">
                                                <table className="w-full">
                                                    <thead>
                                                        <tr>
                                                            <Th>Reinsurer</Th>
                                                            <Th right>
                                                                Total Ceded
                                                                Premium
                                                            </Th>
                                                            <Th right>
                                                                Total Commission
                                                            </Th>
                                                            <Th right>
                                                                Total Net to RI
                                                            </Th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {Array.from(
                                                            byReinsurer.entries()
                                                        ).map(
                                                            ([code, data]) => (
                                                                <tr
                                                                    key={code}
                                                                    className="hover:bg-violet-50/30 dark:hover:bg-violet-900/10 transition-colors"
                                                                >
                                                                    <Td>
                                                                        <div className="font-medium">
                                                                            {
                                                                                data.name
                                                                            }
                                                                        </div>
                                                                        <div className="text-xs text-gray-400 font-mono">
                                                                            {
                                                                                code
                                                                            }
                                                                        </div>
                                                                    </Td>
                                                                    <Td
                                                                        right
                                                                        mono
                                                                    >
                                                                        {fmt(
                                                                            data.ceded
                                                                        )}
                                                                    </Td>
                                                                    <Td
                                                                        right
                                                                        mono
                                                                    >
                                                                        {fmt(
                                                                            data.commission
                                                                        )}
                                                                    </Td>
                                                                    <Td
                                                                        right
                                                                        mono
                                                                    >
                                                                        {fmt(
                                                                            data.net
                                                                        )}
                                                                    </Td>
                                                                </tr>
                                                            )
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>
                                )
                            })()}

                            {/* Net Retention summary */}
                            {(() => {
                                const retentionRows = allCessions.flatMap((c) =>
                                    c.cedingdetail.filter(
                                        (d) => d.treatytype === 'NETRETENTION'
                                    )
                                )
                                if (retentionRows.length === 0) return null
                                const totalRetained2 = retentionRows.reduce(
                                    (s, d) => s + (d.retainedpremium ?? 0),
                                    0
                                )
                                return (
                                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                                        <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 dark:border-slate-700/60 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400">
                                            <Layers className="w-4 h-4" />
                                            <h3 className="text-sm font-semibold">
                                                Net Retention
                                            </h3>
                                            <span className="ml-auto font-mono font-bold text-sm">
                                                {fmt(totalRetained2)}
                                            </span>
                                        </div>
                                        <div className="p-5">
                                            <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-700">
                                                <table className="w-full">
                                                    <thead>
                                                        <tr>
                                                            <Th>
                                                                Cession Group
                                                            </Th>
                                                            <Th right>
                                                                SI Share %
                                                            </Th>
                                                            <Th right>
                                                                OGR Premium
                                                            </Th>
                                                            <Th right>
                                                                Retained Premium
                                                            </Th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {allCessions.map((c) =>
                                                            c.cedingdetail
                                                                .filter(
                                                                    (d) =>
                                                                        d.treatytype ===
                                                                        'NETRETENTION'
                                                                )
                                                                .map((d) => (
                                                                    <tr
                                                                        key={`${c.cessiongroupcode}-${d.sequence}`}
                                                                        className="hover:bg-emerald-50/30 dark:hover:bg-emerald-900/10 transition-colors"
                                                                    >
                                                                        <Td>
                                                                            <div className="font-medium">
                                                                                {
                                                                                    c.cessiongroupname
                                                                                }
                                                                            </div>
                                                                            <div className="text-xs text-gray-400 font-mono">
                                                                                {
                                                                                    c.cessiongroupcode
                                                                                }
                                                                            </div>
                                                                        </Td>
                                                                        <Td
                                                                            right
                                                                            mono
                                                                        >
                                                                            {fmtPct(
                                                                                d.sisharepercentage
                                                                            )}
                                                                        </Td>
                                                                        <Td
                                                                            right
                                                                            mono
                                                                        >
                                                                            {fmt(
                                                                                d.ogrpremium
                                                                            )}
                                                                        </Td>
                                                                        <Td
                                                                            right
                                                                            mono
                                                                        >
                                                                            {fmt(
                                                                                d.retainedpremium
                                                                            )}
                                                                        </Td>
                                                                    </tr>
                                                                ))
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>
                                )
                            })()}
                            {/* Claims section */}
                        </div>
                    </CompactCtx.Provider>
                )}
            </div>
        </div>
    )
}

export default PolicyEnquiryPage
