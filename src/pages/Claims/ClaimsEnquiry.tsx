/**
 * ClaimsEnquiry - Search and filter claims
 * Design: Premium corporate fintech with advanced search
 */
import React, { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { clsx } from 'clsx'
import {
    ArrowLeft,
    Search,
    Calendar,
    User,
    FileText,
    Shield,
    Eye,
    Building2,
    XCircle,
    RefreshCw,
    Download,
    SlidersHorizontal,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui'
import { Card } from '@/components/ui/Card'
import { Pagination } from '@/components/ui/Pagination'
import { formatCurrency } from '@/constants/currency'
import {
    getAllClaims,
    type ClaimItem,
    type ClaimStatus,
    type ClaimSource,
    getClaimStatusLabel,
    getClaimStatusColor,
    getClaimSourceLabel,
} from '@/services/claimService'

// ===== Status Badge Component =====
const ClaimStatusBadge: React.FC<{ status: ClaimStatus }> = ({ status }) => {
    const colors = getClaimStatusColor(status)
    const label = getClaimStatusLabel(status)

    return (
        <span
            className={clsx(
                'inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold',
                colors.bg,
                colors.text,
                colors.darkBg,
                colors.darkText
            )}
        >
            {label}
        </span>
    )
}

// ===== Search Result Card =====
const ClaimResultCard: React.FC<{
    claim: ClaimItem
    onView: () => void
}> = ({ claim, onView }) => (
    <div
        className={clsx(
            'p-5 rounded-xl border border-slate-200 dark:border-slate-700',
            'bg-white dark:bg-slate-800/50',
            'hover:shadow-lg hover:border-primary-200 dark:hover:border-primary-700',
            'transition-all duration-200 cursor-pointer'
        )}
        onClick={onView}
    >
        <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-primary-100 dark:bg-slate-700 flex items-center justify-center">
                    <Shield className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                </div>
                <div>
                    <p className="font-display font-bold text-slate-800 dark:text-slate-100 text-lg">
                        {claim.claimnumber || claim.claimid}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {claim.policydetails?.policynumber || '-'}
                    </p>
                </div>
            </div>
            <ClaimStatusBadge status={claim.status} />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">
                    {getClaimSourceLabel(claim.claimsource)}
                </p>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    {claim.policydetails?.productname || '-'}
                </p>
            </div>
            <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">
                    Policy Holder
                </p>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    {claim.policydetails?.policyholder || '-'}
                </p>
            </div>
            <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">
                    Loss Date
                </p>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    {claim.lossdate || '-'}
                </p>
            </div>
            <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">
                    Claim Amount
                </p>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    {formatCurrency(claim.claimamount || 0)}
                </p>
            </div>
        </div>

        <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100 dark:border-slate-700/50">
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                <Calendar className="w-4 h-4" />
                <span>Intimated: {claim.intimationdate || '-'}</span>
            </div>
            <Button
                variant="ghost"
                size="sm"
                icon={<Eye className="w-4 h-4" />}
                onClick={(e) => {
                    e.stopPropagation()
                    onView()
                }}
            >
                View Details
            </Button>
        </div>
    </div>
)

// ===== Main Component =====
export const ClaimsEnquiry: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const goBack = useGoBack('/product/claims')

    // Search state
    const [isSearching, setIsSearching] = useState(false)
    const [searchResults, setSearchResults] = useState<ClaimItem[]>([])
    const [hasSearched, setHasSearched] = useState(false)
    const [showFilters, setShowFilters] = useState(true)

    // Pagination
    const [currentPage, setCurrentPage] = useState(1)
    const pageSize = 10

    // Search filters
    const [filters, setFilters] = useState({
        claimnumber: '',
        policynumber: '',
        policyholder: '',
        surveyor: '',
        lossDateFrom: '',
        lossDateTo: '',
        intimationDateFrom: '',
        intimationDateTo: '',
        branch: '',
        status: '' as ClaimStatus | '',
        lob: '' as ClaimSource | '',
    })

    // Clear filters
    const handleClearFilters = () => {
        setFilters({
            claimnumber: '',
            policynumber: '',
            policyholder: '',
            surveyor: '',
            lossDateFrom: '',
            lossDateTo: '',
            intimationDateFrom: '',
            intimationDateTo: '',
            branch: '',
            status: '',
            lob: '',
        })
    }

    // Search handler
    const handleSearch = useCallback(async () => {
        setIsSearching(true)
        setHasSearched(true)

        try {
            const results = await getAllClaims({
                claimnumber: filters.claimnumber || undefined,
                policynumber: filters.policynumber || undefined,
                policyholder: filters.policyholder || undefined,
                surveyor: filters.surveyor || undefined,
                fromdate: filters.lossDateFrom || undefined,
                todate: filters.lossDateTo || undefined,
                branch: filters.branch || undefined,
                status: filters.status || undefined,
                claimsource: filters.lob || undefined,
            })

            setSearchResults(results)
            setCurrentPage(1)
        } catch {
            setSearchResults([])
        } finally {
            setIsSearching(false)
        }
    }, [filters])

    // Paginated results
    const paginatedResults = searchResults.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    )

    return (
        <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
            {/* Header */}
            <div
                className={clsx(
                    'relative overflow-hidden rounded-2xl',
                    'bg-linear-to-r from-primary-600 via-primary-700 to-primary-800',
                    'dark:from-primary-800 dark:via-primary-900 dark:to-slate-900',
                    'border border-primary-500-20 dark:border-slate-600'
                )}
            >
                <div className="absolute inset-0 overflow-hidden">
                    <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-white/5" />
                </div>

                <div className="relative px-6 py-5">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={goBack}
                            className={clsx(
                                'w-10 h-10 rounded-xl flex items-center justify-center',
                                'bg-white/10 hover:bg-white/20',
                                'text-white transition-all duration-200'
                            )}
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <div>
                            <h1 className="font-display text-xl lg:text-2xl font-bold text-white">
                                {t('claims.enquiry.title', 'Claims Enquiry')}
                            </h1>
                            <p className="text-primary-100 dark:text-slate-400 text-sm">
                                {t(
                                    'claims.enquiry.subtitle',
                                    'Search and find claims across all statuses'
                                )}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Search Card */}
            <Card>
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <SlidersHorizontal className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                        <h2 className="font-semibold text-slate-800 dark:text-slate-100">
                            {t(
                                'claims.enquiry.searchFilters',
                                'Search Filters'
                            )}
                        </h2>
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowFilters(!showFilters)}
                    >
                        {showFilters
                            ? t('common.hide', 'Hide')
                            : t('common.show', 'Show')}
                    </Button>
                </div>

                {showFilters && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <Input
                                label={t(
                                    'claims.enquiry.claimNumber',
                                    'Claim Number'
                                )}
                                placeholder={t(
                                    'claims.enquiry.claimNumberPlaceholder',
                                    'CLM-2024-...'
                                )}
                                value={filters.claimnumber}
                                onChange={(e) =>
                                    setFilters((f) => ({
                                        ...f,
                                        claimnumber: e.target.value,
                                    }))
                                }
                                leftIcon={<FileText className="w-4 h-4" />}
                            />

                            <Input
                                label={t(
                                    'claims.enquiry.policyNumber',
                                    'Policy Number'
                                )}
                                placeholder={t(
                                    'claims.enquiry.policyNumberPlaceholder',
                                    'POL-...'
                                )}
                                value={filters.policynumber}
                                onChange={(e) =>
                                    setFilters((f) => ({
                                        ...f,
                                        policynumber: e.target.value,
                                    }))
                                }
                                leftIcon={<Shield className="w-4 h-4" />}
                            />

                            <Input
                                label={t(
                                    'claims.enquiry.policyHolder',
                                    'Policy Holder'
                                )}
                                placeholder={t(
                                    'claims.enquiry.policyHolderPlaceholder',
                                    'Name...'
                                )}
                                value={filters.policyholder}
                                onChange={(e) =>
                                    setFilters((f) => ({
                                        ...f,
                                        policyholder: e.target.value,
                                    }))
                                }
                                leftIcon={<User className="w-4 h-4" />}
                            />

                            <Input
                                label={t('claims.enquiry.surveyor', 'Surveyor')}
                                placeholder={t(
                                    'claims.enquiry.surveyorPlaceholder',
                                    'Surveyor name...'
                                )}
                                value={filters.surveyor}
                                onChange={(e) =>
                                    setFilters((f) => ({
                                        ...f,
                                        surveyor: e.target.value,
                                    }))
                                }
                                leftIcon={<User className="w-4 h-4" />}
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <Input
                                label={t(
                                    'claims.enquiry.lossDateFrom',
                                    'Loss Date From'
                                )}
                                type="date"
                                value={filters.lossDateFrom}
                                onChange={(e) =>
                                    setFilters((f) => ({
                                        ...f,
                                        lossDateFrom: e.target.value,
                                    }))
                                }
                            />

                            <Input
                                label={t(
                                    'claims.enquiry.lossDateTo',
                                    'Loss Date To'
                                )}
                                type="date"
                                value={filters.lossDateTo}
                                onChange={(e) =>
                                    setFilters((f) => ({
                                        ...f,
                                        lossDateTo: e.target.value,
                                    }))
                                }
                            />

                            <Input
                                label={t(
                                    'claims.enquiry.intimationFrom',
                                    'Intimation From'
                                )}
                                type="date"
                                value={filters.intimationDateFrom}
                                onChange={(e) =>
                                    setFilters((f) => ({
                                        ...f,
                                        intimationDateFrom: e.target.value,
                                    }))
                                }
                            />

                            <Input
                                label={t(
                                    'claims.enquiry.intimationTo',
                                    'Intimation To'
                                )}
                                type="date"
                                value={filters.intimationDateTo}
                                onChange={(e) =>
                                    setFilters((f) => ({
                                        ...f,
                                        intimationDateTo: e.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <Input
                                label={t('claims.enquiry.branch', 'Branch')}
                                placeholder={t(
                                    'claims.enquiry.branchPlaceholder',
                                    'Branch name...'
                                )}
                                value={filters.branch}
                                onChange={(e) =>
                                    setFilters((f) => ({
                                        ...f,
                                        branch: e.target.value,
                                    }))
                                }
                                leftIcon={<Building2 className="w-4 h-4" />}
                            />

                            <Select
                                label={t('claims.enquiry.status', 'Status')}
                                value={filters.status}
                                onChange={(value) =>
                                    setFilters((f) => ({
                                        ...f,
                                        status: (value || '') as
                                            | ClaimStatus
                                            | '',
                                    }))
                                }
                                options={[
                                    {
                                        value: '',
                                        label: t('common.all', 'All'),
                                    },
                                    {
                                        value: 'INIT',
                                        label: t(
                                            'claims.status.initiated',
                                            'Initiated'
                                        ),
                                    },
                                    {
                                        value: 'OPEN',
                                        label: t('claims.status.open', 'Open'),
                                    },
                                    {
                                        value: 'INPR',
                                        label: t(
                                            'claims.status.inProgress',
                                            'In Progress'
                                        ),
                                    },
                                    {
                                        value: 'SURV',
                                        label: t(
                                            'claims.status.surveyPending',
                                            'Survey Pending'
                                        ),
                                    },
                                    {
                                        value: 'APPR',
                                        label: t(
                                            'claims.status.approved',
                                            'Approved'
                                        ),
                                    },
                                    {
                                        value: 'REJT',
                                        label: t(
                                            'claims.status.rejected',
                                            'Rejected'
                                        ),
                                    },
                                    {
                                        value: 'SETL',
                                        label: t(
                                            'claims.status.settled',
                                            'Settled'
                                        ),
                                    },
                                    {
                                        value: 'CLSD',
                                        label: t(
                                            'claims.status.closed',
                                            'Closed'
                                        ),
                                    },
                                ]}
                            />

                            <Select
                                label={t(
                                    'claims.enquiry.lob',
                                    'Line of Business'
                                )}
                                value={filters.lob}
                                onChange={(value) =>
                                    setFilters((f) => ({
                                        ...f,
                                        lob: (value || '') as ClaimSource | '',
                                    }))
                                }
                                options={[
                                    {
                                        value: '',
                                        label: t('common.all', 'All'),
                                    },
                                    {
                                        value: 'MOTR',
                                        label: t('claims.lob.motor', 'Motor'),
                                    },
                                    {
                                        value: 'HLTH',
                                        label: t('claims.lob.health', 'Health'),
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
                                        label: t('claims.lob.marine', 'Marine'),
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

                            <div className="flex items-end gap-2">
                                <Button
                                    variant="outline"
                                    onClick={handleClearFilters}
                                    icon={<XCircle className="w-4 h-4" />}
                                    className="flex-1"
                                >
                                    {t('common.clear', 'Clear')}
                                </Button>
                            </div>
                        </div>

                        <div className="flex justify-end pt-2">
                            <Button
                                variant="primary"
                                onClick={handleSearch}
                                loading={isSearching}
                                icon={<Search className="w-4 h-4" />}
                            >
                                {t('claims.enquiry.search', 'Search Claims')}
                            </Button>
                        </div>
                    </div>
                )}
            </Card>

            {/* Results */}
            {hasSearched && (
                <div className="space-y-4">
                    {/* Results Header */}
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                            {searchResults.length > 0
                                ? t(
                                      'claims.enquiry.resultsFound',
                                      '{{count}} claims found',
                                      { count: searchResults.length }
                                  )
                                : t(
                                      'claims.enquiry.noResults',
                                      'No claims found'
                                  )}
                        </p>
                        {searchResults.length > 0 && (
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<Download className="w-4 h-4" />}
                            >
                                {t('claims.enquiry.export', 'Export')}
                            </Button>
                        )}
                    </div>

                    {/* Results List */}
                    {searchResults.length > 0 ? (
                        <>
                            <div className="space-y-4">
                                {paginatedResults.map((claim) => (
                                    <ClaimResultCard
                                        key={claim.claimid}
                                        claim={claim}
                                        onView={() =>
                                            navigate(
                                                `/product/claims/${claim.claimid}`
                                            )
                                        }
                                    />
                                ))}
                            </div>

                            <Pagination
                                currentPage={currentPage}
                                pageSize={pageSize}
                                totalCount={searchResults.length}
                                onPageChange={setCurrentPage}
                                className="flex justify-center pt-4"
                            />
                        </>
                    ) : (
                        <div className="text-center py-16">
                            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                <Search className="w-10 h-10 text-slate-400 dark:text-slate-500" />
                            </div>
                            <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                {t(
                                    'claims.enquiry.noResultsTitle',
                                    'No Claims Found'
                                )}
                            </h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                                {t(
                                    'claims.enquiry.noResultsDesc',
                                    'Try adjusting your search criteria or clearing some filters to see more results.'
                                )}
                            </p>
                            <Button
                                variant="outline"
                                onClick={handleClearFilters}
                                className="mt-4"
                                icon={<RefreshCw className="w-4 h-4" />}
                            >
                                {t(
                                    'claims.enquiry.clearFilters',
                                    'Clear Filters'
                                )}
                            </Button>
                        </div>
                    )}
                </div>
            )}

            {/* Initial State */}
            {!hasSearched && (
                <div className="text-center py-16">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-primary-100 dark:bg-slate-700 flex items-center justify-center">
                        <Search className="w-10 h-10 text-primary-600 dark:text-primary-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-2">
                        {t('claims.enquiry.initialTitle', 'Search for Claims')}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                        {t(
                            'claims.enquiry.initialDesc',
                            'Use the filters above to search for claims by number, policy, holder name, date range, or status.'
                        )}
                    </p>
                </div>
            )}
        </div>
    )
}

export default ClaimsEnquiry
