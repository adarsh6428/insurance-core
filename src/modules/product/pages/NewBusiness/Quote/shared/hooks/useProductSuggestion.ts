/**
 * useProductSuggestion — Fetches product suggestions for D2C (CUST role) flow.
 *
 * Builds param from formData keywords, calls getProductSuggestion API,
 * and provides applySuggestion() to merge selected suggestion values into formData.
 */
import { useState, useCallback } from 'react'
import { getSelectedConfig } from '@/store/authStore'
import { useProductConfig } from '@/context/ProductConfigContext'
import { logger } from '@/utils/logger'
import {
    getProductSuggestion,
    getCoverageMaster,
    type SuggestedProduct,
} from '@/services/quoteCalculationService'
import { buildFilteredApiParams } from '../../../Shared/utils'

type ApiMessage = { key: string; value: string; type?: string }

interface UseProductSuggestionProps {
    lob: string
    sublob: string
    productId: number
    formData: Record<string, unknown>
    updateFormData: (updates: Record<string, unknown>) => void
    /** Section codes to exclude from suggestion params (e.g. coverage sections filled by suggestion) */
    excludeSections?: string[]
    calcstep?: string
}

interface UseProductSuggestionReturn {
    suggestions: SuggestedProduct[]
    loading: boolean
    error: string | null
    messages: ApiMessage[]
    selectedCode: string | null
    /** Map of coverage code → display name from CoverageMaster API */
    coverageNameMap: Record<string, string>
    fetchSuggestions: () => Promise<void>
    selectSuggestion: (code: string) => void
    applySuggestion: () => void
    reset: () => void
}

export function useProductSuggestion({
    lob,
    sublob,
    productId,
    formData,
    updateFormData,
    excludeSections,
    calcstep,
}: UseProductSuggestionProps): UseProductSuggestionReturn {
    const [suggestions, setSuggestions] = useState<SuggestedProduct[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [messages, setMessages] = useState<ApiMessage[]>([])
    const [selectedCode, setSelectedCode] = useState<string | null>(null)
    const [coverageNameMap, setCoverageNameMap] = useState<
        Record<string, string>
    >({})

    // Same filtering pipeline as premium calculation — exclude hidden/invalid fields
    const { config: productConfig, checkFieldVisibility } = useProductConfig()

    const fetchSuggestions = useCallback(async () => {
        setLoading(true)
        setError(null)
        setMessages([])
        setSuggestions([])
        setSelectedCode(null)

        try {
            const config = getSelectedConfig()
            const param = buildFilteredApiParams({
                lob,
                formData,
                productConfig,
                checkFieldVisibility,
                excludeSections,
            })

            const [result, coverageMasterData] = await Promise.all([
                getProductSuggestion({
                    productid: productId,
                    riderid: Number(config.riderid) || 0,
                    lob,
                    sublob,
                    calcstep: calcstep || 'NBQUOTE',
                    suggestionmethod: 'PACKAGE',
                    companycode: config.companycode,
                    param,
                }),
                getCoverageMaster(lob, sublob).catch(() => []),
            ])

            // Build coverage code → name map
            const nameMap: Record<string, string> = {}
            for (const c of coverageMasterData) {
                if (c.coveragecode && c.coveragename) {
                    nameMap[c.coveragecode.toUpperCase()] = c.coveragename
                }
            }
            setCoverageNameMap(nameMap)

            setSuggestions(result.suggestions)
            setMessages(result.messages)

            // If no suggestions but has messages, show as error
            if (result.suggestions.length === 0 && result.messages.length > 0) {
                const errorMsgs = result.messages
                    .filter((m) => m.key === 'ERR_BI_CALC')
                    .map((m) => m.value)
                if (errorMsgs.length > 0) {
                    setError(errorMsgs[0])
                }
            }
        } catch (err) {
            const message =
                err instanceof Error ? err.message : 'Failed to get suggestions'
            setError(message)
            logger.error(
                'useProductSuggestion',
                'Failed to fetch suggestions',
                err
            )
        } finally {
            setLoading(false)
        }
    }, [
        formData,
        productId,
        lob,
        sublob,
        productConfig,
        checkFieldVisibility,
        excludeSections,
    ])

    const selectSuggestion = useCallback((code: string) => {
        setSelectedCode(code)
    }, [])

    const applySuggestion = useCallback(() => {
        if (!selectedCode) return
        const suggestion = suggestions.find(
            (s) => s.suggestioncode === selectedCode
        )
        if (!suggestion) return

        // Map suggestiondetail keyword/values into formData updates
        const updates: Record<string, unknown> = {}
        for (const detail of suggestion.suggestiondetail) {
            updates[detail.keyword] = detail.keywordvalue
        }

        updateFormData(updates)
        logger.info(
            'useProductSuggestion',
            `Applied suggestion "${suggestion.suggestionname}" with ${suggestion.suggestiondetail.length} fields`
        )
    }, [selectedCode, suggestions, updateFormData])

    const reset = useCallback(() => {
        setSuggestions([])
        setSelectedCode(null)
        setError(null)
        setMessages([])
    }, [])

    return {
        suggestions,
        loading,
        error,
        messages,
        selectedCode,
        coverageNameMap,
        fetchSuggestions,
        selectSuggestion,
        applySuggestion,
        reset,
    }
}
