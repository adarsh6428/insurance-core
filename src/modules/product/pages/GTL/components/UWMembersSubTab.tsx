import {
    Users,
    Search,
    Download,
    ChevronDown,
    ChevronRight,
    Loader2,
    Calendar,
    Shield,
    DollarSign,
} from 'lucide-react'
import React, { useMemo, useState, useCallback } from 'react'

import { Button } from '@/components/ui/Button'
import { SectionLoader } from '@/components/ui/loading'
import { formatCurrency } from '@/constants/currency'
import { exportToExcel } from '@/utils/exportUtils'
import type { ExportColumn } from '@/utils/exportUtils'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import {
    GTL_ATTRIBUTE_TYPES,
    GTL_OCCUPATION_CLASS_LABELS,
} from '../constants/gtl'
import { useGTLQuotationAttribute } from '../hooks/queries/useGTLQueries'
import { buildDemoMemberData } from '../services/demoData/memberDemoData'
import { useGTLDemoStore } from '../store/gtlDemoStore'

// =============================================================================
// Types
// =============================================================================

interface IUWMembersSubTabProps {
    groupId: string
}

interface INominee {
    name: string
    relationship: string
    dob: string
    sharePercent: number
}

interface IMemberRow {
    employeeId: string
    insuredName: string
    insuredDOB: string
    age: number
    gender: string
    designation: string
    salary: number
    sumAssured: number
    occupationClass: string
    nominees: INominee[]
}

// =============================================================================
// Constants
// =============================================================================

const PAGE_SIZE = 10

// =============================================================================
// Normalization helpers
// =============================================================================

function hasCamelKeys(records: Record<string, unknown>[]): boolean {
    if (records.length === 0) return false
    const first = records[0]
    return (
        'employeeId' in first || 'insuredName' in first || 'insuredDOB' in first
    )
}

function normalizeApiRecords(records: Record<string, unknown>[]): IMemberRow[] {
    return records.map((r) => {
        const rawNom = r['NOMINEES'] ?? r['NOMINEE']
        const nominees: INominee[] = Array.isArray(rawNom)
            ? rawNom.map((n: Record<string, unknown>) => ({
                  name: String(n['NAME'] ?? n['NOMINEENAME'] ?? ''),
                  relationship: String(
                      n['RELATIONSHIP'] ?? n['NOMINEERELATION'] ?? ''
                  ),
                  dob: String(n['DOB'] ?? n['NOMINEEDOB'] ?? ''),
                  sharePercent: Number(n['SHAREPERCENT'] ?? n['SHARE'] ?? 0),
              }))
            : []

        return {
            employeeId: String(r['EMPLOYEEID'] ?? ''),
            insuredName: String(r['INSUREDNAME'] ?? ''),
            insuredDOB: String(r['INSUREDDOB'] ?? ''),
            age: Number(r['AGE'] ?? 0),
            gender: String(r['GENDER'] ?? ''),
            designation: String(r['DESIGNATION'] ?? ''),
            salary: Number(r['SALARY'] ?? 0),
            sumAssured: Number(r['SUMASSURED'] ?? r['SA'] ?? 0),
            occupationClass: String(r['OCCUPATIONCLASS'] ?? ''),
            nominees,
        }
    })
}

function normalizeDemoRecords(
    records: Record<string, unknown>[]
): IMemberRow[] {
    return records.map((r) => {
        const rawNom = r['nominees']
        const nominees: INominee[] = Array.isArray(rawNom)
            ? rawNom.map((n: Record<string, unknown>) => ({
                  name: String(n['name'] ?? ''),
                  relationship: String(n['relationship'] ?? ''),
                  dob: String(n['dob'] ?? ''),
                  sharePercent: Number(n['sharePercent'] ?? 0),
              }))
            : []

        return {
            employeeId: String(r['employeeId'] ?? ''),
            insuredName: String(r['insuredName'] ?? ''),
            insuredDOB: String(r['insuredDOB'] ?? ''),
            age: Number(r['age'] ?? 0),
            gender: String(r['gender'] ?? ''),
            designation: String(r['designation'] ?? ''),
            salary: Number(r['salary'] ?? 0),
            sumAssured: Number(r['sumAssured'] ?? 0),
            occupationClass: String(r['occupationClass'] ?? ''),
            nominees,
        }
    })
}

// =============================================================================
// Component
// =============================================================================

export const UWMembersSubTab: React.FC<IUWMembersSubTabProps> = ({
    groupId,
}) => {
    const { isDemoMode } = useGTLDemoStore()

    // ---------------------------------------------------------------------------
    // Data loading
    // ---------------------------------------------------------------------------
    const { data: attrData, isLoading } = useGTLQuotationAttribute(groupId, [
        GTL_ATTRIBUTE_TYPES.MEMBER_DATA,
    ])

    const members: IMemberRow[] = useMemo(() => {
        // Try API data first
        if (attrData && Array.isArray(attrData)) {
            const attr = attrData.find(
                (a: { attributetype: string; data: Record<string, unknown> }) =>
                    a.attributetype === GTL_ATTRIBUTE_TYPES.MEMBER_DATA
            )
            const raw = attr?.data?.MEMBERDATA
            if (Array.isArray(raw) && raw.length > 0) {
                if (hasCamelKeys(raw)) {
                    return normalizeDemoRecords(raw)
                }
                return normalizeApiRecords(raw)
            }
        }

        // Demo fallback
        if (isDemoMode) {
            const demoMembers = buildDemoMemberData(50)
            return normalizeDemoRecords(
                demoMembers as unknown as Record<string, unknown>[]
            )
        }

        return []
    }, [attrData, isDemoMode])

    // ---------------------------------------------------------------------------
    // Filters & pagination state
    // ---------------------------------------------------------------------------
    const [searchQuery, setSearchQuery] = useState('')
    const [genderFilter, setGenderFilter] = useState<string>('ALL')
    const [occClassFilter, setOccClassFilter] = useState<string>('ALL')
    const [currentPage, setCurrentPage] = useState(1)
    const [expandedRow, setExpandedRow] = useState<string | null>(null)
    const [isExporting, setIsExporting] = useState(false)

    // Unique occ classes from data
    const occClassOptions = useMemo(() => {
        const classes = new Set(
            members.map((m) => m.occupationClass).filter(Boolean)
        )
        return Array.from(classes).sort()
    }, [members])

    // Filtered members
    const filteredMembers = useMemo(() => {
        let result = members

        if (searchQuery.trim()) {
            const q = searchQuery.trim().toLowerCase()
            result = result.filter(
                (m) =>
                    m.insuredName.toLowerCase().includes(q) ||
                    m.employeeId.toLowerCase().includes(q)
            )
        }

        if (genderFilter !== 'ALL') {
            result = result.filter((m) => m.gender === genderFilter)
        }

        if (occClassFilter !== 'ALL') {
            result = result.filter((m) => m.occupationClass === occClassFilter)
        }

        return result
    }, [members, searchQuery, genderFilter, occClassFilter])

    // Pagination
    const totalPages = Math.max(
        1,
        Math.ceil(filteredMembers.length / PAGE_SIZE)
    )
    const paginatedMembers = useMemo(() => {
        const start = (currentPage - 1) * PAGE_SIZE
        return filteredMembers.slice(start, start + PAGE_SIZE)
    }, [filteredMembers, currentPage])

    // Reset page on filter change
    const handleSearchChange = useCallback((val: string) => {
        setSearchQuery(val)
        setCurrentPage(1)
    }, [])

    const handleGenderFilter = useCallback((val: string) => {
        setGenderFilter(val)
        setCurrentPage(1)
    }, [])

    const handleOccClassFilter = useCallback((val: string) => {
        setOccClassFilter(val)
        setCurrentPage(1)
    }, [])

    const handleToggleRow = useCallback((empId: string) => {
        setExpandedRow((prev) => (prev === empId ? null : empId))
    }, [])

    // ---------------------------------------------------------------------------
    // Summary stats
    // ---------------------------------------------------------------------------
    const stats = useMemo(() => {
        if (members.length === 0)
            return { total: 0, avgAge: 0, totalSA: 0, avgSalary: 0 }
        const totalAge = members.reduce((s, m) => s + m.age, 0)
        const totalSA = members.reduce((s, m) => s + m.sumAssured, 0)
        const totalSalary = members.reduce((s, m) => s + m.salary, 0)
        return {
            total: members.length,
            avgAge: Math.round(totalAge / members.length),
            totalSA,
            avgSalary: Math.round(totalSalary / members.length),
        }
    }, [members])

    // ---------------------------------------------------------------------------
    // Export
    // ---------------------------------------------------------------------------
    const handleExport = useCallback(async () => {
        if (filteredMembers.length === 0) {
            toast.warning('No data to export')
            return
        }
        setIsExporting(true)
        try {
            const cols: ExportColumn<IMemberRow>[] = [
                { key: 'employeeId', header: 'Employee ID' },
                { key: 'insuredName', header: 'Name' },
                { key: 'insuredDOB', header: 'DOB' },
                { key: 'age', header: 'Age' },
                { key: 'gender', header: 'Gender' },
                { key: 'designation', header: 'Designation' },
                { key: 'salary', header: 'Salary' },
                { key: 'sumAssured', header: 'Sum Assured' },
                { key: 'occupationClass', header: 'Occupation Class' },
            ]
            await exportToExcel({
                filename: 'GTL_Member_Details',
                columns: cols,
                data: filteredMembers,
                includeTimestamp: true,
            })
            toast.success('Member data exported successfully')
        } catch (err) {
            logger.error('Member export failed', err)
            toast.error('Export failed')
        } finally {
            setIsExporting(false)
        }
    }, [filteredMembers])

    // ---------------------------------------------------------------------------
    // Render helpers
    // ---------------------------------------------------------------------------
    if (isLoading) {
        return <SectionLoader size="md" padding="lg" />
    }

    if (members.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-slate-500">
                <Users className="w-10 h-10 mb-3 opacity-40" />
                <p className="text-sm">No member data available</p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <SummaryCard
                    icon={<Users className="w-4 h-4" />}
                    label="Total Members"
                    value={String(stats.total)}
                    color="blue"
                />
                <SummaryCard
                    icon={<Calendar className="w-4 h-4" />}
                    label="Average Age"
                    value={`${stats.avgAge} yrs`}
                    color="emerald"
                />
                <SummaryCard
                    icon={<Shield className="w-4 h-4" />}
                    label="Total Sum Assured"
                    value={formatCurrency(stats.totalSA)}
                    color="violet"
                />
                <SummaryCard
                    icon={<DollarSign className="w-4 h-4" />}
                    label="Average Salary"
                    value={formatCurrency(stats.avgSalary)}
                    color="amber"
                />
            </div>

            {/* Search + Filters + Export */}
            <div className="flex flex-wrap items-center gap-3">
                {/* Search */}
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search by name or ID..."
                        value={searchQuery}
                        onChange={(e) => handleSearchChange(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/30"
                    />
                </div>

                {/* Gender chips */}
                <div className="flex items-center gap-1">
                    {['ALL', 'MALE', 'FEMALE'].map((g) => (
                        <button
                            key={g}
                            type="button"
                            onClick={() => handleGenderFilter(g)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
                                genderFilter === g
                                    ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300'
                                    : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600'
                            }`}
                        >
                            {g === 'ALL'
                                ? 'All'
                                : g.charAt(0) + g.slice(1).toLowerCase()}
                        </button>
                    ))}
                </div>

                {/* Occ class dropdown */}
                <select
                    value={occClassFilter}
                    onChange={(e) => handleOccClassFilter(e.target.value)}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary-500/30"
                >
                    <option value="ALL">All Classes</option>
                    {occClassOptions.map((c) => (
                        <option key={c} value={c}>
                            {GTL_OCCUPATION_CLASS_LABELS[c] ?? c}
                        </option>
                    ))}
                </select>

                {/* Export */}
                <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExport}
                    disabled={isExporting || filteredMembers.length === 0}
                >
                    {isExporting ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-1" />
                    ) : (
                        <Download className="w-4 h-4 mr-1" />
                    )}
                    Export
                </Button>
            </div>

            {/* Table */}
            <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-primary-600 to-primary-700 dark:from-primary-600 dark:to-primary-700">
                                <th className="px-3 py-3 w-8" />
                                <th className="px-3 py-3 w-10">#</th>
                                <th className="px-3 py-3">Emp ID</th>
                                <th className="px-3 py-3">Name</th>
                                <th className="px-3 py-3 text-right">Age</th>
                                <th className="px-3 py-3">Gender</th>
                                <th className="px-3 py-3">Designation</th>
                                <th className="px-3 py-3 text-right">Salary</th>
                                <th className="px-3 py-3 text-right">
                                    Sum Assured
                                </th>
                                <th className="px-3 py-3">Occ Class</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedMembers.map((m, idx) => {
                                const rowNum =
                                    (currentPage - 1) * PAGE_SIZE + idx + 1
                                const isExpanded = expandedRow === m.employeeId
                                const hasNominees = m.nominees.length > 0

                                return (
                                    <React.Fragment key={m.employeeId || idx}>
                                        <tr
                                            onClick={() =>
                                                hasNominees &&
                                                handleToggleRow(m.employeeId)
                                            }
                                            className={`border-b border-slate-100 dark:border-slate-700/50 last:border-0 transition-colors ${
                                                hasNominees
                                                    ? 'cursor-pointer'
                                                    : ''
                                            } ${isExpanded ? 'bg-primary-50/40 dark:bg-primary-900/10' : 'hover:bg-slate-50/80 dark:hover:bg-slate-700/30'}`}
                                        >
                                            <td className="px-3 py-2.5 text-slate-400">
                                                {hasNominees ? (
                                                    isExpanded ? (
                                                        <ChevronDown className="w-4 h-4" />
                                                    ) : (
                                                        <ChevronRight className="w-4 h-4" />
                                                    )
                                                ) : null}
                                            </td>
                                            <td className="px-3 py-2.5 text-slate-400 text-xs">
                                                {rowNum}
                                            </td>
                                            <td className="px-3 py-2.5 font-mono text-xs text-slate-600 dark:text-slate-400">
                                                {m.employeeId}
                                            </td>
                                            <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                                                {m.insuredName}
                                            </td>
                                            <td className="px-3 py-2.5 text-right text-slate-600 dark:text-slate-400">
                                                {m.age}
                                            </td>
                                            <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">
                                                <span
                                                    className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium ${
                                                        m.gender === 'MALE'
                                                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                                            : 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400'
                                                    }`}
                                                >
                                                    {m.gender === 'MALE'
                                                        ? 'M'
                                                        : 'F'}
                                                </span>
                                            </td>
                                            <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400 text-xs">
                                                {m.designation || '\u2014'}
                                            </td>
                                            <td className="px-3 py-2.5 text-right text-slate-600 dark:text-slate-400">
                                                {formatCurrency(m.salary)}
                                            </td>
                                            <td className="px-3 py-2.5 text-right font-semibold text-slate-800 dark:text-slate-200">
                                                {formatCurrency(m.sumAssured)}
                                            </td>
                                            <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400 text-xs">
                                                {m.occupationClass
                                                    ? GTL_OCCUPATION_CLASS_LABELS[
                                                          m.occupationClass
                                                      ]?.split(' ')[0] +
                                                          ' ' +
                                                          GTL_OCCUPATION_CLASS_LABELS[
                                                              m.occupationClass
                                                          ]?.split(' ')[1] ||
                                                      m.occupationClass
                                                    : '\u2014'}
                                            </td>
                                        </tr>

                                        {/* Expanded nominee sub-table */}
                                        {isExpanded && hasNominees && (
                                            <tr>
                                                <td
                                                    colSpan={10}
                                                    className="px-0 py-0"
                                                >
                                                    <div className="bg-slate-50/80 dark:bg-slate-800/60 px-10 py-3 border-b border-slate-200/60 dark:border-slate-700/60">
                                                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">
                                                            Nominees
                                                        </p>
                                                        <table className="w-full text-xs">
                                                            <thead>
                                                                <tr className="text-left text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                                                                    <th className="px-3 py-1.5">
                                                                        Name
                                                                    </th>
                                                                    <th className="px-3 py-1.5">
                                                                        Relationship
                                                                    </th>
                                                                    <th className="px-3 py-1.5">
                                                                        DOB
                                                                    </th>
                                                                    <th className="px-3 py-1.5 text-right">
                                                                        Share %
                                                                    </th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {m.nominees.map(
                                                                    (
                                                                        nom,
                                                                        nIdx
                                                                    ) => (
                                                                        <tr
                                                                            key={`${nom.name}-${nIdx}`}
                                                                            className="border-b border-slate-100 dark:border-slate-700/30 last:border-0"
                                                                        >
                                                                            <td className="px-3 py-1.5 text-slate-700 dark:text-slate-300">
                                                                                {
                                                                                    nom.name
                                                                                }
                                                                            </td>
                                                                            <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400">
                                                                                {
                                                                                    nom.relationship
                                                                                }
                                                                            </td>
                                                                            <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400">
                                                                                {
                                                                                    nom.dob
                                                                                }
                                                                            </td>
                                                                            <td className="px-3 py-1.5 text-right font-medium text-slate-700 dark:text-slate-300">
                                                                                {
                                                                                    nom.sharePercent
                                                                                }

                                                                                %
                                                                            </td>
                                                                        </tr>
                                                                    )
                                                                )}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                    Showing {paginatedMembers.length} of{' '}
                    {filteredMembers.length} members
                    {filteredMembers.length !== members.length &&
                        ` (filtered from ${members.length})`}
                </span>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="xs"
                        disabled={currentPage <= 1}
                        onClick={() => setCurrentPage((p) => p - 1)}
                    >
                        Previous
                    </Button>
                    <span className="text-xs font-medium">
                        Page {currentPage} of {totalPages}
                    </span>
                    <Button
                        variant="outline"
                        size="xs"
                        disabled={currentPage >= totalPages}
                        onClick={() => setCurrentPage((p) => p + 1)}
                    >
                        Next
                    </Button>
                </div>
            </div>
        </div>
    )
}

// =============================================================================
// Summary Card
// =============================================================================

const CARD_COLORS: Record<string, string> = {
    blue: 'from-blue-500/10 to-blue-600/5 dark:from-blue-500/15 dark:to-blue-600/10',
    emerald:
        'from-emerald-500/10 to-emerald-600/5 dark:from-emerald-500/15 dark:to-emerald-600/10',
    violet: 'from-violet-500/10 to-violet-600/5 dark:from-violet-500/15 dark:to-violet-600/10',
    amber: 'from-amber-500/10 to-amber-600/5 dark:from-amber-500/15 dark:to-amber-600/10',
}

const ICON_COLORS: Record<string, string> = {
    blue: 'text-blue-600 dark:text-blue-400',
    emerald: 'text-emerald-600 dark:text-emerald-400',
    violet: 'text-violet-600 dark:text-violet-400',
    amber: 'text-amber-600 dark:text-amber-400',
}

interface ISummaryCardProps {
    icon: React.ReactNode
    label: string
    value: string
    color: string
}

const SummaryCard: React.FC<ISummaryCardProps> = ({
    icon,
    label,
    value,
    color,
}) => (
    <div
        className={`rounded-xl p-3.5 bg-gradient-to-br ${CARD_COLORS[color] ?? CARD_COLORS.blue} border border-slate-200/40 dark:border-slate-700/40`}
    >
        <div className="flex items-center gap-2 mb-1">
            <span className={ICON_COLORS[color] ?? ICON_COLORS.blue}>
                {icon}
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {label}
            </span>
        </div>
        <p className="text-lg font-bold text-slate-800 dark:text-slate-100 truncate">
            {value}
        </p>
    </div>
)
