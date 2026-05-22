/**
 * ClaimReports - Generate and download claim reports
 * Design: Premium corporate fintech with report templates
 */
import React, { useState, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { clsx } from 'clsx'
import {
    ArrowLeft,
    FileText,
    Download,
    Search,
    BarChart3,
    PieChart,
    TrendingUp,
    Users,
    DollarSign,
    Shield,
    Clock,
    CheckCircle,
    FileSpreadsheet,
    User,
    History,
    FileDown,
} from 'lucide-react'
import { Button, IconButton } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { apiClient } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { getTodayApiFormat } from '@/constants/date'

// ===== Types =====
interface ReportType {
    id: string
    name: string
    description: string
    icon: React.ReactNode
    category: 'operational' | 'financial' | 'analytics'
    formats: Array<'PDF' | 'EXCEL' | 'CSV'>
}

interface GeneratedReport {
    id: string
    reportName: string
    generatedDate: string
    generatedBy: string
    format: 'PDF' | 'EXCEL' | 'CSV'
    downloadUrl?: string
}

// ===== Report Types Configuration =====
const REPORT_TYPES: ReportType[] = [
    {
        id: 'registration_status',
        name: 'Registration Status Report',
        description:
            'Claims registered within a date range with current status',
        icon: <FileText className="w-5 h-5" />,
        category: 'operational',
        formats: ['PDF', 'EXCEL', 'CSV'],
    },
    {
        id: 'claim_admin_officer',
        name: 'Claim Admin Officer Report',
        description: 'Claims assigned to admin officers with processing status',
        icon: <Users className="w-5 h-5" />,
        category: 'operational',
        formats: ['PDF', 'EXCEL'],
    },
    {
        id: 'policy_claims',
        name: 'Policy-wise Claims Report',
        description: 'All claims against specific policies',
        icon: <Shield className="w-5 h-5" />,
        category: 'operational',
        formats: ['PDF', 'EXCEL', 'CSV'],
    },
    {
        id: 'claim_status',
        name: 'Claim Status Report',
        description: 'Claims filtered by status with detailed breakdown',
        icon: <Clock className="w-5 h-5" />,
        category: 'operational',
        formats: ['PDF', 'EXCEL'],
    },
    {
        id: 'reserve_analysis',
        name: 'Reserve Analysis Report',
        description: 'Reserve amounts and changes over time',
        icon: <TrendingUp className="w-5 h-5" />,
        category: 'financial',
        formats: ['PDF', 'EXCEL'],
    },
    {
        id: 'settlement_summary',
        name: 'Settlement Summary Report',
        description: 'Settlement amounts and payment details',
        icon: <DollarSign className="w-5 h-5" />,
        category: 'financial',
        formats: ['PDF', 'EXCEL', 'CSV'],
    },
    {
        id: 'aging_report',
        name: 'Claims Aging Report',
        description: 'Claims categorized by age and processing time',
        icon: <BarChart3 className="w-5 h-5" />,
        category: 'analytics',
        formats: ['PDF', 'EXCEL'],
    },
    {
        id: 'loss_ratio',
        name: 'Loss Ratio Report',
        description: 'Loss ratio analysis by product and region',
        icon: <PieChart className="w-5 h-5" />,
        category: 'analytics',
        formats: ['PDF', 'EXCEL'],
    },
]

// Mock recent reports (would come from API)
const MOCK_RECENT_REPORTS: GeneratedReport[] = [
    {
        id: '1',
        reportName: 'Registration Status Report',
        generatedDate: '2026-01-05 14:30',
        generatedBy: 'Rahul Kumar',
        format: 'PDF',
    },
    {
        id: '2',
        reportName: 'Claims Aging Report',
        generatedDate: '2026-01-04 10:15',
        generatedBy: 'Priya Sharma',
        format: 'EXCEL',
    },
    {
        id: '3',
        reportName: 'Settlement Summary Report',
        generatedDate: '2026-01-03 16:45',
        generatedBy: 'Rahul Kumar',
        format: 'PDF',
    },
    {
        id: '4',
        reportName: 'Loss Ratio Report',
        generatedDate: '2026-01-02 09:00',
        generatedBy: 'Amit Singh',
        format: 'EXCEL',
    },
    {
        id: '5',
        reportName: 'Reserve Analysis Report',
        generatedDate: '2026-01-01 11:30',
        generatedBy: 'Priya Sharma',
        format: 'CSV',
    },
]

// Format badge colors
const FORMAT_COLORS: Record<string, string> = {
    PDF: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
    EXCEL: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    CSV: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
}

// ===== Report Card Component =====
const ReportCard: React.FC<{
    report: ReportType
    selected: boolean
    onSelect: () => void
}> = ({ report, selected, onSelect }) => {
    const categoryColors = {
        operational:
            'text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30',
        financial:
            'text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30',
        analytics:
            'text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/30',
    }

    return (
        <div
            onClick={onSelect}
            className={clsx(
                'p-5 rounded-xl border-2 transition-all duration-200 cursor-pointer',
                'hover:shadow-lg',
                selected
                    ? 'border-primary-500 bg-primary-50-50 dark:bg-slate-700 shadow-lg shadow-primary-500-10'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-primary-300 dark:hover:border-primary-700'
            )}
        >
            <div className="flex items-start gap-4">
                <div
                    className={clsx(
                        'w-12 h-12 rounded-xl flex items-center justify-center shrink-0',
                        categoryColors[report.category]
                    )}
                >
                    {report.icon}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold text-slate-800 dark:text-slate-100">
                            {report.name}
                        </h3>
                        {selected && (
                            <CheckCircle className="w-5 h-5 text-primary-500 shrink-0" />
                        )}
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        {report.description}
                    </p>
                    <div className="flex items-center gap-2 mt-3">
                        {report.formats.map((format) => (
                            <Badge key={format} variant="default" size="sm">
                                {format}
                            </Badge>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}

// ===== Main Component =====
export const ClaimReports: React.FC = () => {
    const { t } = useTranslation()
    const goBack = useGoBack('/product/claims')
    const { user } = useAuthStore()
    const { showToast } = useUIStore()

    // State
    const [selectedReport, setSelectedReport] = useState<ReportType | null>(
        null
    )
    const [categoryFilter, setCategoryFilter] = useState<string>('all')
    const [searchQuery, setSearchQuery] = useState('')
    const [isGenerating, setIsGenerating] = useState(false)
    const [recentReports, setRecentReports] =
        useState<GeneratedReport[]>(MOCK_RECENT_REPORTS)

    // Report parameters - Added new fields: branch, surveyorName, handlerName
    const [reportParams, setReportParams] = useState({
        fromDate: '',
        toDate: '',
        status: '',
        lob: '',
        branch: '',
        surveyorName: '',
        handlerName: '',
        format: 'PDF',
    })

    // Filtered reports
    const filteredReports = useMemo(() => {
        return REPORT_TYPES.filter((report) => {
            const matchesCategory =
                categoryFilter === 'all' || report.category === categoryFilter
            const matchesSearch =
                searchQuery === '' ||
                report.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                report.description
                    .toLowerCase()
                    .includes(searchQuery.toLowerCase())
            return matchesCategory && matchesSearch
        })
    }, [categoryFilter, searchQuery])

    // Generate report handler
    const handleGenerateReport = async () => {
        if (!selectedReport || !user) return

        if (!reportParams.fromDate || !reportParams.toDate) {
            showToast(
                t('claims.reports.dateRequired', 'Please select date range'),
                'warning'
            )
            return
        }

        setIsGenerating(true)
        try {
            const response = await apiClient.post(
                API_ENDPOINTS.CLAIMS.GET_REPORT,
                {
                    reporttype: selectedReport.id,
                    format: reportParams.format,
                    fromdate: reportParams.fromDate,
                    todate: reportParams.toDate,
                    status: reportParams.status || undefined,
                    lob: reportParams.lob || undefined,
                    branch: reportParams.branch || undefined,
                    surveyorname: reportParams.surveyorName || undefined,
                    handlername: reportParams.handlerName || undefined,
                    userid: user.id,
                },
                { responseType: 'blob' }
            )

            // Create download link
            const blob = new Blob([response.data], {
                type:
                    reportParams.format === 'PDF'
                        ? 'application/pdf'
                        : reportParams.format === 'EXCEL'
                          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                          : 'text/csv',
            })
            const url = window.URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = `${selectedReport.id}_${getTodayApiFormat()}.${reportParams.format.toLowerCase()}`
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            window.URL.revokeObjectURL(url)

            // Add to recent reports
            const newReport: GeneratedReport = {
                id: Date.now().toString(),
                reportName: selectedReport.name,
                generatedDate: new Date().toLocaleString('en-IN', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                }),
                generatedBy: user.name || 'Current User',
                format: reportParams.format as 'PDF' | 'EXCEL' | 'CSV',
            }
            setRecentReports((prev) => [newReport, ...prev.slice(0, 4)])

            showToast(
                t(
                    'claims.reports.generateSuccess',
                    'Report generated successfully'
                ),
                'success'
            )
        } catch {
            showToast(
                t('claims.reports.generateError', 'Failed to generate report'),
                'error'
            )
        } finally {
            setIsGenerating(false)
        }
    }

    // Handle download from recent reports
    const handleDownloadRecent = (report: GeneratedReport) => {
        showToast(
            t(
                'claims.reports.downloadStarted',
                'Download started for {{name}}',
                { name: report.reportName }
            ),
            'info'
        )
    }

    return (
        <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
            {/* Header */}
            <div
                className={clsx(
                    'relative overflow-hidden rounded-2xl',
                    'bg-linear-to-r from-primary-600 via-primary-700 to-primary-800',
                    'dark:from-primary-800 dark:via-primary-900 dark:to-slate-900',
                    'border border-primary-500-20 dark:border-slate-700/60'
                )}
            >
                <div className="absolute inset-0 overflow-hidden">
                    <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-white/5" />
                </div>

                <div className="relative px-6 py-5">
                    <div className="flex items-center gap-4">
                        <IconButton
                            variant="ghost"
                            size="sm"
                            onClick={goBack}
                            className={clsx(
                                'w-10 h-10 rounded-xl',
                                'bg-white/10 hover:bg-white/20',
                                'text-white'
                            )}
                            aria-label={t('common.goBack', 'Go back')}
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </IconButton>
                        <div>
                            <h1 className="font-display text-xl lg:text-2xl font-bold text-white">
                                {t('claims.reports.title', 'Claim Reports')}
                            </h1>
                            <p className="text-primary-100 dark:text-slate-400 text-sm">
                                {t(
                                    'claims.reports.subtitle',
                                    'Generate and download claim reports'
                                )}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                {/* Report Selection */}
                <div className="lg:col-span-2 space-y-4">
                    {/* Filters */}
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="flex-1">
                            <Input
                                placeholder={t(
                                    'claims.reports.searchPlaceholder',
                                    'Search reports...'
                                )}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                leftIcon={<Search className="w-4 h-4" />}
                            />
                        </div>
                        <Select
                            value={categoryFilter}
                            onChange={(value) =>
                                setCategoryFilter(String(value ?? 'all'))
                            }
                            className="sm:w-48"
                            options={[
                                {
                                    value: 'all',
                                    label: t(
                                        'claims.reports.allCategories',
                                        'All Categories'
                                    ),
                                },
                                {
                                    value: 'operational',
                                    label: t(
                                        'claims.reports.operational',
                                        'Operational'
                                    ),
                                },
                                {
                                    value: 'financial',
                                    label: t(
                                        'claims.reports.financial',
                                        'Financial'
                                    ),
                                },
                                {
                                    value: 'analytics',
                                    label: t(
                                        'claims.reports.analytics',
                                        'Analytics'
                                    ),
                                },
                            ]}
                        />
                    </div>

                    {/* Report Cards */}
                    <div className="grid gap-4">
                        {filteredReports.map((report) => (
                            <ReportCard
                                key={report.id}
                                report={report}
                                selected={selectedReport?.id === report.id}
                                onSelect={() => setSelectedReport(report)}
                            />
                        ))}
                    </div>

                    {filteredReports.length === 0 && (
                        <div className="text-center py-12">
                            <FileText className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-4" />
                            <p className="text-slate-600 dark:text-slate-400">
                                {t(
                                    'claims.reports.noReports',
                                    'No reports match your search'
                                )}
                            </p>
                        </div>
                    )}
                </div>

                {/* Report Parameters */}
                <div className="space-y-4">
                    <Card className="sticky top-4">
                        <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4">
                            {t(
                                'claims.reports.parameters',
                                'Report Parameters'
                            )}
                        </h3>

                        {selectedReport ? (
                            <div className="space-y-4">
                                <div className="p-3 rounded-xl bg-primary-50 dark:bg-slate-700 border border-primary-200 dark:border-slate-600">
                                    <p className="text-sm font-medium text-primary-800 dark:text-primary-200">
                                        {selectedReport.name}
                                    </p>
                                </div>

                                <Input
                                    label={
                                        t(
                                            'claims.reports.fromDate',
                                            'From Date'
                                        ) + ' *'
                                    }
                                    type="date"
                                    value={reportParams.fromDate}
                                    onChange={(e) =>
                                        setReportParams((p) => ({
                                            ...p,
                                            fromDate: e.target.value,
                                        }))
                                    }
                                    required
                                />

                                <Input
                                    label={
                                        t('claims.reports.toDate', 'To Date') +
                                        ' *'
                                    }
                                    type="date"
                                    value={reportParams.toDate}
                                    onChange={(e) =>
                                        setReportParams((p) => ({
                                            ...p,
                                            toDate: e.target.value,
                                        }))
                                    }
                                    required
                                />

                                <Select
                                    label={t(
                                        'claims.reports.status',
                                        'Status (Optional)'
                                    )}
                                    value={reportParams.status}
                                    onChange={(value) =>
                                        setReportParams((p) => ({
                                            ...p,
                                            status: String(value ?? ''),
                                        }))
                                    }
                                    options={[
                                        {
                                            value: '',
                                            label: t('common.all', 'All'),
                                        },
                                        {
                                            value: 'OPEN',
                                            label: t(
                                                'claims.status.open',
                                                'Open'
                                            ),
                                        },
                                        {
                                            value: 'INPR',
                                            label: t(
                                                'claims.status.inProgress',
                                                'In Progress'
                                            ),
                                        },
                                        {
                                            value: 'CLSD',
                                            label: t(
                                                'claims.status.closed',
                                                'Closed'
                                            ),
                                        },
                                        {
                                            value: 'SETL',
                                            label: t(
                                                'claims.status.settled',
                                                'Settled'
                                            ),
                                        },
                                    ]}
                                />

                                <Select
                                    label={t(
                                        'claims.reports.lob',
                                        'LOB (Optional)'
                                    )}
                                    value={reportParams.lob}
                                    onChange={(value) =>
                                        setReportParams((p) => ({
                                            ...p,
                                            lob: String(value ?? ''),
                                        }))
                                    }
                                    options={[
                                        {
                                            value: '',
                                            label: t('common.all', 'All'),
                                        },
                                        {
                                            value: 'MOTR',
                                            label: t(
                                                'claims.lob.motor',
                                                'Motor'
                                            ),
                                        },
                                        {
                                            value: 'HLTH',
                                            label: t(
                                                'claims.lob.health',
                                                'Health'
                                            ),
                                        },
                                        {
                                            value: 'PROP',
                                            label: t(
                                                'claims.lob.property',
                                                'Property'
                                            ),
                                        },
                                        {
                                            value: 'LIAB',
                                            label: t(
                                                'claims.lob.liability',
                                                'Liability'
                                            ),
                                        },
                                        {
                                            value: 'MARN',
                                            label: t(
                                                'claims.lob.marine',
                                                'Marine'
                                            ),
                                        },
                                        {
                                            value: 'ENGR',
                                            label: t(
                                                'claims.lob.engineering',
                                                'Engineering'
                                            ),
                                        },
                                    ]}
                                />

                                {/* NEW: Branch field */}
                                <Select
                                    label={t(
                                        'claims.reports.branch',
                                        'Branch (Optional)'
                                    )}
                                    value={reportParams.branch}
                                    onChange={(value) =>
                                        setReportParams((p) => ({
                                            ...p,
                                            branch: String(value ?? ''),
                                        }))
                                    }
                                    options={[
                                        {
                                            value: '',
                                            label: t(
                                                'common.all',
                                                'All Branches'
                                            ),
                                        },
                                        { value: 'MUMBAI', label: 'Mumbai' },
                                        { value: 'DELHI', label: 'Delhi' },
                                        {
                                            value: 'BANGALORE',
                                            label: 'Bangalore',
                                        },
                                        { value: 'CHENNAI', label: 'Chennai' },
                                        { value: 'KOLKATA', label: 'Kolkata' },
                                        {
                                            value: 'HYDERABAD',
                                            label: 'Hyderabad',
                                        },
                                    ]}
                                />

                                {/* NEW: Surveyor Name field */}
                                <Input
                                    label={t(
                                        'claims.reports.surveyorName',
                                        'Surveyor Name (Optional)'
                                    )}
                                    placeholder={t(
                                        'claims.reports.surveyorPlaceholder',
                                        'Enter surveyor name...'
                                    )}
                                    value={reportParams.surveyorName}
                                    onChange={(e) =>
                                        setReportParams((p) => ({
                                            ...p,
                                            surveyorName: e.target.value,
                                        }))
                                    }
                                    leftIcon={<User className="w-4 h-4" />}
                                />

                                {/* NEW: Handler Name field */}
                                <Input
                                    label={t(
                                        'claims.reports.handlerName',
                                        'Handler Name (Optional)'
                                    )}
                                    placeholder={t(
                                        'claims.reports.handlerPlaceholder',
                                        'Enter handler name...'
                                    )}
                                    value={reportParams.handlerName}
                                    onChange={(e) =>
                                        setReportParams((p) => ({
                                            ...p,
                                            handlerName: e.target.value,
                                        }))
                                    }
                                    leftIcon={<User className="w-4 h-4" />}
                                />

                                <Select
                                    label={t('claims.reports.format', 'Format')}
                                    value={reportParams.format}
                                    onChange={(value) =>
                                        setReportParams((p) => ({
                                            ...p,
                                            format: String(value ?? ''),
                                        }))
                                    }
                                    options={selectedReport.formats.map(
                                        (format) => ({
                                            value: format,
                                            label: format,
                                        })
                                    )}
                                />

                                <Button
                                    variant="primary"
                                    className="w-full mt-4"
                                    onClick={handleGenerateReport}
                                    loading={isGenerating}
                                    disabled={
                                        !reportParams.fromDate ||
                                        !reportParams.toDate
                                    }
                                    icon={<Download className="w-4 h-4" />}
                                >
                                    {t(
                                        'claims.reports.generate',
                                        'Generate Report'
                                    )}
                                </Button>
                            </div>
                        ) : (
                            <div className="text-center py-8">
                                <FileSpreadsheet className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {t(
                                        'claims.reports.selectReport',
                                        'Select a report type to configure parameters'
                                    )}
                                </p>
                            </div>
                        )}
                    </Card>
                </div>
            </div>

            {/* NEW: Last 5 Generated Reports Section */}
            <Card className="p-0! overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-700/60 bg-linear-to-r from-slate-50 to-white dark:from-slate-800/60 dark:to-slate-800/40">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <History className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                            <h3 className="font-semibold text-slate-800 dark:text-slate-100">
                                {t(
                                    'claims.reports.recentReports',
                                    'Last 5 Generated Reports'
                                )}
                            </h3>
                        </div>
                        <Badge variant="default" size="sm">
                            {recentReports.length}{' '}
                            {t('claims.reports.reports', 'reports')}
                        </Badge>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-slate-200/80 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-800/30">
                                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                    {t(
                                        'claims.reports.reportName',
                                        'Report Name'
                                    )}
                                </th>
                                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                    {t(
                                        'claims.reports.generatedDate',
                                        'Generated Date'
                                    )}
                                </th>
                                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                    {t(
                                        'claims.reports.generatedBy',
                                        'Generated By'
                                    )}
                                </th>
                                <th className="text-center px-5 py-3 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                    {t('claims.reports.format', 'Format')}
                                </th>
                                <th className="text-center px-5 py-3 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                    {t('common.action', 'Action')}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                            {recentReports.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-5 py-12 text-center"
                                    >
                                        <FileSpreadsheet className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            {t(
                                                'claims.reports.noRecentReports',
                                                'No reports generated yet'
                                            )}
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                recentReports.map((report, index) => (
                                    <tr
                                        key={report.id}
                                        className="hover:bg-slate-50/80 dark:hover:bg-slate-700/20 transition-colors animate-fade-in"
                                        style={{
                                            animationDelay: `${index * 50}ms`,
                                        }}
                                    >
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                                                    <FileText className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                                </div>
                                                <span className="font-medium text-sm text-slate-800 dark:text-slate-100">
                                                    {report.reportName}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <span className="text-sm text-slate-600 dark:text-slate-400">
                                                {report.generatedDate}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-2">
                                                <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center">
                                                    <User className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                                                </div>
                                                <span className="text-sm text-slate-600 dark:text-slate-400">
                                                    {report.generatedBy}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 text-center">
                                            <span
                                                className={clsx(
                                                    'inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold',
                                                    FORMAT_COLORS[report.format]
                                                )}
                                            >
                                                {report.format}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5 text-center">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                icon={
                                                    <FileDown className="w-4 h-4" />
                                                }
                                                onClick={() =>
                                                    handleDownloadRecent(report)
                                                }
                                                className="text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-slate-600"
                                            >
                                                {t(
                                                    'common.download',
                                                    'Download'
                                                )}
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    )
}

export default ClaimReports
