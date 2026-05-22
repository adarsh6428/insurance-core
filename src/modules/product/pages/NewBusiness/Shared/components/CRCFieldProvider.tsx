/**
 * CRCFieldProvider — Context bridge between InsuranceCore and CRC
 *
 * Reads ProductConfig from InsuranceCore's ProductConfigContext and provides it
 * to CRC's ProductConfigProvider. This allows CRC hooks (useDynamicForm, etc.)
 * and components (DynamicSectionRenderer, DynamicField) to work inside InsuranceCore.
 *
 * Usage:
 *   <CRCFieldProvider>
 *     <!-- CRC components can now use useProductConfig() from CRC -->
 *   </CRCFieldProvider>
 */
import { useMemo, type ReactNode } from 'react'

import { ProductConfigProvider } from '@nvest-solutions/common-react-components'

import { useProductConfig as useICProductConfig } from '@/context/ProductConfigContext'

interface CRCFieldProviderProps {
    children: ReactNode
}

/**
 * Build Maps that CRC expects from IC's flat arrays.
 * - keywordsBySection: for getSectionFields
 * - keywordMap: for keyword lookups
 * - fieldDepsByActioned: for checkFieldVisibility in CRC validation
 */
function buildKeywordMaps(config: {
    keywords: Array<{
        keywordsection?: string
        parentkeyword?: string
        keyword: string
    }>
    fieldDependencies?: Array<{
        actionedkeyword: string
        changedkeyword: string
        [key: string]: unknown
    }>
}) {
    const keywordsBySection = new Map<string, typeof config.keywords>()
    const keywordMap = new Map<string, (typeof config.keywords)[0]>()

    for (const kw of config.keywords) {
        keywordMap.set(kw.keyword, kw)
        if (kw.keywordsection) {
            let arr = keywordsBySection.get(kw.keywordsection)
            if (!arr) {
                arr = []
                keywordsBySection.set(kw.keywordsection, arr)
            }
            arr.push(kw)
        }
    }

    // Sort each section by keysequence
    for (const arr of keywordsBySection.values()) {
        arr.sort(
            (a, b) =>
                ((a as { keysequence?: number }).keysequence ?? 0) -
                ((b as { keysequence?: number }).keysequence ?? 0)
        )
    }

    // Build fieldDepsByActioned Map from flat fieldDependencies array
    // CRC's checkFieldVisibility uses this Map for visibility checks during validation
    const fieldDepsByActioned = new Map<
        string,
        Array<(typeof config.fieldDependencies)[number]>
    >()
    if (config.fieldDependencies) {
        for (const dep of config.fieldDependencies) {
            let arr = fieldDepsByActioned.get(dep.actionedkeyword)
            if (!arr) {
                arr = []
                fieldDepsByActioned.set(dep.actionedkeyword, arr)
            }
            arr.push(dep)
        }
    }

    return { keywordsBySection, keywordMap, fieldDepsByActioned }
}

/**
 * Bridges InsuranceCore's ProductConfigContext to CRC's ProductConfigProvider.
 * CRC hooks and components inside this provider can use `useProductConfig()` from CRC
 * and get InsuranceCore's config data.
 *
 * Enriches IC's config with keywordsBySection/keywordMap Maps that CRC needs
 * for getSectionFields, checkFieldVisibility, and mandatory validation.
 */
export function CRCFieldProvider({ children }: CRCFieldProviderProps) {
    const { config, productInfo } = useICProductConfig()

    const crcProductInfo = useMemo(
        () => ({
            productId: config?.productId ?? 0,
            productName: config?.productName ?? '',
            lob: productInfo?.lob ?? '',
            sublob: productInfo?.sublob ?? '',
        }),
        [config, productInfo]
    )

    // Enrich IC's config with Maps that CRC expects
    const enrichedConfig = useMemo(() => {
        if (!config) return null
        if (config.keywordsBySection && config.fieldDepsByActioned)
            return config // Already enriched
        const { keywordsBySection, keywordMap, fieldDepsByActioned } =
            buildKeywordMaps(config)
        return { ...config, keywordsBySection, keywordMap, fieldDepsByActioned }
    }, [config])

    if (!enrichedConfig) return <>{children}</>

    return (
        <ProductConfigProvider
            config={enrichedConfig}
            productInfo={crcProductInfo}
        >
            {children}
        </ProductConfigProvider>
    )
}
