/**
 * Treaty Setup Detail Page
 * Displays treaty configuration information
 */
import { Card } from '@/components/ui'
import { useGoBack } from '@/hooks'
import type { TreatySetup } from '@/types/reinsurance/masters.types'
import {
    ArrowLeft,
    Edit2,
    FileText,
    Layers,
    RefreshCw,
    TrendingUp,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useNavigate, useParams } from 'react-router-dom'
import { RiStatusBadge } from '../../../shared'
import { GeneralTab } from './components/tabs'
import { useTreatyDetail } from './hooks/useTreatyDetail'

// Helper to determine if treaty type is proportional
const isProportionalTreatyType = (treatytypecode: string): boolean => {
    const proportionalTypes = [
        'QUOTASHARE',
        'SURPLUS',
        'OBLIGATORY',
        'NETRETENTION',
        'FACULTATIVE',
        'POOL',
    ]
    return proportionalTypes.includes(treatytypecode?.toUpperCase() || '')
}

export function TreatyDetail() {
    const { t } = useTranslation()
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const goBack = useGoBack('/reinsurance/treaties')

    const [isRefreshing, setIsRefreshing] = useState(false)

    const { treaty, isLoading, error, refresh } = useTreatyDetail(id || null)

    const handleRefresh = async () => {
        setIsRefreshing(true)
        await refresh()
        setIsRefreshing(false)
    }

    const handleEdit = () => {
        if (treaty) {
            navigate(`/reinsurance/treaties/${treaty.treatyid}/edit`)
        }
    }

    // Loading state
    if (isLoading) {
        return (
            <div className="p-6">
                <div className="animate-pulse space-y-6">
                    <div className="h-32 bg-slate-200 dark:bg-slate-700 rounded-2xl" />
                    <div className="h-96 bg-slate-200 dark:bg-slate-700 rounded-2xl" />
                </div>
            </div>
        )
    }

    // Error state
    if (error || !treaty) {
        return (
            <div className="p-6">
                <Card className="p-8 text-center">
                    <FileText className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                    <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t(
                            'reinsurance.pages.treaties.notFound',
                            'Treaty Not Found'
                        )}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        {error ||
                            t(
                                'reinsurance.pages.treaties.notFoundDesc',
                                'The requested treaty could not be found.'
                            )}
                    </p>
                    <button
                        onClick={goBack}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        {t('common.backToList', 'Back to List')}
                    </button>
                </Card>
            </div>
        )
    }

    const isProportional = isProportionalTreatyType(treaty.treatytypecode)
    const Icon = isProportional ? Layers : TrendingUp

    return (
        <div className="p-6 space-y-6">
            {/* Header */}
            <Header
                treaty={treaty}
                isProportional={isProportional}
                Icon={Icon}
                goBack={goBack}
                onRefresh={handleRefresh}
                isRefreshing={isRefreshing}
                onEdit={handleEdit}
                t={t}
            />

            {/* Main Content */}
            <Card padding="none" variant="default">
                <div className="p-6">
                    <GeneralTab treaty={treaty} />
                </div>
            </Card>
        </div>
    )
}

// Header Component
interface HeaderProps {
    treaty: TreatySetup
    isProportional: boolean
    Icon: typeof Layers
    goBack: () => void
    onRefresh: () => void
    isRefreshing: boolean
    onEdit: () => void
    t: ReturnType<typeof useTranslation>['t']
}

function Header({
    treaty,
    isProportional,
    Icon,
    goBack,
    onRefresh,
    isRefreshing,
    onEdit,
    t,
}: HeaderProps) {
    const iconBgGradient = isProportional
        ? 'from-blue-500 to-blue-600'
        : 'from-purple-500 to-purple-600'

    const categoryLabel = isProportional
        ? t('reinsurance.pages.treaties.proportional', 'Proportional')
        : t('reinsurance.pages.treaties.nonProportional', 'Non-Proportional')

    return (
        <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/50 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
            {/* Top gradient line */}
            <div
                className={`absolute top-0 inset-x-0 h-1 bg-linear-to-r ${
                    isProportional
                        ? 'from-blue-400 via-blue-500 to-blue-600'
                        : 'from-purple-400 via-purple-500 to-purple-600'
                } pointer-events-none`}
            />

            <div className="relative p-6">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    {/* Left side */}
                    <div className="flex items-start gap-4">
                        <button
                            onClick={goBack}
                            className="w-11 h-11 rounded-xl flex items-center justify-center bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors shadow-xs"
                            title={t('common.back', 'Back')}
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </button>

                        <div
                            className={`w-14 h-14 rounded-xl flex items-center justify-center bg-linear-to-br ${iconBgGradient} shadow-lg`}
                        >
                            <Icon className="w-7 h-7 text-white" />
                        </div>

                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white truncate">
                                    {treaty.treatyname}
                                </h1>
                                <RiStatusBadge
                                    status={
                                        treaty.isactive
                                            ? 'confirmed'
                                            : 'cancelled'
                                    }
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                                <span className="font-mono bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded">
                                    {treaty.treatycode}
                                </span>
                                <span>•</span>
                                <span
                                    className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${
                                        isProportional
                                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                            : 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                                    }`}
                                >
                                    {categoryLabel}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Right side */}
                    <div className="flex items-center gap-2 sm:shrink-0">
                        <button
                            onClick={onRefresh}
                            disabled={isRefreshing}
                            className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
                            title={t('common.refresh', 'Refresh')}
                        >
                            <RefreshCw
                                className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`}
                            />
                        </button>
                        <button
                            onClick={onEdit}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg text-white transition-colors ${
                                isProportional
                                    ? 'bg-blue-600 hover:bg-blue-700'
                                    : 'bg-purple-600 hover:bg-purple-700'
                            }`}
                        >
                            <Edit2 className="w-4 h-4" />
                            {t('common.edit', 'Edit')}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default TreatyDetail
