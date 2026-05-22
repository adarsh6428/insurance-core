/**
 * InfoRow - Shared info display row component
 * Used in detail pages to display label-value pairs with optional icons
 */
import React from 'react';
import { clsx } from 'clsx';

interface InfoRowProps {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  /** Size variant */
  size?: 'sm' | 'md';
  /** Show bottom border */
  border?: boolean;
  /** Truncate long values with ellipsis */
  truncate?: boolean;
  /** Copy button for value */
  copyable?: boolean;
  onCopy?: () => void;
  className?: string;
}

export const InfoRow: React.FC<InfoRowProps> = ({
  label,
  value,
  icon,
  size = 'md',
  border = true,
  truncate = false,
  copyable = false,
  onCopy,
  className = '',
}) => {
  const sizeStyles = {
    sm: {
      container: 'py-2',
      iconBox: 'w-6 h-6 rounded',
      icon: '[&>svg]:w-3 [&>svg]:h-3',
      label: 'text-[10px]',
      value: 'text-xs',
    },
    md: {
      container: 'py-3',
      iconBox: 'w-8 h-8 rounded-lg',
      icon: '[&>svg]:w-4 [&>svg]:h-4',
      label: 'text-xs',
      value: 'text-sm',
    },
  };

  const styles = sizeStyles[size];

  return (
    <div className={clsx(
      'flex items-start gap-3',
      styles.container,
      border && 'border-b border-slate-100 dark:border-slate-700 last:border-0',
      className
    )}>
      {icon && (
        <div className={clsx(
          styles.iconBox,
          'bg-slate-100 dark:bg-slate-700 flex items-center justify-center',
          'text-slate-500 dark:text-slate-400 shrink-0',
          styles.icon
        )}>
          {icon}
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className={clsx(styles.label, 'text-slate-500 dark:text-slate-400 mb-0.5')}>
          {label}
        </p>
        <div className="flex items-center gap-2">
          <p className={clsx(
            styles.value,
            'font-medium text-slate-800 dark:text-slate-200',
            truncate ? 'truncate' : 'break-words'
          )}>
            {value || '-'}
          </p>
          {copyable && value && onCopy && (
            <button
              onClick={onCopy}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              title="Copy"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default InfoRow;
