/**
 * SectionLoader - Loading state for cards/sections
 *
 * Use for:
 * - Loading within a card or panel
 * - Partial page loading states
 * - Tab content loading
 *
 * Respects user's loader style preference from settings.
 */
import React from 'react';
import { clsx } from 'clsx';
import { Loader } from '../Loader';

interface SectionLoaderProps {
  /** Loader size */
  size?: 'sm' | 'md' | 'lg';
  /** Container className override */
  className?: string;
  /** Padding variant */
  padding?: 'sm' | 'md' | 'lg' | 'none';
}

export const SectionLoader: React.FC<SectionLoaderProps> = ({
  size = 'md',
  className,
  padding = 'md',
}) => {
  const paddingClass = {
    none: '',
    sm: 'py-4',
    md: 'py-8',
    lg: 'py-12',
  }[padding];

  return (
    <div
      className={clsx(
        'flex items-center justify-center w-full',
        paddingClass,
        className
      )}
      role="status"
      aria-busy="true"
    >
      <Loader size={size} />
    </div>
  );
};

export default SectionLoader;
