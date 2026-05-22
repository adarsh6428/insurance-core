import type { GradientColor, IGradientColorConfig } from './types'

export const GRADIENT_COLOR_MAP: Record<GradientColor, IGradientColorConfig> = {
    primary: {
        card: 'bg-gradient-to-br from-white via-slate-50/50 to-primary-50/20 dark:from-slate-800/80 dark:via-slate-800/40 dark:to-primary-900/10',
        header: 'bg-gradient-to-r from-primary-500/8 to-transparent dark:from-primary-400/5',
        iconBg: 'bg-primary-500/10 dark:bg-primary-400/10',
        iconColor: 'text-primary-600 dark:text-primary-400',
    },
    emerald: {
        card: 'bg-gradient-to-br from-white via-slate-50/50 to-emerald-50/20 dark:from-slate-800/80 dark:via-slate-800/40 dark:to-emerald-900/10',
        header: 'bg-gradient-to-r from-emerald-500/8 to-transparent dark:from-emerald-400/5',
        iconBg: 'bg-emerald-500/10 dark:bg-emerald-400/10',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
    },
    amber: {
        card: 'bg-gradient-to-br from-white via-slate-50/50 to-amber-50/20 dark:from-slate-800/80 dark:via-slate-800/40 dark:to-amber-900/10',
        header: 'bg-gradient-to-r from-amber-500/8 to-transparent dark:from-amber-400/5',
        iconBg: 'bg-amber-500/10 dark:bg-amber-400/10',
        iconColor: 'text-amber-600 dark:text-amber-400',
    },
    violet: {
        card: 'bg-gradient-to-br from-white via-slate-50/50 to-violet-50/20 dark:from-slate-800/80 dark:via-slate-800/40 dark:to-violet-900/10',
        header: 'bg-gradient-to-r from-violet-500/8 to-transparent dark:from-violet-400/5',
        iconBg: 'bg-violet-500/10 dark:bg-violet-400/10',
        iconColor: 'text-violet-600 dark:text-violet-400',
    },
    sky: {
        card: 'bg-gradient-to-br from-white via-slate-50/50 to-sky-50/20 dark:from-slate-800/80 dark:via-slate-800/40 dark:to-sky-900/10',
        header: 'bg-gradient-to-r from-sky-500/8 to-transparent dark:from-sky-400/5',
        iconBg: 'bg-sky-500/10 dark:bg-sky-400/10',
        iconColor: 'text-sky-600 dark:text-sky-400',
    },
    rose: {
        card: 'bg-gradient-to-br from-white via-slate-50/50 to-rose-50/20 dark:from-slate-800/80 dark:via-slate-800/40 dark:to-rose-900/10',
        header: 'bg-gradient-to-r from-rose-500/8 to-transparent dark:from-rose-400/5',
        iconBg: 'bg-rose-500/10 dark:bg-rose-400/10',
        iconColor: 'text-rose-600 dark:text-rose-400',
    },
    slate: {
        card: 'bg-gradient-to-br from-white via-slate-50/50 to-slate-50/40 dark:from-slate-800/80 dark:via-slate-800/40 dark:to-slate-700/20',
        header: 'bg-gradient-to-r from-slate-500/8 to-transparent dark:from-slate-400/5',
        iconBg: 'bg-slate-500/10 dark:bg-slate-400/10',
        iconColor: 'text-slate-600 dark:text-slate-400',
    },
}
