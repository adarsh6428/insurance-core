/**
 * LazyImage - Optimized image component with lazy loading
 *
 * Features:
 * - Native lazy loading with IntersectionObserver fallback
 * - Blur-up placeholder effect
 * - Automatic srcset for responsive images
 * - Error handling with fallback
 * - Dark mode aware placeholder
 * - Aspect ratio preservation
 */
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { clsx } from 'clsx';
import { ImageOff } from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';

export interface LazyImageProps {
  /** Image source URL */
  src: string;
  /** Alt text for accessibility */
  alt: string;
  /** Optional srcset for responsive images */
  srcSet?: string;
  /** Sizes attribute for responsive images */
  sizes?: string;
  /** Width of the image */
  width?: number | string;
  /** Height of the image */
  height?: number | string;
  /** Aspect ratio (e.g., "16/9", "4/3", "1/1") */
  aspectRatio?: string;
  /** Placeholder color or blur data URL */
  placeholder?: string;
  /** Object fit mode */
  objectFit?: 'contain' | 'cover' | 'fill' | 'none' | 'scale-down';
  /** Custom class name */
  className?: string;
  /** Container class name */
  containerClassName?: string;
  /** Callback when image loads */
  onLoad?: () => void;
  /** Callback when image fails to load */
  onError?: () => void;
  /** Fallback component when image fails */
  fallback?: React.ReactNode;
  /** Whether to use native loading="lazy" */
  useNativeLazy?: boolean;
  /** Root margin for intersection observer */
  rootMargin?: string;
  /** Threshold for intersection observer */
  threshold?: number;
}

export const LazyImage: React.FC<LazyImageProps> = ({
  src,
  alt,
  srcSet,
  sizes,
  width,
  height,
  aspectRatio,
  placeholder,
  objectFit = 'cover',
  className,
  containerClassName,
  onLoad,
  onError,
  fallback,
  useNativeLazy = true,
  rootMargin = '200px',
  threshold = 0.01,
}) => {
  const { t } = useTranslation();
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Intersection Observer for lazy loading
  useEffect(() => {
    if (useNativeLazy) {
      // Use native lazy loading
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsInView(true);
            observer.disconnect();
          }
        });
      },
      {
        rootMargin,
        threshold,
      }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [useNativeLazy, rootMargin, threshold]);

  // Handle image load
  const handleLoad = useCallback(() => {
    setIsLoaded(true);
    onLoad?.();
  }, [onLoad]);

  // Handle image error
  const handleError = useCallback(() => {
    setHasError(true);
    onError?.();
  }, [onError]);

  // Calculate aspect ratio style
  const aspectRatioStyle = aspectRatio
    ? { aspectRatio }
    : width && height
    ? { aspectRatio: `${width} / ${height}` }
    : undefined;

  // Default fallback
  const defaultFallback = (
    <div
      className={clsx(
        'flex flex-col items-center justify-center gap-2',
        'text-slate-400 dark:text-slate-500',
        'bg-slate-100 dark:bg-slate-800',
        'w-full h-full'
      )}
    >
      <ImageOff className="w-8 h-8" />
      <span className="text-xs">{t('common.failedToLoad', 'Failed to load')}</span>
    </div>
  );

  return (
    <div
      ref={containerRef}
      className={clsx(
        'relative overflow-hidden',
        'bg-slate-100 dark:bg-slate-800',
        containerClassName
      )}
      style={{
        width,
        height,
        ...aspectRatioStyle,
      }}
    >
      {/* Placeholder / Loading state */}
      {!isLoaded && !hasError && (
        <div
          className={clsx(
            'absolute inset-0',
            'animate-pulse',
            !placeholder && 'bg-slate-200 dark:bg-slate-700'
          )}
          style={
            placeholder
              ? {
                  backgroundImage: `url(${placeholder})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  filter: 'blur(10px)',
                  transform: 'scale(1.1)',
                }
              : undefined
          }
        />
      )}

      {/* Error state */}
      {hasError && (fallback || defaultFallback)}

      {/* Actual image */}
      {isInView && !hasError && (
        <img
          ref={imgRef}
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          width={typeof width === 'number' ? width : undefined}
          height={typeof height === 'number' ? height : undefined}
          loading={useNativeLazy ? 'lazy' : undefined}
          decoding="async"
          onLoad={handleLoad}
          onError={handleError}
          className={clsx(
            'w-full h-full',
            'transition-opacity duration-300',
            isLoaded ? 'opacity-100' : 'opacity-0',
            objectFit === 'contain' && 'object-contain',
            objectFit === 'cover' && 'object-cover',
            objectFit === 'fill' && 'object-fill',
            objectFit === 'none' && 'object-none',
            objectFit === 'scale-down' && 'object-scale-down',
            className
          )}
        />
      )}
    </div>
  );
};

/**
 * LazyBackgroundImage - Background image with lazy loading
 */
export const LazyBackgroundImage: React.FC<{
  src: string;
  className?: string;
  children?: React.ReactNode;
  rootMargin?: string;
}> = ({ src, className, children, rootMargin = '200px' }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Intersection Observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsInView(true);
            observer.disconnect();
          }
        });
      },
      { rootMargin }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [rootMargin]);

  // Preload image
  useEffect(() => {
    if (!isInView) return;

    const img = new Image();
    img.src = src;
    img.onload = () => setIsLoaded(true);
  }, [isInView, src]);

  return (
    <div
      ref={containerRef}
      className={clsx(
        'transition-opacity duration-500',
        isLoaded ? 'opacity-100' : 'opacity-0',
        className
      )}
      style={{
        backgroundImage: isInView ? `url(${src})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {children}
    </div>
  );
};

export default LazyImage;
