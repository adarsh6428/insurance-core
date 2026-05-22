import { useState, useCallback, useEffect, useRef, useMemo } from 'react'

import {
    getPlanRateTableV2,
    savePlanRateTableV2,
    getEndorsementRate,
} from '../services/ghiWorkflowService'
import type { IPlanRateTableEntry } from '../types/ghi.types'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

// =============================================================================
// Types
// =============================================================================

/** Parsed shapes for the ratevalue JSONB column */
interface ISIAgeBandRow {
    si: number
    fromage: number
    toage: number
    rate: number
    count: number
    premium: number
}

interface IFlatPerLifeRow {
    rate: number
    count: number
    premium: number
}

interface IFlatAmtRow {
    isbase: boolean
    limitamount: number
    differentialpremium: number
}

type ParsedRateValue =
    | { shape: 'siAgeBand'; rows: ISIAgeBandRow[] }
    | { shape: 'flatPerLife'; rows: IFlatPerLifeRow[] }
    | { shape: 'flatAmt'; rows: IFlatAmtRow[] }
    | { shape: 'scalar'; value: string }

export interface IParsedRateEntry {
    /** Stable local index for identifying entries in update callbacks */
    _localIndex: number
    raw: IPlanRateTableEntry
    parsed: ParsedRateValue
    isModified: boolean
}

export interface UseUWRateTableDataReturn {
    overallRates: IParsedRateEntry[]
    coverSpecificRates: IParsedRateEntry[]
    isLoading: boolean
    isGenerating: boolean
    error: string | null
    isEmpty: boolean
    isGenerated: boolean
    isDirty: boolean
    isSaving: boolean
    updateScalarRate: (entryIndex: number, newValue: string) => void
    updateMatrixCell: (
        entryIndex: number,
        cellIndex: number,
        field: string,
        newValue: number
    ) => void
    generateRates: (basisofrating: string) => Promise<void>
    save: () => Promise<void>
    refresh: () => Promise<void>
}

// =============================================================================
// Helpers
// =============================================================================

function parseRateValue(entry: IPlanRateTableEntry): ParsedRateValue {
    const { ratevalue, basisofrating } = entry

    // Try parsing as JSON array
    if (ratevalue && ratevalue.startsWith('[')) {
        try {
            const arr = JSON.parse(ratevalue) as Record<string, unknown>[]

            // SIAGEBAND_PERLIFE / SIAGEBAND_PERFAMILY — has si + fromage + toage
            if (
                basisofrating.startsWith('SIAGEBAND') ||
                basisofrating.includes('SIAGEBAND')
            ) {
                return {
                    shape: 'siAgeBand',
                    rows: arr.map((r) => ({
                        si: Number(r.si ?? 0),
                        fromage: Number(r.fromage ?? 0),
                        toage: Number(r.toage ?? 0),
                        rate: Number(r.rate ?? 0),
                        count: Number(r.count ?? 0),
                        premium: Number(r.premium ?? 0),
                    })),
                }
            }

            // flatamt — has isbase + limitamount + differentialpremium
            if (basisofrating === 'flatamt') {
                return {
                    shape: 'flatAmt',
                    rows: arr.map((r) => ({
                        isbase: Boolean(r.isbase),
                        limitamount: Number(r.limitamount ?? 0),
                        differentialpremium: Number(r.differentialpremium ?? 0),
                    })),
                }
            }

            // FLAT_PERLIFE / FLAT_PERFAMILY — has rate + count + premium
            if (basisofrating.startsWith('FLAT_')) {
                return {
                    shape: 'flatPerLife',
                    rows: arr.map((r) => ({
                        rate: Number(r.rate ?? 0),
                        count: Number(r.count ?? 0),
                        premium: Number(r.premium ?? 0),
                    })),
                }
            }

            // Fallback: any JSON array with rate field → treat as flatPerLife
            if (arr.length > 0 && 'rate' in arr[0]) {
                return {
                    shape: 'flatPerLife',
                    rows: arr.map((r) => ({
                        rate: Number(r.rate ?? 0),
                        count: Number(r.count ?? 0),
                        premium: Number(r.premium ?? 0),
                    })),
                }
            }
        } catch {
            // Not valid JSON — fall through to scalar
        }
    }

    return { shape: 'scalar', value: ratevalue ?? '' }
}

function serializeParsedValue(parsed: ParsedRateValue): string {
    switch (parsed.shape) {
        case 'siAgeBand':
            return JSON.stringify(parsed.rows)
        case 'flatPerLife':
            return JSON.stringify(parsed.rows)
        case 'flatAmt':
            return JSON.stringify(parsed.rows)
        case 'scalar':
            return parsed.value
    }
}

/** Returns true if the error message indicates an empty result set (not a real failure) */
function isNoRecordsError(err: unknown): boolean {
    const msg = err instanceof Error ? err.message : String(err)
    return /no records/i.test(msg)
}

// =============================================================================
// Hook
// =============================================================================

export function useUWRateTableData(
    quotationId: string | undefined
): UseUWRateTableDataReturn {
    const [entries, setEntries] = useState<IParsedRateEntry[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [isGenerating, setIsGenerating] = useState(false)
    const [isGenerated, setIsGenerated] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [isSaving, setIsSaving] = useState(false)

    // Keep a snapshot of original ratevalues for dirty detection
    const originalsRef = useRef<Map<number, string>>(new Map())
    // Guard against concurrent/duplicate fetches (StrictMode + parent re-renders)
    const fetchIdRef = useRef(0)

    const fetchRates = useCallback(async () => {
        if (!quotationId) return
        const id = ++fetchIdRef.current
        setIsLoading(true)
        setError(null)
        try {
            const res = await getPlanRateTableV2(quotationId, {
                suppressToast: true,
            })
            if (id !== fetchIdRef.current) return // stale response — discard
            const data = res.data?.response ?? []
            const originals = new Map<number, string>()
            const parsed: IParsedRateEntry[] = data.map((raw, index) => {
                if (raw.id != null) originals.set(raw.id, raw.ratevalue)
                return {
                    _localIndex: index,
                    raw,
                    parsed: parseRateValue(raw),
                    isModified: false,
                }
            })
            originalsRef.current = originals
            setEntries(parsed)
            setIsGenerated(false)
        } catch (err: unknown) {
            if (id !== fetchIdRef.current) return // stale error — discard
            if (isNoRecordsError(err)) {
                // "No Records found" → empty state, not an error
                setEntries([])
                setIsGenerated(false)
                originalsRef.current = new Map()
            } else {
                const msg =
                    err instanceof Error
                        ? err.message
                        : 'Failed to load rate table'
                logger.error('useUWRateTableData: fetch failed', msg)
                setError(msg)
            }
        } finally {
            if (id === fetchIdRef.current) setIsLoading(false)
        }
    }, [quotationId])

    useEffect(() => {
        fetchRates()
    }, [fetchRates])

    // Generate rates from premium calculation output
    const generateRates = useCallback(
        async (basisofrating: string) => {
            if (!quotationId) return
            setIsGenerating(true)
            try {
                const res = await getEndorsementRate(quotationId, basisofrating)
                const data =
                    res.data?.response?.quotationplanratetablelist ?? []
                if (data.length === 0) {
                    toast.warning(
                        'No rates generated for the selected basis of rating'
                    )
                    return
                }
                const parsed: IParsedRateEntry[] = data.map((raw, index) => ({
                    _localIndex: index,
                    raw,
                    parsed: parseRateValue(raw),
                    isModified: false,
                }))
                originalsRef.current = new Map()
                setEntries(parsed)
                setIsGenerated(true)
                setError(null)
            } catch (err: unknown) {
                const msg =
                    err instanceof Error
                        ? err.message
                        : 'Failed to generate rates'
                logger.error('useUWRateTableData: generate failed', msg)
                toast.error(msg)
            } finally {
                setIsGenerating(false)
            }
        },
        [quotationId]
    )

    // Derived: group by ratecategory
    const overallRates = useMemo(
        () => entries.filter((e) => e.raw.ratecategory === 'overall'),
        [entries]
    )
    const coverSpecificRates = useMemo(
        () => entries.filter((e) => e.raw.ratecategory === 'coverspecific'),
        [entries]
    )

    const isEmpty = useMemo(
        () => entries.length === 0 && !isGenerated,
        [entries.length, isGenerated]
    )

    const isDirty = useMemo(
        () => isGenerated || entries.some((e) => e.isModified),
        [isGenerated, entries]
    )

    // Update scalar rate value (match by _localIndex)
    const updateScalarRate = useCallback(
        (entryIndex: number, newValue: string) => {
            setEntries((prev) =>
                prev.map((e) => {
                    if (e._localIndex !== entryIndex) return e
                    const newRatevalue = newValue
                    const original =
                        e.raw.id != null
                            ? originalsRef.current.get(e.raw.id)
                            : undefined
                    return {
                        ...e,
                        raw: { ...e.raw, ratevalue: newRatevalue },
                        parsed: {
                            shape: 'scalar' as const,
                            value: newRatevalue,
                        },
                        isModified:
                            original !== undefined
                                ? original !== newRatevalue
                                : true,
                    }
                })
            )
        },
        []
    )

    // Update a cell in a matrix/array rate value (match by _localIndex)
    const updateMatrixCell = useCallback(
        (
            entryIndex: number,
            cellIndex: number,
            field: string,
            newValue: number
        ) => {
            setEntries((prev) =>
                prev.map((e) => {
                    if (e._localIndex !== entryIndex) return e
                    const { parsed } = e
                    if (parsed.shape === 'scalar') return e

                    // Clone and update the specific cell
                    let newParsed: ParsedRateValue
                    if (parsed.shape === 'siAgeBand') {
                        const rows = parsed.rows.map((r, i) =>
                            i === cellIndex ? { ...r, [field]: newValue } : r
                        )
                        newParsed = { shape: 'siAgeBand', rows }
                    } else if (parsed.shape === 'flatPerLife') {
                        const rows = parsed.rows.map((r, i) =>
                            i === cellIndex ? { ...r, [field]: newValue } : r
                        )
                        newParsed = { shape: 'flatPerLife', rows }
                    } else {
                        const rows = parsed.rows.map((r, i) =>
                            i === cellIndex ? { ...r, [field]: newValue } : r
                        )
                        newParsed = { shape: 'flatAmt', rows }
                    }

                    const newRatevalue = serializeParsedValue(newParsed)
                    const original =
                        e.raw.id != null
                            ? originalsRef.current.get(e.raw.id)
                            : undefined
                    return {
                        ...e,
                        raw: { ...e.raw, ratevalue: newRatevalue },
                        parsed: newParsed,
                        isModified:
                            original !== undefined
                                ? original !== newRatevalue
                                : true,
                    }
                })
            )
        },
        []
    )

    const save = useCallback(async () => {
        let toSave: IPlanRateTableEntry[]
        if (isGenerated) {
            // Generated entries — save ALL (they're all new, no DB id yet)
            toSave = entries.map((e) => e.raw)
        } else {
            // Existing DB entries — save only modified ones
            toSave = entries.filter((e) => e.isModified).map((e) => e.raw)
        }
        if (toSave.length === 0) return

        setIsSaving(true)
        try {
            await savePlanRateTableV2(toSave)
            toast.success('Rates saved successfully')
            setIsGenerated(false)
            // Refresh to get latest from server (with DB ids)
            await fetchRates()
        } catch (err: unknown) {
            const msg =
                err instanceof Error ? err.message : 'Failed to save rates'
            logger.error('useUWRateTableData: save failed', msg)
            toast.error(msg)
        } finally {
            setIsSaving(false)
        }
    }, [entries, isGenerated, fetchRates])

    return {
        overallRates,
        coverSpecificRates,
        isLoading,
        isGenerating,
        error,
        isEmpty,
        isGenerated,
        isDirty,
        isSaving,
        updateScalarRate,
        updateMatrixCell,
        generateRates,
        save,
        refresh: fetchRates,
    }
}
