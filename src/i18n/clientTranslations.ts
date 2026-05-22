/**
 * Client Translations Storage
 *
 * Separated from i18n/index.ts to avoid circular dependency with LanguageContext.
 * LanguageContext imports getClientTranslations from here,
 * and i18n/index.ts re-exports from LanguageContext — keeping them in the same
 * file would create a circular reference that breaks production builds.
 */

export type ClientTranslations = Record<string, Record<string, unknown>>;

// Module-level storage for client translations
let clientTranslations: ClientTranslations | undefined;

/**
 * Initialize i18n with client-specific translation overrides.
 * Call this BEFORE rendering the app to ensure translations are available.
 * @param translations - Client translation overrides keyed by language code
 */
export function initializeI18n(translations: ClientTranslations): void {
  clientTranslations = translations;
}

/**
 * Get the stored client translations (for use by LanguageProvider)
 */
export function getClientTranslations(): ClientTranslations | undefined {
  return clientTranslations;
}

/**
 * Deep merge utility for extending translations
 */
export function deepMerge<T extends Record<string, unknown>>(
  target: T,
  source: Record<string, unknown>
): T {
  const result = { ...target } as T;

  for (const key in source) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      const sourceValue = source[key];
      const targetValue = result[key as keyof T];

      if (
        sourceValue &&
        typeof sourceValue === 'object' &&
        !Array.isArray(sourceValue) &&
        targetValue &&
        typeof targetValue === 'object' &&
        !Array.isArray(targetValue)
      ) {
        result[key as keyof T] = deepMerge(
          targetValue as Record<string, unknown>,
          sourceValue as Record<string, unknown>
        ) as T[keyof T];
      } else {
        result[key as keyof T] = sourceValue as T[keyof T];
      }
    }
  }

  return result;
}
