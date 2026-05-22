/**
 * MasterLoadingState - Loading spinner for master data pages
 */
import React from 'react';
import type { ThemeColor } from './MasterPageHeader';

interface MasterLoadingStateProps {
  message?: string;
  /** Theme color for spinner */
  color?: ThemeColor;
}

const spinnerColorClasses: Record<ThemeColor, string> = {
  primary: 'border-primary-500',
  amber: 'border-amber-500',
  cyan: 'border-cyan-500',
  emerald: 'border-emerald-500',
  violet: 'border-violet-500',
  rose: 'border-rose-500',
  blue: 'border-blue-500',
  slate: 'border-slate-500',
};

export const MasterLoadingState: React.FC<MasterLoadingStateProps> = ({
  message = 'Loading...',
  color = 'amber',
}) => {
  const spinnerColor = spinnerColorClasses[color];

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-12">
      <div className="flex flex-col items-center justify-center gap-3">
        <div className={`w-6 h-6 border-2 ${spinnerColor} border-t-transparent rounded-full animate-spin`} />
        <p className="text-sm text-gray-500 dark:text-gray-400">{message}</p>
      </div>
    </div>
  );
};

export default MasterLoadingState;
