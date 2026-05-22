import { facultativeArrangementService } from '@/services/reinsurance'
import { getMasterKeywordValues } from '@/services/masterDataService'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import type { IFacCaseItem, FacArrangementStatus } from '@/types/reinsurance'
import { ChevronRight, GitBranch, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from '@/context/LanguageContext'
import { useTransactionNames } from '@/hooks/queries/useTransactionNames'
import { RiPageHeader } from '../shared'
import { RiDataTable, type Column } from '../shared/RiDataTable'
import { FacultativeCreate } from './FacultativeCreate'

type TabType = 'all' | 'draft' | 'pending' | 'placed'

const formatSI = (value: number | null): string => {
    if (value === null || value === undefined) return '-'
    if (value >= 10000000) return `${(value / 10000000).toFixed(0)} Cr`
    if (value >= 100000) return `${(value / 100000).toFixed(0)} L`
    return value.toLocaleString('en-IN')
}

const formatDate = (dateString?: string): string => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

const calculateAgeing = (createdAt?: string): string => {
    if (!createdAt) return '0'
    const created = new Date(createdAt)
    const now = new Date()
    const createdDate = new Date(
        created.getFullYear(),
        created.getMonth(),
        created.getDate()
    )
    const nowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const daysOld = Math.round(
        (nowDate.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24)
    )
    return `${daysOld} days old`
}

const DRAFT_STYLE = {
    bg: 'bg-slate-100 dark:bg-slate-700',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-slate-300 dark:border-slate-600',
}
const PENDING_STYLE = {
    bg: 'bg-amber-100 dark:bg-amber-900/30',
    text: 'text-amber-800 dark:text-amber-200',
    border: 'border-amber-300 dark:border-amber-700',
}
const PLACED_STYLE = {
    bg: 'bg-emerald-100 dark:bg-emerald-900/30',
    text: 'text-emerald-800 dark:text-emerald-200',
    border: 'border-emerald-300 dark:border-emerald-700',
}

const STATUS_CONFIG: Record<
    FacArrangementStatus,
    { bg: string; text: string; border: string }
> = {
    DRAFT: DRAFT_STYLE,
    PENDING: PENDING_STYLE,
    PNDG: PENDING_STYLE,
    PLACED: PLACED_STYLE,
    PLCD: PLACED_STYLE,
}

const isDraft = (s: FacArrangementStatus) => s === 'DRAFT'
const isPending = (s: FacArrangementStatus) => s === 'PENDING' || s === 'PNDG'
const isPlaced = (s: FacArrangementStatus) => s === 'PLACED' || s === 'PLCD'

const StatusBadge = ({
    status,
    label,
}: {
    status: FacArrangementStatus
    label?: string
}) => {
    const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.PENDING
    return (
        <span
            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${config.bg} ${config.text} ${config.border}`}
        >
            {label ?? status}
        </span>
    )
}

export function FacultativePlacements() {
    const { t } = useTranslation()
    const [isCreateDrawerOpen, setIsCreateDrawerOpen] = useState(false)
    const [selectedFacCase, setSelectedFacCase] = useState<IFacCaseItem | null>(
        null
    )
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize] = useState(10)
    const [activeTab, setActiveTab] = useState<TabType>('pending')

    const { data: allCases = [], isLoading } = useQuery({
        queryKey: queryKeys.reinsurance.facultative.list({}),
        queryFn: () => facultativeArrangementService.list(),
        ...CACHE_TIMES.STANDARD,
    })

    const { data: statusMasterData } = useQuery({
        queryKey: [...queryKeys.masterData.all, 'REINSURANCESTATUS'],
        queryFn: () => getMasterKeywordValues(['REINSURANCESTATUS']),
        ...CACHE_TIMES.LONG,
    })

    const getStatusLabel = (status: FacArrangementStatus): string => {
        if (!statusMasterData) return status
        const match = statusMasterData
            .getValues('REINSURANCESTATUS')
            .find((v) => v.keywordvalue === status)
        return match?.keyworddisplay ?? status
    }

    const txCodes = useMemo(
        () => [
            ...new Set(
                allCases
                    .map((c) => c.transactioncode)
                    .filter(Boolean) as string[]
            ),
        ],
        [allCases]
    )
    const { getTransactionLabel } = useTransactionNames(txCodes)

    const tabFiltered = useMemo(() => {
        if (activeTab === 'draft')
            return allCases.filter((c) => isDraft(c.status))
        if (activeTab === 'pending')
            return allCases.filter((c) => isPending(c.status))
        if (activeTab === 'placed')
            return allCases.filter((c) => isPlaced(c.status))
        return allCases
    }, [allCases, activeTab])

    const displayData = useMemo(() => {
        if (!searchTerm) return tabFiltered
        const term = searchTerm.toLowerCase()
        return tabFiltered.filter(
            (item) =>
                item.customername?.toLowerCase().includes(term) ||
                item.policyid?.toLowerCase().includes(term) ||
                item.quotationid?.toLowerCase().includes(term) ||
                item.transactioncode?.toLowerCase().includes(term) ||
                item.programcode?.toLowerCase().includes(term) ||
                item.cessionname?.toLowerCase().includes(term)
        )
    }, [tabFiltered, searchTerm])

    const totalPages = Math.ceil(displayData.length / pageSize)
    const paginatedData = displayData.slice(
        (page - 1) * pageSize,
        page * pageSize
    )

    const draftCount = allCases.filter((c) => isDraft(c.status)).length
    const pendingCount = allCases.filter((c) => isPending(c.status)).length
    const placedCount = allCases.filter((c) => isPlaced(c.status)).length

    const tabs: { id: TabType; label: string; count?: number }[] = [
        {
            id: 'pending',
            label: getStatusLabel('PENDING').toUpperCase(),
            count: pendingCount,
        },
        {
            id: 'draft',
            label: getStatusLabel('DRAFT').toUpperCase(),
            count: draftCount,
        },
        {
            id: 'placed',
            label: getStatusLabel('PLACED').toUpperCase(),
            count: placedCount,
        },
        { id: 'all', label: t('reinsurance.tabs.all', 'ALL') },
    ]

    const handlePlaceFAC = (item: IFacCaseItem) => {
        setSelectedFacCase(item)
        setIsCreateDrawerOpen(true)
    }

    // Transform data for RiDataTable (requires id field)
    type FacTableItem = {
        id: string
        originalItem: IFacCaseItem
        policyId: string
        customerName: string
        transaction: string
        transactionDate: string
        cession: string
        program: string
        facSI: string
        totalSI: string
        ageing: string
        status: FacArrangementStatus
        statusLabel: string
    }

    const tableData: FacTableItem[] = useMemo(
        () =>
            paginatedData.map((item) => ({
                id: String(item.facarrangementid),
                originalItem: item,
                policyId:
                    item.policyid ?? item.quotationid ?? item.proposalid ?? '—',
                customerName: item.customername ?? '',
                transaction: item.transactioncode
                    ? getTransactionLabel(item.transactioncode)
                    : '—',
                transactionDate: formatDate(item.addeddate),
                cession: item.cessionname ?? '—',
                program: item.programcode ?? '',
                facSI: formatSI(item.totalfacsi),
                totalSI: formatSI(item.totalsi),
                ageing: calculateAgeing(item.addeddate),
                status: item.status,
                statusLabel: getStatusLabel(item.status).toUpperCase(),
            })),
        [paginatedData, getTransactionLabel, getStatusLabel]
    )

    const columns: Column<FacTableItem>[] = useMemo(
        () => [
            {
                key: 'policyId',
                header: t(
                    'reinsurance.tables.headers.policyDetails',
                    'Policy / Quotation'
                ),
                render: (item) => (
                    <div>
                        <div className="font-semibold text-primary-600 dark:text-primary-400 leading-tight">
                            {item.policyId}
                        </div>
                        <div className="text-gray-500 dark:text-gray-400 text-xs leading-tight">
                            {item.customerName}
                        </div>
                    </div>
                ),
            },
            {
                key: 'transaction',
                header: t(
                    'reinsurance.tables.headers.transaction',
                    'Transaction'
                ),
                render: (item) => (
                    <div>
                        <div className="font-medium text-gray-900 dark:text-white leading-tight">
                            {item.transaction}
                        </div>
                        <div className="text-gray-500 dark:text-gray-400 text-xs leading-tight">
                            {item.transactionDate}
                        </div>
                    </div>
                ),
            },
            {
                key: 'cession',
                header: t('reinsurance.tables.headers.cession', 'Cession'),
                render: (item) => (
                    <div>
                        <div className="font-medium text-gray-900 dark:text-white leading-tight">
                            {item.cession}
                        </div>
                        <div className="text-gray-500 dark:text-gray-400 text-xs leading-tight">
                            {item.program}
                        </div>
                    </div>
                ),
            },
            {
                key: 'facSI',
                header: t('reinsurance.tables.headers.si', 'SI'),
                render: (item) => (
                    <div>
                        <div className="font-medium text-gray-900 dark:text-white leading-tight">
                            FAC: {item.facSI}
                        </div>
                        <div className="text-gray-500 dark:text-gray-400 text-xs leading-tight">
                            Total: {item.totalSI}
                        </div>
                    </div>
                ),
            },
            {
                key: 'ageing',
                header: t('reinsurance.tables.headers.ageing', 'Ageing'),
                render: (item) => (
                    <span className="text-gray-900 dark:text-white">
                        {item.ageing}
                    </span>
                ),
            },
            {
                key: 'status',
                header: t('reinsurance.tables.headers.status', 'Status'),
                render: (item) => (
                    <StatusBadge
                        status={item.status}
                        label={item.statusLabel}
                    />
                ),
            },
        ],
        [t]
    )

    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title={t(
                    'reinsurance.pages.facultative.title',
                    'Facultative Placements'
                )}
                subtitle={t(
                    'reinsurance.pages.facultative.subtitle',
                    'Manage facultative reinsurance arrangements pending placement'
                )}
                icon={GitBranch}
                actions={
                    <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value)
                                setPage(1)
                            }}
                            placeholder={t(
                                'reinsurance.pages.facultative.searchPlaceholder',
                                'Search by policy, customer, cession...'
                            )}
                            className="w-56 pl-8 pr-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-1 focus:ring-primary-500 focus:border-primary-500 outline-hidden transition-all"
                        />
                    </div>
                }
            />

            {/* Tabs */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700/50 rounded-lg p-1 w-fit mb-3">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => {
                            setActiveTab(tab.id)
                            setPage(1)
                        }}
                        className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                            activeTab === tab.id
                                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                    >
                        {tab.label}
                        {tab.count !== undefined && (
                            <span
                                className={`px-1.5 py-0.5 rounded-full text-xs font-medium leading-none ${
                                    activeTab === tab.id
                                        ? 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                        : 'bg-slate-200 dark:bg-slate-600 text-slate-500 dark:text-slate-400'
                                }`}
                            >
                                {tab.count}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* Table using RiDataTable */}
            <RiDataTable
                data={tableData}
                columns={columns}
                actions={[
                    {
                        label: 'Open',
                        icon: ChevronRight,
                        onClick: (item) => handlePlaceFAC(item.originalItem),
                    },
                ]}
                actionsVariant="inline"
                isLoading={isLoading}
                page={page}
                pageSize={pageSize}
                total={displayData.length}
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                    setPage(1)
                }}
                emptyMessage={t(
                    'reinsurance.pages.facultative.noData',
                    'No facultative cases found'
                )}
                compact
            />

            <FacultativeCreate
                isOpen={isCreateDrawerOpen}
                onClose={() => {
                    setIsCreateDrawerOpen(false)
                    setSelectedFacCase(null)
                }}
                facCase={selectedFacCase ?? undefined}
            />
        </div>
    )
}

export default FacultativePlacements
