/**
 * GenericAutocomplete - Truly generic autocomplete input with infinite scroll
 * Works with ANY data type via TypeScript generics and hook injection
 *
 * @example
 * <GenericAutocomplete<BankMasterItem>
 *   useDataHook={(opts) => useBankMaster({ searchTerm: opts.searchTerm, enabled: opts.enabled })}
 *   formatDisplay={(bank) => `${bank.bankname} (${bank.ifsccode})`}
 *   onChange={(value, item) => setBank(item)}
 * />
 */
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X, ChevronDown } from 'lucide-react';
import { clsx } from 'clsx';
import { useFieldRegistry } from '@/context/FormProgressContext';

interface GenericAutocompleteProps<TItem = Record<string, any>> {
  /** Items to display in dropdown */
  items: TItem[];

  /** Loading state */
  isLoading: boolean;

  /** Whether there are more items to load */
  hasMore: boolean;

  /** Callback to load more items */
  loadMore: () => void;

  /** Function to format each item for display in dropdown */
  formatDisplay: (item: TItem) => string;

  /** Called when value changes or item selected */
  onChange: (value: string, item?: TItem) => void;

  /** Called when search term changes (for debounced search) */
  onSearchChange?: (searchTerm: string) => void;

  /** Prefetch when the estimated visible index reaches this count */
  prefetchIndex?: number;

  // UI props (same as original AutocompleteInput)
  /** Field name - used for form tracking */
  name?: string;
  label?: string;
  value?: string;
  placeholder?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
  icon?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

export const GenericAutocomplete = <TItem extends Record<string, any>>({
  items,
  isLoading,
  hasMore,
  loadMore,
  formatDisplay,
  name,
  label,
  value,
  onChange,
  onSearchChange,
  prefetchIndex,
  placeholder = 'Start typing...',
  error,
  required = false,
  disabled = false,
  readOnly = false,
  className,
  icon,
  size = 'md',
}: GenericAutocompleteProps<TItem>) => {
  // Self-register with parent TrackedFormSection if name + required
  useFieldRegistry(name, required);

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  const dropdownRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Update dropdown position when it opens or on scroll/resize
  useEffect(() => {
    if (!isOpen || !inputRef.current) return;

    const updatePosition = () => {
      const rect = inputRef.current?.getBoundingClientRect();
      if (rect) {
        // For position: fixed, use viewport-relative coordinates directly
        // getBoundingClientRect() already returns viewport coords, no need to add scrollY/scrollX
        setDropdownPosition({
          top: rect.bottom + 4,
          left: rect.left,
          width: rect.width,
        });
      }
    };

    updatePosition();
    // Listen to scroll on window with capture to catch all scroll events
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);

    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current && !containerRef.current.contains(target) &&
        dropdownRef.current && !dropdownRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  // Handle input change with debounce
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const search = e.target.value;
    setSearchTerm(search);
    onChange(search); // Update parent with typed value

    // Clear previous timeout
    if (searchDebounce) {
      clearTimeout(searchDebounce);
    }

    // Set new timeout for debounced search
    const timeout = setTimeout(() => {
      onSearchChange?.(search); // Notify parent of debounced search
    }, 300);

    setSearchDebounce(timeout);

    // Keep dropdown open if not disabled/readonly
    if (!disabled && !readOnly) {
      setIsOpen(true);
    }
  };

  // Compute buffer from end based on first batch (e.g. 100 items - prefetchIndex 80 = 20)
  const bufferFromEndRef = useRef<number | null>(null);
  const loadMoreRequestedRef = useRef(false);

  useEffect(() => {
    if (items.length > 0 && prefetchIndex != null && bufferFromEndRef.current === null) {
      bufferFromEndRef.current = Math.max(items.length - prefetchIndex, 0);
    }
  }, [items.length, prefetchIndex]);

  // Reset guard when new items arrive so next threshold can trigger
  useEffect(() => {
    loadMoreRequestedRef.current = false;
  }, [items.length]);

  // Handle scroll for infinite loading
  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;

      // Estimate the visible index to prefetch earlier if desired.
      const firstItem = e.currentTarget.querySelector('button') as HTMLElement | null;
      const itemHeight = firstItem?.offsetHeight || 0;
      const estimatedIndex = itemHeight
        ? Math.floor((scrollTop + clientHeight) / itemHeight)
        : 0;
      // Scale threshold with total items so it triggers once per page
      const thresholdIndex = prefetchIndex != null
        ? items.length - (bufferFromEndRef.current ?? Math.max(items.length - prefetchIndex, 0))
        : Math.floor(items.length * 0.8);

      const reachedIndexThreshold =
        itemHeight > 0 && estimatedIndex >= thresholdIndex && thresholdIndex > 0;
      const reachedScrollThreshold = scrollTop + clientHeight >= scrollHeight * 0.8;

      if ((reachedIndexThreshold || reachedScrollThreshold) && hasMore && !isLoading && !loadMoreRequestedRef.current) {
        loadMoreRequestedRef.current = true;
        loadMore();
      }
    },
    [hasMore, isLoading, loadMore, items.length, prefetchIndex]
  );

  // Handle option selection
  const handleSelect = useCallback(
    (item: TItem) => {
      onChange(formatDisplay(item), item);
      setIsOpen(false);
      onSearchChange?.(''); // Clear search to avoid refetch
      // Don't set searchTerm here - let the value prop control it
      // The parent's onChange will update the value prop, which will sync back to searchTerm
    },
    [onChange, formatDisplay, onSearchChange]
  );

  // Handle clear
  const handleClear = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setSearchTerm('');
      onSearchChange?.(''); // Clear debounced search
      onChange('');
      setIsOpen(false);
      if (inputRef.current) {
        inputRef.current.focus();
      }
    },
    [onChange, onSearchChange]
  );

  // Handle input focus - open dropdown
  const handleFocus = () => {
    if (!disabled && !readOnly) {
      setIsOpen(true);
      // Notify parent of current search term when opening
      onSearchChange?.(searchTerm);
    }
  };

  // Update search term when value prop changes (controlled component)
  useEffect(() => {
    // Always sync searchTerm with value prop to ensure consistency
    if (value !== undefined) {
      setSearchTerm(value);
    }
  }, [value]);

  // Clean up timeout on unmount
  useEffect(() => {
    return () => {
      if (searchDebounce) {
        clearTimeout(searchDebounce);
      }
    };
  }, [searchDebounce]);

  // Size classes
  const sizeClasses = {
    sm: 'text-sm py-1.5 px-3',
    md: 'text-sm py-2 px-3',
    lg: 'text-base py-2.5 px-4',
  };

  // Render dropdown content
  const renderDropdown = () => {
    if (!isOpen || disabled || readOnly) return null;

    return (
      <div
        ref={dropdownRef}
        className={clsx(
          'fixed z-[10000] rounded-lg border',
          'border-slate-200 dark:border-slate-700',
          'bg-white dark:bg-slate-800 shadow-lg',
          'max-h-[300px] flex flex-col'
        )}
        style={{
          top: `${dropdownPosition.top}px`,
          left: `${dropdownPosition.left}px`,
          width: `${dropdownPosition.width}px`,
        }}
      >
        <div
          ref={listRef}
          onScroll={handleScroll}
          className="overflow-y-auto flex-1 p-1"
        >
          {isLoading && items.length === 0 ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="w-5 h-5 text-primary-500 animate-spin" />
            </div>
          ) : items.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              {searchTerm ? 'No results found' : 'No options available'}
            </div>
          ) : (
            <>
              {items.map((item, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => handleSelect(item)}
                  className={clsx(
                    'w-full text-left px-3 py-2 rounded-md text-sm transition-colors',
                    'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                  )}
                >
                  {formatDisplay(item)}
                </button>
              ))}

              {/* Loading indicator for pagination */}
              {isLoading && items.length > 0 && (
                <div className="flex items-center justify-center py-3">
                  <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
                  <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                    Loading more...
                  </span>
                </div>
              )}

              {/* Load more indicator */}
              {hasMore && !isLoading && (
                <div className="text-center py-2 text-xs text-slate-500 dark:text-slate-400">
                  Scroll for more...
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={clsx('relative', className)} ref={containerRef}>
      {/* Label */}
      {label && (
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}

      {/* Input field */}
      <div className="relative">
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
            {React.cloneElement(icon as React.ReactElement, {
              className: 'w-4 h-4 text-slate-400',
            })}
          </div>
        )}
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={handleFocus}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          className={clsx(
            'w-full rounded-lg border transition-colors',
            'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100',
            sizeClasses[size],
            icon && 'pl-10',
            (value || searchTerm) && !disabled && !readOnly && 'pr-16',
            error
              ? 'border-rose-300 dark:border-rose-700 focus:border-rose-500 focus:ring-rose-500/20'
              : 'border-slate-200 dark:border-slate-700 focus:border-primary-500 focus:ring-primary-500/20',
            disabled && 'opacity-60 cursor-not-allowed bg-slate-50 dark:bg-slate-900',
            readOnly && 'opacity-60 cursor-default bg-slate-100 dark:bg-slate-800',
            !disabled && !readOnly && 'hover:border-slate-300 dark:hover:border-slate-600',
            isOpen && 'border-primary-500 ring-2 ring-primary-500/20'
          )}
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {(value || searchTerm) && !disabled && !readOnly && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
            >
              <X className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300" />
            </button>
          )}
          {!disabled && !readOnly && (
            <ChevronDown
              className={clsx(
                'w-4 h-4 text-slate-400 transition-transform',
                isOpen && 'rotate-180'
              )}
            />
          )}
        </div>
      </div>

      {/* Error message */}
      {error && (
        <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">{error}</p>
      )}

      {/* Dropdown Portal */}
      {typeof window !== 'undefined' && createPortal(renderDropdown(), document.body)}
    </div>
  );
};
