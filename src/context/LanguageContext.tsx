/**
 * Language Context
 * Custom language management context replacing react-i18next
 * Provides t function, language state, and change functions
 */
import React, {
    createContext,
    useContext,
    useState,
    useCallback,
    useMemo,
    useEffect,
    ReactNode,
} from 'react'

// Import locale files directly
import en from '../i18n/locales/en.json'
import hi from '../i18n/locales/hi.json'
import ta from '../i18n/locales/ta.json'
import te from '../i18n/locales/te.json'
import bn from '../i18n/locales/bn.json'
import mr from '../i18n/locales/mr.json'
import ar from '../i18n/locales/ar.json'
import { getClientTranslations, deepMerge } from '../i18n/clientTranslations'

// Type definitions
export type TranslationObject = Record<string, unknown>

export const translations: Record<string, TranslationObject> = {
    en,
    hi,
    ta,
    te,
    bn,
    mr,
    ar,
}

// Language configuration
export const languages = [
    { code: 'en', name: 'English', dir: 'ltr' as const, flag: '🇺🇸' },
    { code: 'hi', name: 'हिंदी', dir: 'ltr' as const, flag: '🇮🇳' },
    { code: 'ta', name: 'தமிழ்', dir: 'ltr' as const, flag: '🇮🇳' },
    { code: 'te', name: 'తెలుగు', dir: 'ltr' as const, flag: '🇮🇳' },
    { code: 'bn', name: 'বাংলা', dir: 'ltr' as const, flag: '🇮🇳' },
    { code: 'mr', name: 'मराठी', dir: 'ltr' as const, flag: '🇮🇳' },
    { code: 'ar', name: 'العربية', dir: 'rtl' as const, flag: '🇸🇦' },
] as const

export type LanguageCode = (typeof languages)[number]['code']
export type LanguageDirection = 'ltr' | 'rtl'

// RTL languages list
export const rtlLanguages = ['ar', 'he', 'fa', 'ur']

export const isRTL = (lang: string): boolean => rtlLanguages.includes(lang)

// Storage key for language preference
const LANGUAGE_STORAGE_KEY = 'i18nextLng'

// Get value from nested object using dot notation
function getNestedValue(
    obj: TranslationObject,
    path: string
): string | undefined {
    const keys = path.split('.')
    let current: unknown = obj

    for (const key of keys) {
        if (current === null || current === undefined) {
            return undefined
        }
        if (typeof current === 'object') {
            current = (current as Record<string, unknown>)[key]
        } else {
            return undefined
        }
    }

    return typeof current === 'string' ? current : undefined
}

// Interpolation: replace {{key}} with values from params
function interpolate(text: string, params?: Record<string, unknown>): string {
    if (!params) return text

    return text.replace(/\{\{(\w+)\}\}/g, (_, key) => {
        const value = params[key]
        return value !== undefined ? String(value) : `{{${key}}}`
    })
}

// Translation function type
export type TFunction = (
    key: string,
    defaultValue?: string | Record<string, unknown>,
    params?: Record<string, unknown>
) => string

interface LanguageContextType {
    /** Current language code */
    language: LanguageCode
    /** Current language direction */
    direction: LanguageDirection
    /** Translation function - t('key.path', 'Default text') or t('key.path', { count: 5 }) */
    t: TFunction
    /** Change the current language */
    changeLanguage: (lang: LanguageCode) => void
    /** Check if current language is RTL */
    isRTL: boolean
    /** All available languages */
    languages: typeof languages
    /** Current language info object */
    currentLanguage: (typeof languages)[number]
}

const LanguageContext = createContext<LanguageContextType | null>(null)

// Detect initial language from sessionStorage or browser
function detectInitialLanguage(): LanguageCode {
    // Check sessionStorage first
    const stored = sessionStorage.getItem(LANGUAGE_STORAGE_KEY)
    if (stored && languages.some((l) => l.code === stored)) {
        return stored as LanguageCode
    }

    // Check browser language
    const browserLang = navigator.language.split('-')[0]
    if (languages.some((l) => l.code === browserLang)) {
        return browserLang as LanguageCode
    }

    // Default to English
    return 'en'
}

interface LanguageProviderProps {
    children: ReactNode
    /** Optional: Override default translations for customization */
    customTranslations?: Record<string, TranslationObject>
    /** Optional: Initial language (overrides detection) */
    initialLanguage?: LanguageCode
}

export const LanguageProvider: React.FC<LanguageProviderProps> = ({
    children,
    customTranslations,
    initialLanguage,
}) => {
    const [language, setLanguage] = useState<LanguageCode>(
        () => initialLanguage || detectInitialLanguage()
    )

    // Merge custom translations with base translations
    // Priority: customTranslations prop > initializeI18n translations > base translations
    const mergedTranslations = useMemo(() => {
        const clientTrans = getClientTranslations()
        if (!customTranslations && !clientTrans) return translations

        const merged: Record<string, TranslationObject> = {}
        for (const lang of Object.keys(translations)) {
            let langTranslations = { ...translations[lang] }
            if (clientTrans?.[lang]) {
                langTranslations = deepMerge(
                    langTranslations,
                    clientTrans[lang] as Record<string, unknown>
                )
            }
            if (customTranslations?.[lang]) {
                langTranslations = deepMerge(
                    langTranslations,
                    customTranslations[lang] as Record<string, unknown>
                )
            }
            merged[lang] = langTranslations
        }
        // Add any custom-only languages from clientTrans
        if (clientTrans) {
            for (const lang of Object.keys(clientTrans)) {
                if (!merged[lang]) {
                    merged[lang] = clientTrans[lang]
                }
            }
        }
        // Add any custom-only languages from customTranslations prop
        if (customTranslations) {
            for (const lang of Object.keys(customTranslations)) {
                if (!merged[lang]) {
                    merged[lang] = customTranslations[lang]
                }
            }
        }
        return merged
    }, [customTranslations])

    // Update document direction and lang attribute
    const updateDocumentLanguage = useCallback((lang: LanguageCode) => {
        const dir = isRTL(lang) ? 'rtl' : 'ltr'
        document.documentElement.dir = dir
        document.documentElement.lang = lang
    }, [])

    // Initialize document language on mount
    useEffect(() => {
        updateDocumentLanguage(language)
    }, [language, updateDocumentLanguage])

    // Change language function
    const changeLanguage = useCallback(
        (lang: LanguageCode) => {
            setLanguage(lang)
            sessionStorage.setItem(LANGUAGE_STORAGE_KEY, lang)
            updateDocumentLanguage(lang)
        },
        [updateDocumentLanguage]
    )

    // Translation function
    const t: TFunction = useCallback(
        (
            key: string,
            defaultValueOrParams?: string | Record<string, unknown>,
            params?: Record<string, unknown>
        ) => {
            // Handle overloaded signature: t('key', 'default') or t('key', { count: 5 })
            let defaultValue: string | undefined
            let interpolationParams: Record<string, unknown> | undefined

            if (typeof defaultValueOrParams === 'string') {
                defaultValue = defaultValueOrParams
                interpolationParams = params
            } else if (typeof defaultValueOrParams === 'object') {
                interpolationParams = defaultValueOrParams
            }

            // Get current language translations
            const currentTranslations =
                mergedTranslations[language] || mergedTranslations['en']
            let text = getNestedValue(currentTranslations, key)

            // Fallback to English if not found
            if (text === undefined && language !== 'en') {
                text = getNestedValue(mergedTranslations['en'], key)
            }

            // Use default value if still not found
            if (text === undefined) {
                text = defaultValue || key
            }

            // Apply interpolation
            return interpolate(text, interpolationParams)
        },
        [language, mergedTranslations]
    )

    // Computed values
    const direction: LanguageDirection = isRTL(language) ? 'rtl' : 'ltr'
    const currentLanguage =
        languages.find((l) => l.code === language) || languages[0]

    const contextValue = useMemo<LanguageContextType>(
        () => ({
            language,
            direction,
            t,
            changeLanguage,
            isRTL: direction === 'rtl',
            languages,
            currentLanguage,
        }),
        [language, direction, t, changeLanguage, currentLanguage]
    )

    return (
        <LanguageContext.Provider value={contextValue}>
            {children}
        </LanguageContext.Provider>
    )
}

/**
 * Hook to access language context
 * @returns Language context with t function and language utilities
 * @throws Error if used outside LanguageProvider
 */
export const useLanguage = (): LanguageContextType => {
    const context = useContext(LanguageContext)
    if (!context) {
        throw new Error('useLanguage must be used within a LanguageProvider')
    }
    return context
}

/**
 * Alias for useLanguage - provides familiar API for migration from react-i18next
 * @returns Language context (same as useLanguage)
 */
export const useTranslation = (): LanguageContextType => {
    return useLanguage()
}

/**
 * WithTranslation interface for class components
 */
export interface WithTranslation {
    t: TFunction
    language: LanguageCode
}

/**
 * HOC for class components that need translation
 * Wraps component and injects t function and language as props
 */
export function withTranslation() {
    return function <P extends WithTranslation>(
        WrappedComponent: React.ComponentType<P>
    ): React.FC<Omit<P, keyof WithTranslation>> {
        const WithTranslationWrapper: React.FC<
            Omit<P, keyof WithTranslation>
        > = (props) => {
            const { t, language } = useLanguage()
            return (
                <WrappedComponent {...(props as P)} t={t} language={language} />
            )
        }

        WithTranslationWrapper.displayName = `withTranslation(${
            WrappedComponent.displayName || WrappedComponent.name || 'Component'
        })`

        return WithTranslationWrapper
    }
}

export default LanguageContext
