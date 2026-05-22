/**
 * Summary cards displaying treaty statistics
 */
import { FileText, Layers, TrendingUp, type LucideIcon } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

interface SummaryCardProps {
    icon: LucideIcon
    value: number
    label: string
    colorScheme: 'blue' | 'purple' | 'emerald'
}

const colorClasses = {
    blue: {
        bg: 'bg-blue-50 dark:bg-blue-900/20',
        border: 'border-blue-200 dark:border-blue-800',
        iconBg: 'bg-blue-100 dark:bg-blue-900/50',
        iconColor: 'text-blue-600 dark:text-blue-400',
        value: 'text-blue-700 dark:text-blue-300',
        label: 'text-blue-600 dark:text-blue-400',
    },
    purple: {
        bg: 'bg-purple-50 dark:bg-purple-900/20',
        border: 'border-purple-200 dark:border-purple-800',
        iconBg: 'bg-purple-100 dark:bg-purple-900/50',
        iconColor: 'text-purple-600 dark:text-purple-400',
        value: 'text-purple-700 dark:text-purple-300',
        label: 'text-purple-600 dark:text-purple-400',
    },
    emerald: {
        bg: 'bg-emerald-50 dark:bg-emerald-900/20',
        border: 'border-emerald-200 dark:border-emerald-800',
        iconBg: 'bg-emerald-100 dark:bg-emerald-900/50',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        value: 'text-emerald-700 dark:text-emerald-300',
        label: 'text-emerald-600 dark:text-emerald-400',
    },
}

function SummaryCard({ icon: Icon, value, label, colorScheme }: SummaryCardProps) {
    const colors = colorClasses[colorScheme]

    return (
        <div className={`${colors.bg} rounded-xl p-4 border ${colors.border}`}>
            <div className="flex items-center gap-3">
                <div className={`p-2 ${colors.iconBg} rounded-lg`}>
                    <Icon className={`w-5 h-5 ${colors.iconColor}`} />
                </div>
                <div>
                    <div className={`text-2xl font-bold ${colors.value}`}>
                        {value}
                    </div>
                    <div className={`text-sm ${colors.label}`}>
                        {label}
                    </div>
                </div>
            </div>
        </div>
    )
}

interface TreatySummaryCardsProps {
    proportionalCount: number
    nonProportionalCount: number
    approvedCount: number
}

export function TreatySummaryCards({
    proportionalCount,
    nonProportionalCount,
    approvedCount,
}: TreatySummaryCardsProps) {
    const { t } = useTranslation()

    return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <SummaryCard
                icon={Layers}
                value={proportionalCount}
                label={t('reinsurance.pages.riGroups.proportional', 'Proportional')}
                colorScheme="blue"
            />
            <SummaryCard
                icon={TrendingUp}
                value={nonProportionalCount}
                label={t('reinsurance.pages.riGroups.nonProportional', 'Non-Proportional')}
                colorScheme="purple"
            />
            <SummaryCard
                icon={FileText}
                value={approvedCount}
                label={t('reinsurance.filters.approved', 'Approved')}
                colorScheme="emerald"
            />
        </div>
    )
}
