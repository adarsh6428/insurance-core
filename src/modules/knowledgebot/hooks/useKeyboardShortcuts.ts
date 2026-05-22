/**
 * useKeyboardShortcuts - Hook for registering keyboard shortcuts
 * Supports Ctrl/Cmd modifiers and prevents conflicts with input fields
 */
import { useEffect, useCallback } from 'react';

export interface KeyboardShortcut {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  action: () => void;
  description?: string;
}

/**
 * Check if event target is an input element
 */
function isInputElement(target: EventTarget | null): boolean {
  if (!target) return false;
  const element = target as HTMLElement;
  const tagName = element.tagName?.toLowerCase();
  return (
    tagName === 'input' ||
    tagName === 'textarea' ||
    tagName === 'select' ||
    element.isContentEditable
  );
}

/**
 * Hook for registering keyboard shortcuts
 * @param shortcuts - Array of shortcut definitions
 * @param enabled - Whether shortcuts are enabled (default: true)
 */
export function useKeyboardShortcuts(
  shortcuts: KeyboardShortcut[],
  enabled = true
) {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Skip if disabled or typing in input
      if (!enabled) return;

      // Allow shortcuts with Ctrl/Cmd even in inputs for specific keys
      const isInput = isInputElement(event.target);

      for (const shortcut of shortcuts) {
        const ctrlMatch = shortcut.ctrl ? (event.ctrlKey || event.metaKey) : !event.ctrlKey && !event.metaKey;
        const shiftMatch = shortcut.shift ? event.shiftKey : !event.shiftKey;
        const altMatch = shortcut.alt ? event.altKey : !event.altKey;
        const keyMatch = event.key.toLowerCase() === shortcut.key.toLowerCase();

        if (keyMatch && ctrlMatch && shiftMatch && altMatch) {
          // Skip non-modifier shortcuts when in input
          if (isInput && !shortcut.ctrl && !shortcut.alt) {
            continue;
          }

          event.preventDefault();
          event.stopPropagation();
          shortcut.action();
          return;
        }
      }
    },
    [shortcuts, enabled]
  );

  useEffect(() => {
    if (!enabled) return;

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown, enabled]);
}

/**
 * Common shortcuts factory — Alt-based to avoid browser conflicts
 */
export const createCommonShortcuts = {
  new: (action: () => void): KeyboardShortcut => ({
    key: 'n',
    alt: true,
    action,
    description: 'Create new item (Alt+N)',
  }),
  search: (action: () => void): KeyboardShortcut => ({
    key: 'f',
    alt: true,
    action,
    description: 'Focus search (Alt+F)',
  }),
  upload: (action: () => void): KeyboardShortcut => ({
    key: 'u',
    alt: true,
    action,
    description: 'Navigate to upload (Alt+U)',
  }),
  home: (action: () => void): KeyboardShortcut => ({
    key: 'h',
    alt: true,
    action,
    description: 'Navigate to dashboard (Alt+H)',
  }),
  escape: (action: () => void): KeyboardShortcut => ({
    key: 'Escape',
    action,
    description: 'Close/Cancel',
  }),
  delete: (action: () => void): KeyboardShortcut => ({
    key: 'Delete',
    action,
    description: 'Delete selected',
  }),
};

/**
 * Returns formatted shortcut descriptions for display in UI tooltips/cheat sheets
 */
export function getShortcutDescriptions(): Array<{ keys: string; description: string }> {
  return [
    { keys: 'Alt+N', description: 'Create new item' },
    { keys: 'Alt+F', description: 'Focus search' },
    { keys: 'Alt+U', description: 'Navigate to upload' },
    { keys: 'Alt+H', description: 'Navigate to dashboard' },
    { keys: 'Esc', description: 'Close / Cancel' },
    { keys: 'Del', description: 'Delete selected' },
  ];
}

export default useKeyboardShortcuts;
