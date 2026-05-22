import {
    ArrowLeft,
    CheckCircle,
    Clock,
    Download,
    FileText,
    Shield,
    XCircle,
} from 'lucide-react'
import React, { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { formatCurrencyByCode } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { overridable } from '@/lib/overridable'
import { PATHS } from '@/routes/paths'
import { toast } from '@/utils/toast'

// ============ DEMO DATA ============

interface IDemoPolicyDetail {
    policyId: string
    policyNumber: string
    policyStatus: 'INFORCE' | 'LAPSED' | 'CANCELLED' | 'EXPIRED'
    registrationNumber: string
    makeModel: string
    coverageType: string
    policyStartDate: string
    policyEndDate: string
    totalPremium: number
    proposerName: string
    proposerDob: string
    proposerMobile: string
    proposerEmail: string
    proposerAddress: string
    vehicleMake: string
    vehicleModel: string
    vehicleVariant: string
    vehicleYear: number
    vehicleFuelType: string
    vehicleCC: string
    idv: number
    ncb: number
    coverages: {
        name: string
        type: string
        sumInsured: string
        status: string
    }[]
    claims: {
        claimNumber: string
        date: string
        type: string
        status: string
        amount: string
    }[]
}

const DEMO_POLICY: IDemoPolicyDetail = {
    policyId: 'POL001',
    policyNumber: 'POL000000001026',
    policyStatus: 'INFORCE',
    registrationNumber: 'MH12AB1234',
    makeModel: 'Hyundai Creta',
    coverageType: 'Comprehensive',
    policyStartDate: '2026-01-16',
    policyEndDate: '2027-01-15',
    totalPremium: 15453,
    proposerName: 'Rahul Sharma',
    proposerDob: '1990-07-15',
    proposerMobile: '+91 98765 43210',
    proposerEmail: 'rahul.sharma@email.com',
    proposerAddress: '12, Sunshine Apartments, Andheri West, Mumbai - 400053',
    vehicleMake: 'Hyundai',
    vehicleModel: 'Creta',
    vehicleVariant: 'SX (O) Turbo AT',
    vehicleYear: 2022,
    vehicleFuelType: 'Petrol',
    vehicleCC: '1482 cc',
    idv: 1050000,
    ncb: 20,
    coverages: [
        {
            name: 'Own Damage',
            type: 'OD',
            sumInsured: '₹10,50,000',
            status: 'Active',
        },
        {
            name: 'Third Party Liability',
            type: 'TP',
            sumInsured: 'Statutory',
            status: 'Active',
        },
        {
            name: 'Personal Accident - Owner Driver',
            type: 'PA',
            sumInsured: '₹15,00,000',
            status: 'Active',
        },
        {
            name: 'Zero Depreciation',
            type: 'Add-On',
            sumInsured: 'Included',
            status: 'Active',
        },
        {
            name: 'Road Side Assistance',
            type: 'Add-On',
            sumInsured: 'Included',
            status: 'Active',
        },
        {
            name: 'Engine Protect',
            type: 'Add-On',
            sumInsured: '₹10,50,000',
            status: 'Active',
        },
    ],
    claims: [
        {
            claimNumber: 'CLM-2026-00156',
            date: '2026-02-28',
            type: 'OD - Flood Damage',
            status: 'Under Review',
            amount: '₹85,000',
        },
        {
            claimNumber: 'CLM-2026-00201',
            date: '2026-02-03',
            type: 'PA - Accident',
            status: 'Approved',
            amount: '₹25,000',
        },
        {
            claimNumber: 'CLM-2026-00089',
            date: '2026-01-29',
            type: 'OD - Accident',
            status: 'Paid',
            amount: '₹38,500',
        },
        {
            claimNumber: 'CLM-2026-00278',
            date: '2026-03-02',
            type: 'TP - Third Party',
            status: 'Under Review',
            amount: '₹75,000',
        },
    ],
}

// ============ HELPERS ============

const STATUS_CONFIG: Record<
    string,
    { label: string; dot: string; badge: string }
> = {
    INFORCE: {
        label: 'INFORCE',
        dot: 'bg-green-500',
        badge: 'text-green-700 dark:text-green-400',
    },
    EXPIRED: {
        label: 'EXPIRED',
        dot: 'bg-red-500',
        badge: 'text-red-600 dark:text-red-400',
    },
    LAPSED: {
        label: 'LAPSED',
        dot: 'bg-orange-500',
        badge: 'text-orange-600 dark:text-orange-400',
    },
    CANCELLED: {
        label: 'CANCELLED',
        dot: 'bg-slate-500',
        badge: 'text-slate-600 dark:text-slate-400',
    },
}

type TabKey = 'overview' | 'coverage' | 'claims'

// ============ COMPONENT ============

export const MotorPolicyView = overridable('MotorPolicyView', () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { id } = useParams<{ id: string }>()
    const [activeTab, setActiveTab] = useState<TabKey>('overview')
    const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

    // In production this would fetch by id; demo uses static data
    void id
    const policy = DEMO_POLICY
    const statusCfg =
        STATUS_CONFIG[policy.policyStatus] ?? STATUS_CONFIG['INFORCE']

    const handleEndorse = () => {
        navigate(PATHS.PRODUCT.MOTOR_CUSTOMER_ENDORSE)
    }

    const handleFileClaim = () => {
        navigate(
            `${PATHS.PRODUCT.MOTOR_CUSTOMER_CLAIMS}?policyId=${policy.policyId}`
        )
    }

    const handleDownloadCOI = () => {
        toast.info(
            t(
                'motor.customer.policy.coiDownload',
                'Certificate of Insurance download will start shortly.'
            )
        )
    }

    const handleViewDocuments = () => {
        navigate(PATHS.PRODUCT.MOTOR_CUSTOMER_DOCUMENTS)
    }

    const TABS: { key: TabKey; label: string }[] = [
        {
            key: 'overview',
            label: t('motor.customer.tab.overview', 'Overview'),
        },
        {
            key: 'coverage',
            label: t('motor.customer.tab.coverage', 'Coverage'),
        },
        { key: 'claims', label: t('motor.customer.tab.claims', 'Claims') },
    ]

    return (
        <ErrorBoundary label="Motor Policy View">
            <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
                {/* Header */}
                <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 lg:px-8 py-4">
                    <div className="max-w-5xl mx-auto">
                        {/* Back nav */}
                        <button
                            type="button"
                            onClick={() =>
                                navigate(PATHS.PRODUCT.MOTOR_CUSTOMER_DASHBOARD)
                            }
                            className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 mb-3 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            {t('motor.customer.myPolicies', 'My Policies')}
                        </button>

                        {/* Policy identity */}
                        <div className="flex items-start justify-between flex-wrap gap-4">
                            <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono">
                                        {policy.policyNumber}
                                    </h1>
                                    <span className="flex items-center gap-1 text-sm font-semibold">
                                        <span
                                            className={`w-2 h-2 rounded-full flex-shrink-0 ${statusCfg.dot}`}
                                        />
                                        <span className={statusCfg.badge}>
                                            {statusCfg.label}
                                        </span>
                                    </span>
                                </div>
                                <p className="text-sm text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                                    {policy.registrationNumber}{' '}
                                    <span className="text-slate-300 dark:text-slate-600">
                                        ·
                                    </span>{' '}
                                    {policy.makeModel}
                                </p>
                            </div>

                            {/* Action buttons */}
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={handleEndorse}
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
                                >
                                    <Shield className="w-4 h-4" />
                                    {t(
                                        'motor.customer.policy.requestEndorsement',
                                        'Request Endorsement'
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleFileClaim}
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium transition-colors"
                                >
                                    <FileText className="w-4 h-4" />
                                    {t(
                                        'motor.customer.policy.fileClaim',
                                        'File a Claim'
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleDownloadCOI}
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 text-sm font-medium transition-colors"
                                >
                                    <Download className="w-4 h-4" />
                                    {t(
                                        'motor.customer.policy.downloadCOI',
                                        'Download COI'
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleViewDocuments}
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 text-sm font-medium transition-colors"
                                >
                                    <FileText className="w-4 h-4" />
                                    {t(
                                        'motor.customer.policy.viewDocuments',
                                        'View Documents'
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Tabs */}
                        <div className="flex gap-1 mt-4 border-b border-transparent">
                            {TABS.map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setActiveTab(tab.key)}
                                    className={`px-4 py-2 text-sm font-medium rounded-t-lg border-b-2 transition-colors ${
                                        activeTab === tab.key
                                            ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                                            : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Tab content */}
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                    {activeTab === 'overview' && (
                        <OverviewTab policy={policy} fmt={fmt} t={t} />
                    )}
                    {activeTab === 'coverage' && (
                        <CoverageTab policy={policy} t={t} />
                    )}
                    {activeTab === 'claims' && (
                        <ClaimsTab policy={policy} t={t} />
                    )}
                </div>
            </div>
        </ErrorBoundary>
    )
})

// ============ TAB COMPONENTS ============

interface ITabProps {
    policy: IDemoPolicyDetail
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    t: (key: string, fallback: string, ...args: any[]) => string
    fmt?: (n: number) => string
}

const InfoRow: React.FC<{ label: string; value: string }> = ({
    label,
    value,
}) => (
    <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-4">
        <p className="text-xs text-slate-500 dark:text-slate-400 sm:w-40 flex-shrink-0">
            {label}
        </p>
        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            {value}
        </p>
    </div>
)

const SectionCard: React.FC<{ title: string; children: React.ReactNode }> = ({
    title,
    children,
}) => (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 pb-2 border-b border-slate-100 dark:border-slate-700">
            {title}
        </h3>
        <div className="space-y-3">{children}</div>
    </div>
)

const OverviewTab: React.FC<ITabProps> = ({ policy, fmt, t }) => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectionCard
            title={t(
                'motor.customer.section.policyholder',
                'Policyholder Details'
            )}
        >
            <InfoRow
                label={t('motor.proposal.name', 'Name')}
                value={policy.proposerName}
            />
            <InfoRow
                label={t('motor.proposal.dob', 'Date of Birth')}
                value={policy.proposerDob}
            />
            <InfoRow
                label={t('motor.proposal.mobile', 'Mobile')}
                value={policy.proposerMobile}
            />
            <InfoRow
                label={t('motor.proposal.email', 'Email')}
                value={policy.proposerEmail}
            />
            <InfoRow
                label={t('motor.proposal.address', 'Address')}
                value={policy.proposerAddress}
            />
        </SectionCard>

        <SectionCard
            title={t(
                'motor.customer.section.vehicleInfo',
                'Vehicle Information'
            )}
        >
            <InfoRow
                label={t('motor.vehicle.make', 'Make')}
                value={policy.vehicleMake}
            />
            <InfoRow
                label={t('motor.vehicle.model', 'Model')}
                value={policy.vehicleModel}
            />
            <InfoRow
                label={t('motor.vehicle.variant', 'Variant')}
                value={policy.vehicleVariant}
            />
            <InfoRow
                label={t('motor.vehicle.year', 'Year')}
                value={String(policy.vehicleYear)}
            />
            <InfoRow
                label={t('motor.vehicle.fuelType', 'Fuel Type')}
                value={policy.vehicleFuelType}
            />
            <InfoRow
                label={t('motor.vehicle.cc', 'Engine CC')}
                value={policy.vehicleCC}
            />
        </SectionCard>

        <SectionCard
            title={t('motor.customer.section.policyDates', 'Policy Dates')}
        >
            <InfoRow
                label={t('motor.policy.startDate', 'Policy Start Date')}
                value={policy.policyStartDate}
            />
            <InfoRow
                label={t('motor.policy.endDate', 'Policy End Date')}
                value={policy.policyEndDate}
            />
            <InfoRow
                label={t('motor.policy.coverageType', 'Coverage Type')}
                value={policy.coverageType}
            />
        </SectionCard>

        <SectionCard
            title={t(
                'motor.customer.section.premiumSummary',
                'Premium Summary'
            )}
        >
            <InfoRow
                label={t('motor.premium.idv', 'Insured Declared Value')}
                value={fmt ? fmt(policy.idv) : String(policy.idv)}
            />
            <InfoRow
                label={t('motor.premium.ncb', 'NCB Discount')}
                value={`${policy.ncb}%`}
            />
            <InfoRow
                label={t('motor.premium.total', 'Total Premium')}
                value={
                    fmt ? fmt(policy.totalPremium) : String(policy.totalPremium)
                }
            />
        </SectionCard>
    </div>
)

const CoverageTab: React.FC<ITabProps> = ({ policy, t }) => (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <table className="w-full text-sm">
            <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-750">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {t('motor.customer.coverage.name', 'Coverage')}
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {t('motor.customer.coverage.type', 'Type')}
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {t('motor.customer.coverage.sumInsured', 'Sum Insured')}
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {t('motor.customer.coverage.status', 'Status')}
                    </th>
                </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {policy.coverages.map((c) => (
                    <tr
                        key={c.name}
                        className="hover:bg-slate-50 dark:hover:bg-slate-750"
                    >
                        <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                            {c.name}
                        </td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                            {c.type}
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                            {c.sumInsured}
                        </td>
                        <td className="px-4 py-3">
                            <span className="flex items-center gap-1 text-green-600 dark:text-green-400 text-xs font-medium">
                                <CheckCircle className="w-3.5 h-3.5" />
                                {c.status}
                            </span>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
)

const ClaimsTab: React.FC<ITabProps> = ({ policy, t }) => (
    <div className="space-y-3">
        {policy.claims.length === 0 ? (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-8 text-center">
                <p className="text-slate-400 dark:text-slate-500 text-sm">
                    {t(
                        'motor.customer.claims.noClaims',
                        'No claims on this policy.'
                    )}
                </p>
            </div>
        ) : (
            policy.claims.map((claim) => (
                <div
                    key={claim.claimNumber}
                    className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex items-center gap-4 flex-wrap"
                >
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 font-mono">
                                {claim.claimNumber}
                            </p>
                            <span className="text-xs text-slate-400">·</span>
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                {claim.type}
                            </p>
                        </div>
                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                            {t('motor.customer.claim.date', 'Date')}:{' '}
                            {claim.date}
                        </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {claim.amount}
                        </p>
                        <span
                            className={`text-xs font-medium ${
                                claim.status === 'Approved' ||
                                claim.status === 'Paid'
                                    ? 'text-green-600 dark:text-green-400'
                                    : claim.status === 'Rejected'
                                      ? 'text-red-600 dark:text-red-400'
                                      : 'text-amber-600 dark:text-amber-400'
                            }`}
                        >
                            {claim.status === 'Approved' ? (
                                <span className="flex items-center gap-1 justify-end">
                                    <CheckCircle className="w-3.5 h-3.5" />
                                    {claim.status}
                                </span>
                            ) : claim.status === 'Rejected' ? (
                                <span className="flex items-center gap-1 justify-end">
                                    <XCircle className="w-3.5 h-3.5" />
                                    {claim.status}
                                </span>
                            ) : (
                                <span className="flex items-center gap-1 justify-end">
                                    <Clock className="w-3.5 h-3.5" />
                                    {claim.status}
                                </span>
                            )}
                        </span>
                    </div>
                </div>
            ))
        )}
    </div>
)
