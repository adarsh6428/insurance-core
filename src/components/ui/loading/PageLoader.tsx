/**
 * PageLoader - Full page loading state component
 *
 * Use for:
 * - Initial page data fetching
 * - Route transitions with data loading
 * - Full page loading overlays
 *
 * Features:
 * - Respects user's loader style preference from settings
 * - Supports section-based messages from loader store
 * - Auto-rotates messages during loading
 * - Shows skeleton placeholders on initial load, spinner on subsequent loads
 */
import React, { useEffect, useRef } from 'react';
import { clsx } from 'clsx';
import { Loader } from '../Loader';
import { useTranslation } from '@/context/LanguageContext';
import { useLoaderMessages, useLoaderStore, useShowSkeleton } from '@/store/loaderStore';

interface PageLoaderProps {
  /** Optional loading message (overrides section-based messages) */
  message?: string;
  /** Show the loading message */
  showMessage?: boolean;
  /** Container className override */
  className?: string;
  /** Minimum height for the container */
  minHeight?: 'screen' | 'content' | 'auto';
  /** Section code for section-based messages */
  section?: string;
  /** Enable message rotation (default: true) */
  rotateMessages?: boolean;
  /** Message rotation interval in ms (default: 3000) */
  rotationInterval?: number;
  /** Enable skeleton mode on initial load (default: true) */
  enableSkeleton?: boolean;
  /** Skeleton layout type */
  skeletonLayout?: 'default' | 'card' | 'form' | 'table';
}

/** Skeleton placeholder component for initial load states */
const SkeletonPlaceholder: React.FC<{ layout: PageLoaderProps['skeletonLayout'] }> = ({ layout = 'default' }) => {
  const shimmerClass = 'animate-pulse bg-slate-200 dark:bg-slate-700 rounded';

  if (layout === 'card') {
    return (
      <div className="w-full max-w-2xl mx-auto space-y-4 p-6">
        <div className={clsx(shimmerClass, 'h-8 w-48')} />
        <div className={clsx(shimmerClass, 'h-4 w-full')} />
        <div className={clsx(shimmerClass, 'h-4 w-3/4')} />
        <div className="grid grid-cols-2 gap-4 pt-4">
          <div className={clsx(shimmerClass, 'h-24')} />
          <div className={clsx(shimmerClass, 'h-24')} />
        </div>
      </div>
    );
  }

  if (layout === 'form') {
    return (
      <div className="w-full max-w-xl mx-auto space-y-6 p-6">
        <div className={clsx(shimmerClass, 'h-8 w-40')} />
        {[1, 2, 3].map((i) => (
          <div key={i} className="space-y-2">
            <div className={clsx(shimmerClass, 'h-4 w-24')} />
            <div className={clsx(shimmerClass, 'h-10 w-full')} />
          </div>
        ))}
        <div className={clsx(shimmerClass, 'h-10 w-32 mt-4')} />
      </div>
    );
  }

  if (layout === 'table') {
    return (
      <div className="w-full max-w-4xl mx-auto space-y-4 p-6">
        <div className="flex justify-between items-center">
          <div className={clsx(shimmerClass, 'h-8 w-48')} />
          <div className={clsx(shimmerClass, 'h-10 w-32')} />
        </div>
        <div className="space-y-2">
          <div className={clsx(shimmerClass, 'h-12 w-full')} />
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className={clsx(shimmerClass, 'h-14 w-full')} />
          ))}
        </div>
      </div>
    );
  }

  // Default layout
  return (
    <div className="w-full max-w-3xl mx-auto space-y-6 p-6">
      <div className={clsx(shimmerClass, 'h-10 w-64')} />
      <div className="space-y-3">
        <div className={clsx(shimmerClass, 'h-4 w-full')} />
        <div className={clsx(shimmerClass, 'h-4 w-5/6')} />
        <div className={clsx(shimmerClass, 'h-4 w-4/6')} />
      </div>
      <div className="grid grid-cols-3 gap-4 pt-4">
        <div className={clsx(shimmerClass, 'h-32')} />
        <div className={clsx(shimmerClass, 'h-32')} />
        <div className={clsx(shimmerClass, 'h-32')} />
      </div>
    </div>
  );
};

export const PageLoader: React.FC<PageLoaderProps> = ({
  message,
  showMessage = true,
  className,
  minHeight = 'content',
  section,
  rotateMessages = true,
  rotationInterval = 3000,
  enableSkeleton = true,
  skeletonLayout = 'default',
}) => {
  const { t } = useTranslation();
  const { currentMessage, totalMessages } = useLoaderMessages();
  const nextMessage = useLoaderStore((s) => s.nextMessage);
  const setCurrentSection = useLoaderStore((s) => s.setCurrentSection);
  const showSkeleton = useShowSkeleton();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Set section when component mounts
  useEffect(() => {
    if (section) {
      setCurrentSection(section);
    }
  }, [section, setCurrentSection]);

  // Message rotation effect
  useEffect(() => {
    if (rotateMessages && totalMessages > 1 && !message) {
      intervalRef.current = setInterval(() => {
        nextMessage();
      }, rotationInterval);

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    }
  }, [rotateMessages, totalMessages, message, nextMessage, rotationInterval]);

  // Use provided message or section-based message
  const displayMessage = message ?? currentMessage?.message ?? t('common.loading', 'Loading...');

  const heightClass = {
    screen: 'min-h-screen',
    content: 'min-h-[400px] py-16',
    auto: 'py-16',
  }[minHeight];

  // Show skeleton on initial load if enabled
  if (enableSkeleton && showSkeleton) {
    return (
      <div
        className={clsx(
          'flex flex-col items-center justify-center',
          heightClass,
          className
        )}
        role="status"
        aria-busy="true"
        aria-label={t('common.loading', 'Loading...')}
      >
        <SkeletonPlaceholder layout={skeletonLayout} />
      </div>
    );
  }

  return (
    <div
      className={clsx(
        'flex flex-col items-center justify-center',
        heightClass,
        className
      )}
      role="status"
      aria-busy="true"
      aria-label={displayMessage}
    >
      <Loader size="lg" />
      {showMessage && (
        <p
          className={clsx(
            'mt-4 text-sm text-slate-500 dark:text-slate-400',
            'transition-opacity duration-300',
            rotateMessages && totalMessages > 1 && 'animate-pulse'
          )}
          key={displayMessage} // Key change triggers fade animation
        >
          {displayMessage}
        </p>
      )}
    </div>
  );
};

export default PageLoader;
