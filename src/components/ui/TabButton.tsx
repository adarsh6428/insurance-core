/**
 * TabButton - Shared tab navigation button component
 * Uses primary theme colors for consistency
 * Supports template-based access control via accessId prop
 */
import React from 'react';
import { clsx } from 'clsx';
import { AccessControl } from './AccessControl';
import type { PermissionId } from '@/constants/permissions';

interface TabButtonProps {
  active: boolean;
  icon?: React.ReactNode;
  label: string;
  onClick: () => void;
  /** Optional count badge */
  badge?: number;
  /** Size variant */
  size?: 'sm' | 'md';
  /** Disabled state */
  disabled?: boolean;
  className?: string;
  /**
   * Permission ID(s) for access control - maps to licencemoduleuimap.dataattribute
   * Use PERMISSIONS constants for type safety.
   * If not provided, tab is always visible.
   */
  accessId?: PermissionId | PermissionId[];
  /**
   * How to evaluate multiple accessIds
   * 'all' = AND logic (default), 'any' = OR logic
   */
  accessMode?: 'all' | 'any';
}

export const TabButton: React.FC<TabButtonProps> = ({
  active,
  icon,
  label,
  onClick,
  badge,
  size = 'md',
  disabled = false,
  className = '',
  accessId,
  accessMode = 'all',
}) => {
  const sizeStyles = {
    sm: 'px-3 py-2 text-xs gap-1.5',
    md: 'px-4 py-3 text-sm gap-2',
  };

  const button = (
    <button
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        'flex items-center font-medium border-b-2 transition-all relative',
        sizeStyles[size],
        active
          ? 'tab-button-active'
          : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
    >
      {icon}
      {label}
      {badge !== undefined && badge >= 0 && (
        <span
          className={clsx(
            'px-1.5 py-0.5 text-[10px] font-semibold rounded-full tabular-nums',
            active
              ? 'bg-primary-100 text-primary-700 dark:bg-slate-700 dark:text-primary-300'
              : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
          )}
        >
          {badge}
        </span>
      )}
    </button>
  );

  // If accessId provided, wrap with AccessControl (delegates to centralized logic)
  if (accessId) {
    return (
      <AccessControl accessId={accessId} accessMode={accessMode}>
        {button}
      </AccessControl>
    );
  }

  return button;
};

export default TabButton;
