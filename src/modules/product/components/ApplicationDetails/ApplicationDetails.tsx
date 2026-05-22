/**
 * ApplicationDetails - Reusable component for displaying application proposer and location details
 *
 * Features:
 * - Professional insurance/fintech aesthetic
 * - Full dark mode support using Tailwind dark: classes
 * - i18n support via react-i18next
 * - Section headers with icons (User for proposer, MapPin for locations)
 * - Improved grid layout for proposer info
 * - Coverage badges with better styling
 * - Smooth entry animations
 * - Loading skeleton state
 * - Mobile responsive
 */
import { clsx } from 'clsx'
import {
    User,
    MapPin,
    Mail,
    Phone,
    CreditCard,
    Building2,
    MapPinned,
} from 'lucide-react'
import React from 'react'

import { Badge } from '@/components/ui/Badge'
import { useTranslation } from '@/context/LanguageContext'

// Types
export interface Proposer {
    name: string
    type: string
    email: string
    phone: string
    pan: string
    gstin: string
    address: string
}

export interface RiskLocation {
    id: number | string
    type: string
    address: string
    coverages: string[]
}

export interface ApplicationDetailsProps {
    proposer: Proposer
    locations: RiskLocation[]
    isLoading?: boolean
}

export interface ProposerDetailsSectionProps {
    proposer: Proposer
    isLoading?: boolean
}

export interface RiskLocationsSectionProps {
    locations: RiskLocation[]
    isLoading?: boolean
}

// Skeleton loader for proposer info
const ProposerSkeleton: React.FC = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-slate-50 dark:bg-slate-800 rounded-xl p-5">
        {[...Array(7)].map((_, i) => (
            <div
                key={i}
                className={clsx(
                    'space-y-2',
                    i === 6 && 'sm:col-span-2 lg:col-span-3'
                )}
            >
                <div className="h-3 w-16 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
                <div className="h-5 w-32 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
            </div>
        ))}
    </div>
)

// Skeleton loader for locations
const LocationsSkeleton: React.FC = () => (
    <div className="space-y-3">
        {[...Array(2)].map((_, i) => (
            <div
                key={i}
                className="bg-slate-50 dark:bg-slate-800 rounded-xl p-5 space-y-3"
            >
                <div className="h-6 w-32 bg-slate-200 dark:bg-slate-700 rounded-full animate-pulse" />
                <div className="h-4 w-64 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
                <div className="flex gap-2">
                    {[...Array(3)].map((_, j) => (
                        <div
                            key={j}
                            className="h-6 w-20 bg-slate-200 dark:bg-slate-700 rounded-full animate-pulse"
                        />
                    ))}
                </div>
            </div>
        ))}
    </div>
)

// Info item component for proposer details
interface InfoItemProps {
    label: string
    value: string
    icon?: React.ReactNode
    className?: string
}

const InfoItem: React.FC<InfoItemProps> = ({
    label,
    value,
    icon,
    className,
}) => (
    <div className={clsx('group', className)}>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1.5">
            {icon && (
                <span className="text-slate-400 dark:text-slate-500 group-hover:text-primary-500 dark:group-hover:text-primary-400 transition-colors">
                    {icon}
                </span>
            )}
            {label}
        </p>
        <p className="font-medium text-slate-900 dark:text-slate-100 break-words">
            {value || '-'}
        </p>
    </div>
)

/**
 * ProposerDetailsSection - Standalone proposer details section
 */
export const ProposerDetailsSection: React.FC<ProposerDetailsSectionProps> = ({
    proposer,
    isLoading = false,
}) => {
    const { t } = useTranslation()

    if (isLoading) {
        return (
            <div className="animate-fade-in">
                <div className="flex items-center gap-2 mb-4">
                    <div className="h-5 w-5 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
                    <div className="h-5 w-32 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
                </div>
                <ProposerSkeleton />
            </div>
        )
    }

    return (
        <section className="animate-fade-in">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-primary-100 dark:bg-primary-900">
                    <User className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                </div>
                {t('applicationDetails.proposerDetails', 'Proposer Details')}
            </h3>

            <div className="bg-gradient-to-br from-slate-50 to-slate-100/50 dark:from-slate-700 dark:to-slate-800 rounded-xl p-5 border border-slate-100 dark:border-slate-700/50">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
                    <InfoItem
                        label={t('applicationDetails.name', 'Name')}
                        value={proposer.name}
                        icon={<User className="w-3.5 h-3.5" />}
                    />
                    <InfoItem
                        label={t('applicationDetails.type', 'Type')}
                        value={proposer.type}
                        icon={<Building2 className="w-3.5 h-3.5" />}
                    />
                    <InfoItem
                        label={t('applicationDetails.email', 'Email')}
                        value={proposer.email}
                        icon={<Mail className="w-3.5 h-3.5" />}
                    />
                    <InfoItem
                        label={t('applicationDetails.phone', 'Phone')}
                        value={proposer.phone}
                        icon={<Phone className="w-3.5 h-3.5" />}
                    />
                    <InfoItem
                        label={t('applicationDetails.pan', 'PAN')}
                        value={proposer.pan}
                        icon={<CreditCard className="w-3.5 h-3.5" />}
                    />
                    <InfoItem
                        label={t('applicationDetails.gstin', 'GSTIN')}
                        value={proposer.gstin}
                        icon={<Building2 className="w-3.5 h-3.5" />}
                    />
                    <InfoItem
                        label={t('applicationDetails.address', 'Address')}
                        value={proposer.address}
                        icon={<MapPinned className="w-3.5 h-3.5" />}
                        className="sm:col-span-2 lg:col-span-3"
                    />
                </div>
            </div>
        </section>
    )
}

/**
 * RiskLocationsSection - Standalone risk locations section
 */
export const RiskLocationsSection: React.FC<RiskLocationsSectionProps> = ({
    locations,
    isLoading = false,
}) => {
    const { t } = useTranslation()

    if (isLoading) {
        return (
            <div className="animate-fade-in">
                <div className="flex items-center gap-2 mb-4">
                    <div className="h-5 w-5 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
                    <div className="h-5 w-28 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
                </div>
                <LocationsSkeleton />
            </div>
        )
    }

    return (
        <section className="animate-fade-in">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-primary-100 dark:bg-primary-900">
                    <MapPin className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                </div>
                {t('applicationDetails.riskLocations', 'Risk Locations')}
                <span className="ml-auto text-sm font-normal text-slate-500 dark:text-slate-400">
                    {locations.length}{' '}
                    {locations.length === 1
                        ? t('applicationDetails.location', 'location')
                        : t('applicationDetails.locations', 'locations')}
                </span>
            </h3>

            <div className="space-y-3">
                {locations.length === 0 ? (
                    <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-8 text-center border border-slate-100 dark:border-slate-700/50">
                        <MapPin className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                        <p className="text-slate-500 dark:text-slate-400">
                            {t(
                                'applicationDetails.noLocations',
                                'No risk locations added'
                            )}
                        </p>
                    </div>
                ) : (
                    locations.map((loc, index) => (
                        <div
                            key={loc.id}
                            className={clsx(
                                'bg-gradient-to-br from-slate-50 to-slate-100/50 dark:from-slate-700 dark:to-slate-800',
                                'rounded-xl p-5 border border-slate-100 dark:border-slate-700/50',
                                'transition-all duration-200 hover:shadow-md hover:border-primary-200 dark:hover:border-slate-600',
                                'animate-fade-in'
                            )}
                            style={{ animationDelay: `${(index + 1) * 100}ms` }}
                        >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                                <Badge variant="primary" size="md">
                                    <MapPin className="w-3.5 h-3.5 mr-1" />
                                    {loc.type}{' '}
                                    {t(
                                        'applicationDetails.location',
                                        'Location'
                                    )}{' '}
                                    {loc.id}
                                </Badge>
                            </div>

                            <p className="text-slate-700 dark:text-slate-300 mb-4 flex items-start gap-2">
                                <MapPinned className="w-4 h-4 text-slate-400 dark:text-slate-500 mt-0.5 flex-shrink-0" />
                                {loc.address}
                            </p>

                            {loc.coverages.length > 0 && (
                                <div>
                                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                                        {t(
                                            'applicationDetails.coverages',
                                            'Coverages'
                                        )}
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {loc.coverages.map((cov) => (
                                            <span
                                                key={cov}
                                                className={clsx(
                                                    'px-3 py-1.5 text-xs font-medium rounded-full',
                                                    'bg-gradient-to-br from-emerald-100 to-emerald-50 dark:from-emerald-900 dark:to-emerald-800',
                                                    'text-emerald-700 dark:text-emerald-300',
                                                    'border border-emerald-200/60 dark:border-emerald-700/60',
                                                    'transition-all duration-200 hover:shadow-sm'
                                                )}
                                            >
                                                {cov}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>
        </section>
    )
}

/**
 * ApplicationDetails - Display proposer information and risk locations (combined)
 * For backward compatibility - uses ProposerDetailsSection and RiskLocationsSection
 *
 * @param proposer - Proposer information object
 * @param locations - Array of risk locations with coverages
 * @param isLoading - Show loading skeleton state
 */
export const ApplicationDetails: React.FC<ApplicationDetailsProps> = ({
    proposer,
    locations,
    isLoading = false,
}) => {
    return (
        <div className="space-y-8">
            <ProposerDetailsSection proposer={proposer} isLoading={isLoading} />
            <RiskLocationsSection locations={locations} isLoading={isLoading} />
        </div>
    )
}

export default ApplicationDetails
