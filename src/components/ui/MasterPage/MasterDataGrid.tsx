/**
 * MasterDataGrid - Grid container for master data cards
 */
import React from 'react';

interface MasterDataGridProps {
  children: React.ReactNode;
  /** Number of columns at different breakpoints */
  columns?: {
    sm?: number;
    md?: number;
    lg?: number;
    xl?: number;
  };
  className?: string;
}

export const MasterDataGrid: React.FC<MasterDataGridProps> = ({
  children,
  columns = { sm: 2, lg: 3, xl: 4 },
  className = '',
}) => {
  const getGridCols = () => {
    const classes = ['grid-cols-1'];
    if (columns.sm) classes.push(`sm:grid-cols-${columns.sm}`);
    if (columns.md) classes.push(`md:grid-cols-${columns.md}`);
    if (columns.lg) classes.push(`lg:grid-cols-${columns.lg}`);
    if (columns.xl) classes.push(`xl:grid-cols-${columns.xl}`);
    return classes.join(' ');
  };

  return (
    <div className={`bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden ${className}`}>
      <div className={`grid ${getGridCols()}`}>
        {children}
      </div>
    </div>
  );
};

export default MasterDataGrid;
