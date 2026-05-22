import { useLayoutEffect, useRef, useCallback } from 'react';

interface UseScrollToEditableOptions {
  /** Whether the component is in edit mode */
  isEditMode: boolean;
  /** Whether initial data is still loading */
  isLoading: boolean;
  /** Selector for editable elements. Defaults to inputs, selects, textareas that are not readonly/disabled */
  selector?: string;
  /** Whether to highlight the editable fields with a blink animation */
  highlightFields?: boolean;
  /** CSS class to add for highlighting. Defaults to 'field-highlight-blink' */
  highlightClass?: string;
  /** Duration of highlight animation in ms. Defaults to 3000 */
  highlightDuration?: number;
  /** Scroll behavior. Defaults to 'smooth' */
  scrollBehavior?: ScrollBehavior;
  /** Scroll block position. Defaults to 'center' */
  scrollBlock?: ScrollLogicalPosition;
}

const DEFAULT_SELECTOR = 'input:not([readonly]):not([disabled]), select:not([disabled]), textarea:not([readonly]):not([disabled])';

/**
 * Hook to scroll to the first editable field when entering edit mode.
 * Uses useLayoutEffect to properly wait for DOM updates instead of setTimeout.
 *
 * @example
 * ```tsx
 * const containerRef = useScrollToEditable({
 *   isEditMode,
 *   isLoading: initialLoading,
 *   highlightFields: true,
 * });
 *
 * return <div ref={containerRef}>...</div>;
 * ```
 */
export function useScrollToEditable(options: UseScrollToEditableOptions) {
  const {
    isEditMode,
    isLoading,
    selector = DEFAULT_SELECTOR,
    highlightFields = true,
    highlightClass = 'field-highlight-blink',
    highlightDuration = 3000,
    scrollBehavior = 'smooth',
    scrollBlock = 'center',
  } = options;

  const containerRef = useRef<HTMLDivElement>(null);
  const hasScrolled = useRef(false);

  // Reset scroll flag when leaving edit mode
  useLayoutEffect(() => {
    if (!isEditMode) {
      hasScrolled.current = false;
    }
  }, [isEditMode]);

  useLayoutEffect(() => {
    // Only proceed if in edit mode, not loading, and haven't scrolled yet
    if (!isEditMode || isLoading || hasScrolled.current) return;

    const container = containerRef.current;
    if (!container) return;

    // Find all editable elements within the container
    const editableInputs = container.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(selector);

    // Filter to only visible editable inputs
    const visibleEditableInputs = Array.from(editableInputs).filter((input) => {
      const rect = input.getBoundingClientRect();
      const style = window.getComputedStyle(input);
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        style.visibility !== 'hidden' &&
        style.display !== 'none'
      );
    });

    if (visibleEditableInputs.length > 0) {
      // Scroll to the first editable input
      visibleEditableInputs[0].scrollIntoView({
        behavior: scrollBehavior,
        block: scrollBlock,
      });

      // Optionally highlight all editable fields
      if (highlightFields) {
        visibleEditableInputs.forEach((input) => {
          input.classList.add(highlightClass);
        });

        // Remove highlight class after animation completes
        const timeoutId = window.setTimeout(() => {
          visibleEditableInputs.forEach((input) => {
            input.classList.remove(highlightClass);
          });
        }, highlightDuration);

        // Cleanup timeout on unmount
        hasScrolled.current = true;
        return () => {
          window.clearTimeout(timeoutId);
          visibleEditableInputs.forEach((input) => {
            input.classList.remove(highlightClass);
          });
        };
      }

      hasScrolled.current = true;
    }
  }, [isEditMode, isLoading, selector, highlightFields, highlightClass, highlightDuration, scrollBehavior, scrollBlock]);

  // Expose a manual trigger for cases where you need to re-scroll
  const scrollToEditable = useCallback(() => {
    hasScrolled.current = false;
  }, []);

  return { containerRef, scrollToEditable };
}

export default useScrollToEditable;
