/**
 * Loader - Theme-aware loading indicator component
 *
 * Uses the user's preferred loader style from the theme store.
 * Provides consistent loading UI across the entire application.
 *
 * @example
 * <Loader />                    // Uses user's preferred style
 * <Loader size="lg" />          // Large loader
 * <Loader style="spinner" />    // Override to specific style
 */
import React from 'react';
import { clsx } from 'clsx';
import { useThemeStore, type LoaderStyle } from '@/store/themeStore';

interface LoaderProps {
  /** Size variant */
  size?: 'sm' | 'md' | 'lg';
  /** Override loader style (uses theme preference if not specified) */
  style?: LoaderStyle;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Loader component that respects user's appearance preferences
 */
export const Loader: React.FC<LoaderProps> = ({
  size = 'md',
  style,
  className,
}) => {
  const { appearance } = useThemeStore();

  // Use provided style or fall back to user preference
  const loaderStyle = style ?? appearance.loaderStyle;

  // Size class mapping
  const sizeClass = size === 'sm' ? 'loader-sm' : size === 'lg' ? 'loader-lg' : '';

  // All loaders use data-animate="preserve" to keep animations
  // even when user has disabled animations (loaders are functional indicators)
  const animateAttr = { 'data-animate': 'preserve' } as const;

  switch (loaderStyle) {
    case 'spinner':
      return <div className={clsx('loader-spinner', sizeClass, className)} {...animateAttr} />;

    case 'pulse':
      return <div className={clsx('loader-pulse', sizeClass, className)} {...animateAttr} />;

    case 'dots':
      return (
        <div className={clsx('loader-dots', sizeClass, className)} {...animateAttr}>
          <span />
          <span />
          <span />
        </div>
      );

    case 'bars':
      return (
        <div className={clsx('loader-bars', sizeClass, className)} {...animateAttr}>
          <span />
          <span />
          <span />
        </div>
      );

    case 'ring':
      return <div className={clsx('loader-ring', sizeClass, className)} {...animateAttr} />;

    case 'orbit':
      return (
        <div className={clsx('loader-orbit', sizeClass, className)} {...animateAttr}>
          <span />
          <span />
          <span />
        </div>
      );

    default:
      return <div className={clsx('loader-spinner', sizeClass, className)} {...animateAttr} />;
  }
};

export default Loader;
