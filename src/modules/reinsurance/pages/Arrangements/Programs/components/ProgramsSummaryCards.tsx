/**
 * Summary cards displaying program statistics
 */
import { useTranslation } from '@/context/LanguageContext'
import { FolderKanban, GitBranch, Settings2, type LucideIcon } from 'lucide-react'

interface SummaryCardProps {
    icon: LucideIcon
    value: number
    label: string
    colorScheme: 'slate' | 'emerald' | 'cyan'
}

const colorClasses = {
    slate: {
        bg: 'bg-slate-50 dark:bg-slate-800/50',
        border: 'border-slate-200 dark:border-slate-700',
        iconBg: 'bg-slate-100 dark:bg-slate-700',
        iconColor: 'text-slate-600 dark:text-slate-400',
        value: 'text-slate-700 dark:text-slate-300',
        label: 'text-slate-600 dark:text-slate-400',
    },
    emerald: {
        bg: 'bg-emerald-50 dark:bg-emerald-900/20',
        border: 'border-emerald-200 dark:border-emerald-800',
        iconBg: 'bg-emerald-100 dark:bg-emerald-900/50',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        value: 'text-emerald-700 dark:text-emerald-300',
        label: 'text-emerald-600 dark:text-emerald-400',
    },
    cyan: {
        bg: 'bg-cyan-50 dark:bg-cyan-900/20',
        border: 'border-cyan-200 dark:border-cyan-800',
        iconBg: 'bg-cyan-100 dark:bg-cyan-900/50',
        iconColor: 'text-cyan-600 dark:text-cyan-400',
        value: 'text-cyan-700 dark:text-cyan-300',
        label: 'text-cyan-600 dark:text-cyan-400',
    },
}

function SummaryCard({ icon: Icon, value, label, colorScheme }: SummaryCardProps) {
    const colors = colorClasses[colorScheme]
    const displayValue = isNaN(value) || value === undefined || value === null ? 0 : value

    return (
        <div className={`${colors.bg} rounded-xl p-4 border ${colors.border}`}>
            <div className="flex items-center gap-3">
                <div className={`p-2 ${colors.iconBg} rounded-lg`}>
                    <Icon className={`w-5 h-5 ${colors.iconColor}`} />
                </div>
                <div>
                    <div className={`text-2xl font-bold ${colors.value}`}>
                        {displayValue}
                    </div>
                    <div className={`text-sm ${colors.label}`}>{label}</div>
                </div>
            </div>
        </div>
    )
}

interface ProgramsSummaryCardsProps {
    totalPrograms: number
    approvedCount: number
    totalPatterns: number
}

export function ProgramsSummaryCards({
    totalPrograms,
    approvedCount,
    totalPatterns,
}: ProgramsSummaryCardsProps) {
    const { t } = useTranslation()

    return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <SummaryCard
                icon={FolderKanban}
                value={totalPrograms}
                label={t(
                    'reinsurance.pages.programs.totalPrograms',
                    'Total Programs'
                )}
                colorScheme="slate"
            />
            <SummaryCard
                icon={Settings2}
                value={approvedCount}
                label={t('reinsurance.filters.approved', 'Approved')}
                colorScheme="emerald"
            />
            <SummaryCard
                icon={GitBranch}
                value={totalPatterns}
                label={t(
                    'reinsurance.pages.programs.cessionPatterns',
                    'Cession Patterns'
                )}
                colorScheme="cyan"
            />
        </div>
    )
}
