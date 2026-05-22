/**
 * IRDA Reports Page
 * Regulatory reports for Insurance Regulatory and Development Authority of India
 */
import { useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Shield,
    Download,
    Calendar,
    FileCheck,
    AlertTriangle,
    Clock,
    CheckCircle2,
    Upload,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { RiPageHeader, RiStatusBadge } from '../shared'

type ReportCategory = 'all' | 'quarterly' | 'annual' | 'event_based'
type SubmissionStatus =
    | 'all'
    | 'pending'
    | 'submitted'
    | 'approved'
    | 'revision'

interface IrdaReport {
    id: string
    reportCode: string
    reportName: string
    description: string
    category: 'quarterly' | 'annual' | 'event_based'
    dueDate: string
    period: string
    status: 'pending' | 'submitted' | 'approved' | 'revision'
    submittedAt?: string
    approvedAt?: string
    remarks?: string
}

const irdaReports: IrdaReport[] = [
    {
        id: 'IRDA001',
        reportCode: 'NL-37A',
        reportName: 'Reinsurance Arrangements',
        description: 'Details of all reinsurance treaties and arrangements',
        category: 'quarterly',
        dueDate: '2024-11-15',
        period: 'Q3 2024',
        status: 'submitted',
        submittedAt: '2024-10-28',
    },
    {
        id: 'IRDA002',
        reportCode: 'NL-37B',
        reportName: 'Reinsurance Cessions',
        description: 'Premium ceded and claims recovered summary',
        category: 'quarterly',
        dueDate: '2024-11-15',
        period: 'Q3 2024',
        status: 'approved',
        submittedAt: '2024-10-25',
        approvedAt: '2024-11-02',
    },
    {
        id: 'IRDA003',
        reportCode: 'NL-38',
        reportName: 'Catastrophe Exposure',
        description: 'Catastrophic risk exposure and XOL protection',
        category: 'annual',
        dueDate: '2025-04-30',
        period: 'FY 2024-25',
        status: 'pending',
    },
    {
        id: 'IRDA004',
        reportCode: 'NL-39',
        reportName: 'Reinsurance Receivables Aging',
        description: 'Aging analysis of reinsurance receivables',
        category: 'quarterly',
        dueDate: '2024-11-15',
        period: 'Q3 2024',
        status: 'revision',
        submittedAt: '2024-10-30',
        remarks: 'Clarification needed on item 4.2 - Outstanding > 180 days',
    },
    {
        id: 'IRDA005',
        reportCode: 'NL-40',
        reportName: 'Retention Policy',
        description: 'Risk retention limits and utilization',
        category: 'annual',
        dueDate: '2025-04-30',
        period: 'FY 2024-25',
        status: 'pending',
    },
    {
        id: 'IRDA006',
        reportCode: 'NL-41',
        reportName: 'Large Risk Cessions',
        description: 'Individual risks exceeding retention limits',
        category: 'event_based',
        dueDate: '2024-10-20',
        period: 'Oct 2024',
        status: 'approved',
        submittedAt: '2024-10-18',
        approvedAt: '2024-10-22',
    },
    {
        id: 'IRDA007',
        reportCode: 'NL-42',
        reportName: 'Technical Reserves',
        description: 'UPR, O/S Loss, and IBNR provisions',
        category: 'quarterly',
        dueDate: '2024-11-15',
        period: 'Q3 2024',
        status: 'submitted',
        submittedAt: '2024-10-29',
    },
    {
        id: 'IRDA008',
        reportCode: 'NL-43',
        reportName: 'Cross-Border Reinsurance',
        description: 'Cessions to overseas reinsurers',
        category: 'annual',
        dueDate: '2025-04-30',
        period: 'FY 2024-25',
        status: 'pending',
    },
]

export function IrdaReports() {
    const { t } = useTranslation()
    const [categoryFilter, setCategoryFilter] = useState<ReportCategory>('all')
    const [statusFilter, setStatusFilter] = useState<SubmissionStatus>('all')
    const [searchTerm, setSearchTerm] = useState('')

    const filteredReports = irdaReports.filter((report) => {
        const matchesCategory =
            categoryFilter === 'all' || report.category === categoryFilter
        const matchesStatus =
            statusFilter === 'all' || report.status === statusFilter
        const matchesSearch =
            report.reportCode
                .toLowerCase()
                .includes(searchTerm.toLowerCase()) ||
            report.reportName.toLowerCase().includes(searchTerm.toLowerCase())
        return matchesCategory && matchesStatus && matchesSearch
    })

    const getCategoryLabel = (
        category: string
    ): { label: string; color: string } => {
        const categories: Record<string, { label: string; color: string }> = {
            quarterly: {
                label: t('reinsurance.common.quarterly', 'Quarterly'),
                color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
            },
            annual: {
                label: t('reinsurance.common.annual', 'Annual'),
                color: 'bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300',
            },
            event_based: {
                label: t(
                    'reinsurance.pages.irdaReports.eventBased',
                    'Event Based'
                ),
                color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
            },
        }
        return (
            categories[category] || {
                label: category,
                color: 'bg-gray-100 text-gray-700',
            }
        )
    }

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'pending':
                return (
                    <Clock className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                )
            case 'submitted':
                return <Upload className="w-4 h-4 text-blue-500" />
            case 'approved':
                return <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            case 'revision':
                return <AlertTriangle className="w-4 h-4 text-amber-500" />
            default:
                return null
        }
    }

    const getDueDateStatus = (dueDate: string, status: string) => {
        if (status === 'approved')
            return 'text-emerald-600 dark:text-emerald-400'
        const due = new Date(dueDate)
        const today = new Date()
        const daysUntil = Math.ceil(
            (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
        )
        if (daysUntil < 0) return 'text-red-600 dark:text-red-400'
        if (daysUntil < 7) return 'text-amber-600 dark:text-amber-400'
        return 'text-gray-700 dark:text-gray-300'
    }

    const categoryOptions = [
        {
            label: t(
                'reinsurance.pages.irdaReports.allCategories',
                'All Categories'
            ),
            value: 'all',
        },
        {
            label: t('reinsurance.common.quarterly', 'Quarterly'),
            value: 'quarterly',
        },
        { label: t('reinsurance.common.annual', 'Annual'), value: 'annual' },
        {
            label: t('reinsurance.pages.irdaReports.eventBased', 'Event Based'),
            value: 'event_based',
        },
    ]

    const pendingCount = irdaReports.filter(
        (r) => r.status === 'pending'
    ).length
    const submittedCount = irdaReports.filter(
        (r) => r.status === 'submitted'
    ).length
    const approvedCount = irdaReports.filter(
        (r) => r.status === 'approved'
    ).length
    const revisionCount = irdaReports.filter(
        (r) => r.status === 'revision'
    ).length

    return (
        <div className="p-6">
            <RiPageHeader
                title={t(
                    'reinsurance.pages.irdaReports.title',
                    'IRDA Regulatory Reports'
                )}
                subtitle={t(
                    'reinsurance.pages.irdaReports.subtitle',
                    'Insurance Regulatory and Development Authority compliance reports'
                )}
                icon={Shield}
                searchPlaceholder={t(
                    'reinsurance.common.searchReports',
                    'Search reports...'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                filterOptions={categoryOptions}
                selectedFilter={categoryFilter}
                onFilterChange={(val) =>
                    setCategoryFilter(val as ReportCategory)
                }
            />

            {/* Status Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
                <button
                    onClick={() =>
                        setStatusFilter(
                            statusFilter === 'pending' ? 'all' : 'pending'
                        )
                    }
                    className={`rounded-xl p-4 border transition-all ${
                        statusFilter === 'pending'
                            ? 'bg-gray-100 dark:bg-slate-700 border-primary-500 ring-2 ring-slate-500'
                            : 'bg-gray-50 dark:bg-slate-800/50 border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600'
                    }`}
                >
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-gray-100 dark:bg-slate-700 rounded-lg">
                            <Clock className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                        </div>
                        <div className="text-left">
                            <div className="text-2xl font-bold text-gray-700 dark:text-gray-300">
                                {pendingCount}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                                {t('reinsurance.status.pending', 'Pending')}
                            </div>
                        </div>
                    </div>
                </button>
                <button
                    onClick={() =>
                        setStatusFilter(
                            statusFilter === 'submitted' ? 'all' : 'submitted'
                        )
                    }
                    className={`rounded-xl p-4 border transition-all ${
                        statusFilter === 'submitted'
                            ? 'bg-blue-100 dark:bg-blue-900/30 border-primary-500 ring-2 ring-slate-500'
                            : 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 hover:border-blue-300 dark:hover:border-blue-600'
                    }`}
                >
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
                            <Upload className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="text-left">
                            <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                                {submittedCount}
                            </div>
                            <div className="text-sm text-blue-600 dark:text-blue-400">
                                {t('reinsurance.status.submitted', 'Submitted')}
                            </div>
                        </div>
                    </div>
                </button>
                <button
                    onClick={() =>
                        setStatusFilter(
                            statusFilter === 'approved' ? 'all' : 'approved'
                        )
                    }
                    className={`rounded-xl p-4 border transition-all ${
                        statusFilter === 'approved'
                            ? 'bg-emerald-100 dark:bg-emerald-900/30 border-primary-500 ring-2 ring-slate-500'
                            : 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 hover:border-emerald-300 dark:hover:border-emerald-600'
                    }`}
                >
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <div className="text-left">
                            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                                {approvedCount}
                            </div>
                            <div className="text-sm text-emerald-600 dark:text-emerald-400">
                                {t('reinsurance.status.approved', 'Approved')}
                            </div>
                        </div>
                    </div>
                </button>
                <button
                    onClick={() =>
                        setStatusFilter(
                            statusFilter === 'revision' ? 'all' : 'revision'
                        )
                    }
                    className={`rounded-xl p-4 border transition-all ${
                        statusFilter === 'revision'
                            ? 'bg-amber-100 dark:bg-amber-900/30 border-primary-500 ring-2 ring-slate-500'
                            : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 hover:border-amber-300 dark:hover:border-amber-600'
                    }`}
                >
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-amber-100 dark:bg-amber-900/50 rounded-lg">
                            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div className="text-left">
                            <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">
                                {revisionCount}
                            </div>
                            <div className="text-sm text-amber-600 dark:text-amber-400">
                                {t(
                                    'reinsurance.pages.irdaReports.needRevision',
                                    'Need Revision'
                                )}
                            </div>
                        </div>
                    </div>
                </button>
            </div>

            {/* Clear filter button */}
            {statusFilter !== 'all' && (
                <div className="mb-4">
                    <Button
                        variant="link"
                        size="sm"
                        onClick={() => setStatusFilter('all')}
                    >
                        {t(
                            'reinsurance.pages.irdaReports.clearStatusFilter',
                            'Clear status filter'
                        )}
                    </Button>
                </div>
            )}

            {/* Reports Table */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 dark:bg-slate-700">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                    {t(
                                        'reinsurance.pages.irdaReports.reportCode',
                                        'Report Code'
                                    )}
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                    {t(
                                        'reinsurance.pages.irdaReports.reportName',
                                        'Report Name'
                                    )}
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                    {t(
                                        'reinsurance.common.category',
                                        'Category'
                                    )}
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                    {t('reinsurance.common.period', 'Period')}
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                    {t(
                                        'reinsurance.pages.irdaReports.dueDate',
                                        'Due Date'
                                    )}
                                </th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                    {t('reinsurance.common.status', 'Status')}
                                </th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                    {t('reinsurance.common.actions', 'Actions')}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                            {filteredReports.map((report) => {
                                const categoryInfo = getCategoryLabel(
                                    report.category
                                )
                                return (
                                    <tr
                                        key={report.id}
                                        className="hover:bg-gray-50 dark:hover:bg-slate-700/50"
                                    >
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <FileCheck className="w-4 h-4 text-primary-500" />
                                                <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
                                                    {report.reportCode}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-gray-900 dark:text-white">
                                                {report.reportName}
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                                {report.description}
                                            </div>
                                            {report.remarks && (
                                                <div className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                                                    {t(
                                                        'reinsurance.common.note',
                                                        'Note'
                                                    )}
                                                    : {report.remarks}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${categoryInfo.color}`}
                                            >
                                                {categoryInfo.label}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                                            {report.period}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                                                <span
                                                    className={`text-sm ${getDueDateStatus(report.dueDate, report.status)}`}
                                                >
                                                    {new Date(
                                                        report.dueDate
                                                    ).toLocaleDateString(
                                                        'en-IN',
                                                        {
                                                            day: '2-digit',
                                                            month: 'short',
                                                            year: 'numeric',
                                                        }
                                                    )}
                                                </span>
                                            </div>
                                            {report.submittedAt && (
                                                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                    {t(
                                                        'reinsurance.status.submitted',
                                                        'Submitted'
                                                    )}
                                                    :{' '}
                                                    {new Date(
                                                        report.submittedAt
                                                    ).toLocaleDateString(
                                                        'en-IN',
                                                        {
                                                            day: '2-digit',
                                                            month: 'short',
                                                        }
                                                    )}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                {getStatusIcon(report.status)}
                                                <RiStatusBadge
                                                    status={report.status}
                                                />
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center justify-center gap-2">
                                                <button className="p-1.5 text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-700 rounded transition-colors">
                                                    <Download className="w-4 h-4" />
                                                </button>
                                                {report.status ===
                                                    'pending' && (
                                                    <button className="px-2 py-1 text-xs font-medium text-primary-600 hover:text-primary-700 hover:bg-primary-50 dark:hover:bg-slate-700 rounded transition-colors">
                                                        {t(
                                                            'reinsurance.common.generate',
                                                            'Generate'
                                                        )}
                                                    </button>
                                                )}
                                                {report.status ===
                                                    'revision' && (
                                                    <button className="px-2 py-1 text-xs font-medium text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded transition-colors">
                                                        {t(
                                                            'reinsurance.pages.irdaReports.revise',
                                                            'Revise'
                                                        )}
                                                    </button>
                                                )}
                                                {(report.status === 'pending' ||
                                                    report.status ===
                                                        'revision') && (
                                                    <button className="px-2 py-1 text-xs font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors">
                                                        {t(
                                                            'reinsurance.common.submit',
                                                            'Submit'
                                                        )}
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Compliance Calendar */}
            <div className="mt-6 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
                <div className="flex items-center gap-2 mb-4">
                    <Calendar className="w-5 h-5 text-primary-600" />
                    <h3 className="font-medium text-gray-900 dark:text-white">
                        {t(
                            'reinsurance.pages.irdaReports.upcomingDeadlines',
                            'Upcoming Deadlines'
                        )}
                    </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {irdaReports
                        .filter(
                            (r) =>
                                r.status === 'pending' ||
                                r.status === 'revision'
                        )
                        .sort(
                            (a, b) =>
                                new Date(a.dueDate).getTime() -
                                new Date(b.dueDate).getTime()
                        )
                        .slice(0, 4)
                        .map((report) => (
                            <div
                                key={report.id}
                                className="p-4 bg-gray-50 dark:bg-slate-700 rounded-lg"
                            >
                                <div className="font-mono text-sm text-primary-600 dark:text-primary-400 mb-1">
                                    {report.reportCode}
                                </div>
                                <div className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                                    {report.reportName}
                                </div>
                                <div
                                    className={`text-sm ${getDueDateStatus(report.dueDate, report.status)}`}
                                >
                                    {t(
                                        'reinsurance.pages.irdaReports.due',
                                        'Due'
                                    )}
                                    :{' '}
                                    {new Date(
                                        report.dueDate
                                    ).toLocaleDateString('en-IN', {
                                        day: '2-digit',
                                        month: 'short',
                                        year: 'numeric',
                                    })}
                                </div>
                            </div>
                        ))}
                </div>
            </div>
        </div>
    )
}

export default IrdaReports
