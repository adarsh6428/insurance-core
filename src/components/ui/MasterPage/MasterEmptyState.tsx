/**
 * MasterEmptyState - Empty data state for master data pages
 */
import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface MasterEmptyStateProps {
  icon: LucideIcon;
  message?: string;
}

export const MasterEmptyState: React.FC<MasterEmptyStateProps> = ({
  icon: Icon,
  message = 'No data found',
}) => {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-12 text-center">
      <Icon className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
      <p className="text-gray-500 dark:text-gray-400">{message}</p>
    </div>
  );
};

export default MasterEmptyState;
