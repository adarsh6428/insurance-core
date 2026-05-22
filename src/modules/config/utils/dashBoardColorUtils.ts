export interface ColorClasses {
  bg: string;
  hoverBg: string;
  iconBg: string;
  icon: string;
  border: string;
}

export type CardColor = 'violet' | 'blue' | 'emerald' | 'amber';



/**
 * Color configuration utilities for UI components
 */
export const colorClasses: Record<CardColor, ColorClasses> = {
  violet: {
    bg: 'bg-violet-100 dark:bg-violet-900/20',
    hoverBg: 'hover:bg-violet-300 dark:hover:bg-violet-900/20',
    iconBg: 'bg-violet-100 dark:bg-violet-800/40',
    icon: 'text-violet-600 dark:text-violet-400',
    border: 'border-violet-100 dark:border-violet-800/50',
  },
  blue: {
    bg: 'bg-blue-100 dark:bg-blue-900/20',
    hoverBg: 'hover:bg-blue-200 dark:hover:bg-blue-900/20',
    iconBg: 'bg-blue-100 dark:bg-blue-800/40',
    icon: 'text-blue-600 dark:text-blue-400',
    border: 'border-blue-100 dark:border-blue-800/50',
  },
  emerald: {
    bg: 'bg-emerald-100 dark:bg-emerald-900/20',
    hoverBg: 'hover:bg-emerald-200 dark:hover:bg-emerald-900/20',
    iconBg: 'bg-emerald-100 dark:bg-emerald-800/40',
    icon: 'text-emerald-600 dark:text-emerald-400',
    border: 'border-emerald-100 dark:border-emerald-800/50',
  },
  amber: {
    bg: 'bg-amber-100 dark:bg-amber-900/20',
    hoverBg: 'hover:bg-amber-200 dark:hover:bg-amber-900/20',
    iconBg: 'bg-amber-100 dark:bg-amber-800/40',
    icon: 'text-amber-600 dark:text-amber-400',
    border: 'border-amber-100 dark:border-amber-800/50',
  },
};

export const shadowColor: Record<CardColor, string> = {
  blue: 'hover:shadow-blue-300/30 focus:ring-blue-500',
  emerald: 'hover:shadow-emerald-300/30 focus:ring-emerald-500',
  violet: 'hover:shadow-violet-300/30 focus:ring-violet-500',
  amber: 'hover:shadow-amber-300/30 focus:ring-amber-500',
};

