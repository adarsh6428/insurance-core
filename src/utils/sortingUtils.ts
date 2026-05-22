/**
 * Sorting Utilities
 * Centralized sorting functions for consistent ordering
 * Replaces 15+ duplicate sorting implementations
 */

/**
 * Generic interface for items with sequence property
 */
interface WithSequence {
  keysequence?: number;
  sequence?: number;
}

/**
 * Sorts items by sequence (keysequence or sequence property)
 * Returns a new sorted array (does not mutate original)
 */
export function sortBySequence<T extends WithSequence>(
  items: T[],
  defaultSequence = 999
): T[] {
  return [...items].sort((a, b) => {
    const aSeq = a.keysequence ?? a.sequence ?? defaultSequence;
    const bSeq = b.keysequence ?? b.sequence ?? defaultSequence;
    return aSeq - bSeq;
  });
}

/**
 * Sorts items by a numeric property
 */
export function sortByNumber<T>(
  items: T[],
  key: keyof T,
  order: 'asc' | 'desc' = 'asc'
): T[] {
  return [...items].sort((a, b) => {
    const aVal = Number(a[key]) || 0;
    const bVal = Number(b[key]) || 0;
    return order === 'asc' ? aVal - bVal : bVal - aVal;
  });
}

/**
 * Sorts items by a string property
 */
export function sortByString<T>(
  items: T[],
  key: keyof T,
  order: 'asc' | 'desc' = 'asc'
): T[] {
  return [...items].sort((a, b) => {
    const aVal = String(a[key] || '').toLowerCase();
    const bVal = String(b[key] || '').toLowerCase();
    const comparison = aVal.localeCompare(bVal);
    return order === 'asc' ? comparison : -comparison;
  });
}

/**
 * Sorts items by date property
 */
export function sortByDate<T>(
  items: T[],
  key: keyof T,
  order: 'asc' | 'desc' = 'desc'
): T[] {
  return [...items].sort((a, b) => {
    const aDate = new Date(a[key] as string).getTime() || 0;
    const bDate = new Date(b[key] as string).getTime() || 0;
    return order === 'asc' ? aDate - bDate : bDate - aDate;
  });
}

/**
 * Creates a comparator function for sorting
 */
export function createComparator<T>(
  key: keyof T,
  order: 'asc' | 'desc' = 'asc'
): (a: T, b: T) => number {
  return (a: T, b: T) => {
    const aVal = a[key];
    const bVal = b[key];

    if (aVal === bVal) return 0;
    if (aVal === null || aVal === undefined) return 1;
    if (bVal === null || bVal === undefined) return -1;

    const comparison = aVal > bVal ? 1 : -1;
    return order === 'asc' ? comparison : -comparison;
  };
}

/**
 * Multi-key sorting
 */
export function sortByMultiple<T>(
  items: T[],
  keys: Array<{ key: keyof T; order?: 'asc' | 'desc' }>
): T[] {
  const comparators = keys.map(({ key, order = 'asc' }) =>
    createComparator(key, order)
  );

  return [...items].sort((a, b) => {
    for (const comparator of comparators) {
      const result = comparator(a, b);
      if (result !== 0) return result;
    }
    return 0;
  });
}
