import { useState, useCallback, useEffect, useRef, useMemo } from 'react'

import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import {
    getPlanRateTableV2,
    savePlanRateTableV2,
    getEndorsementRate,
} from '../services/index'
import type { IGTLPlanRateTableEntry } from '../types/gtl.types'

// =============================================================================
// Types
// =============================================================================

/** Age-band x occupation class rate row (GTL-specific) */
interface IAgeBandOccRow {
    fromage: number
    toage: number
    occupationclass?: string
    rate: number
    count: number
    premium: number
    sa?: number
}

/** Flat per-mille rate row */
interface IFlatPerMilleRow {
    rate: number
    count: number
    premium: number
    sa?: number
}

/** Scalar rate */
interface IScalarRate {
    shape: 'scalar'
    value: string
}

type ParsedRateValue =
    | { shape: 'ageBandOcc'; rows: IAgeBandOccRow[] }
    | { shape: 'flatPerMille'; rows: IFlatPerMilleRow[] }
    | IScalarRate

export interface IParsedRateEntry {
    _localIndex: number
    raw: IGTLPlanRateTableEntry
    parsed: ParsedRateValue
    isModified: boolean
}

export interface IUseUWRateTableDataReturn {
    overallRates: IParsedRateEntry[]
    coverSpecificRates: IParsedRateEntry[]
    ageBandRates: IParsedRateEntry[]
    occupationRates: IParsedRateEntry[]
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

function parseRateValue(entry: IGTLPlanRateTableEntry): ParsedRateValue {
    const { ratevalue, basisofrating } = entry

    if (ratevalue && ratevalue.startsWith('[')) {
        try {
            const arr = JSON.parse(ratevalue) as Record<string, unknown>[]

            // Age-band x occupation class matrix
            if (
                basisofrating === 'permille' ||
                basisofrating?.includes('ageband') ||
                basisofrating?.includes('occupation')
            ) {
                if (
                    arr.length > 0 &&
                    ('fromage' in arr[0] || 'occupationclass' in arr[0])
                ) {
                    return {
                        shape: 'ageBandOcc',
                        rows: arr.map((r) => ({
                            fromage: Number(r.fromage ?? 0),
                            toage: Number(r.toage ?? 0),
                            occupationclass: r.occupationclass
                                ? String(r.occupationclass)
                                : undefined,
                            rate: Number(r.rate ?? 0),
                            count: Number(r.count ?? 0),
                            premium: Number(r.premium ?? 0),
                            sa: r.sa ? Number(r.sa) : undefined,
                        })),
                    }
                }
            }

            // Flat per-mille
            if (arr.length > 0 && 'rate' in arr[0]) {
                return {
                    shape: 'flatPerMille',
                    rows: arr.map((r) => ({
                        rate: Number(r.rate ?? 0),
                        count: Number(r.count ?? 0),
                        premium: Number(r.premium ?? 0),
                        sa: r.sa ? Number(r.sa) : undefined,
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
        case 'ageBandOcc':
            return JSON.stringify(parsed.rows)
        case 'flatPerMille':
            return JSON.stringify(parsed.rows)
        case 'scalar':
            return parsed.value
    }
}

function isNoRecordsError(err: unknown): boolean {
    const msg = err instanceof Error ? err.message : String(err)
    return /no records/i.test(msg)
}

// =============================================================================
// Hook
// =============================================================================

export function useUWRateTableData(
    quotationId: string | undefined,
    quotationGroupId?: string
): IUseUWRateTableDataReturn {
    const [entries, setEntries] = useState<IParsedRateEntry[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [isGenerating, setIsGenerating] = useState(false)
    const [isGenerated, setIsGenerated] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [isSaving, setIsSaving] = useState(false)

    const originalsRef = useRef<Map<number, string>>(new Map())
    const fetchIdRef = useRef(0)

    const fetchRates = useCallback(async () => {
        if (!quotationId || !quotationGroupId) return
        const id = ++fetchIdRef.current
        setIsLoading(true)
        setError(null)
        try {
            const data = await getPlanRateTableV2(quotationGroupId, quotationId)
            if (id !== fetchIdRef.current) return
            const originals = new Map<number, string>()
            const parsed: IParsedRateEntry[] = (data || []).map(
                (raw, index) => {
                    if (raw.id != null) originals.set(raw.id, raw.ratevalue)
                    return {
                        _localIndex: index,
                        raw,
                        parsed: parseRateValue(raw),
                        isModified: false,
                    }
                }
            )
            originalsRef.current = originals
            setEntries(parsed)
            setIsGenerated(false)
        } catch (err: unknown) {
            if (id !== fetchIdRef.current) return
            if (isNoRecordsError(err)) {
                setEntries([])
                setIsGenerated(false)
                originalsRef.current = new Map()
            } else {
                const msg =
                    err instanceof Error
                        ? err.message
                        : 'Failed to load rate table'
                logger.error('useUWRateTableData', 'fetch failed', msg)
                setError(msg)
            }
        } finally {
            if (id === fetchIdRef.current) setIsLoading(false)
        }
    }, [quotationId, quotationGroupId])

    useEffect(() => {
        fetchRates()
    }, [fetchRates])

    const generateRates = useCallback(
        async (basisofrating: string) => {
            if (!quotationId || !quotationGroupId) return
            setIsGenerating(true)
            try {
                const data = await getEndorsementRate(
                    quotationGroupId,
                    quotationId
                )
                if (!data || (Array.isArray(data) && data.length === 0)) {
                    toast.warning(
                        'No rates generated for the selected basis of rating'
                    )
                    return
                }
                const rateData = Array.isArray(data) ? data : []
                const parsed: IParsedRateEntry[] = rateData.map(
                    (raw, index) => ({
                        _localIndex: index,
                        raw: { ...raw, basisofrating },
                        parsed: parseRateValue({ ...raw, basisofrating }),
                        isModified: false,
                    })
                )
                originalsRef.current = new Map()
                setEntries(parsed)
                setIsGenerated(true)
                setError(null)
            } catch (err: unknown) {
                const msg =
                    err instanceof Error
                        ? err.message
                        : 'Failed to generate rates'
                logger.error('useUWRateTableData', 'generate failed', msg)
                toast.error(msg)
            } finally {
                setIsGenerating(false)
            }
        },
        [quotationId, quotationGroupId]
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
    const ageBandRates = useMemo(
        () => entries.filter((e) => e.raw.ratecategory === 'ageband'),
        [entries]
    )
    const occupationRates = useMemo(
        () => entries.filter((e) => e.raw.ratecategory === 'occupation'),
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

    const updateScalarRate = useCallback(
        (entryIndex: number, newValue: string) => {
            setEntries((prev) =>
                prev.map((e) => {
                    if (e._localIndex !== entryIndex) return e
                    const original =
                        e.raw.id != null
                            ? originalsRef.current.get(e.raw.id)
                            : undefined
                    return {
                        ...e,
                        raw: { ...e.raw, ratevalue: newValue },
                        parsed: { shape: 'scalar' as const, value: newValue },
                        isModified:
                            original !== undefined
                                ? original !== newValue
                                : true,
                    }
                })
            )
        },
        []
    )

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

                    let newParsed: ParsedRateValue
                    if (parsed.shape === 'ageBandOcc') {
                        const rows = parsed.rows.map((r, i) =>
                            i === cellIndex ? { ...r, [field]: newValue } : r
                        )
                        newParsed = { shape: 'ageBandOcc', rows }
                    } else {
                        const rows = parsed.rows.map((r, i) =>
                            i === cellIndex ? { ...r, [field]: newValue } : r
                        )
                        newParsed = { shape: 'flatPerMille', rows }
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
        if (!quotationGroupId || !quotationId) return
        let toSave: IGTLPlanRateTableEntry[]
        if (isGenerated) {
            toSave = entries.map((e) => e.raw)
        } else {
            toSave = entries.filter((e) => e.isModified).map((e) => e.raw)
        }
        if (toSave.length === 0) return

        setIsSaving(true)
        try {
            await savePlanRateTableV2(quotationGroupId, quotationId, toSave)
            toast.success('Rates saved successfully')
            setIsGenerated(false)
            await fetchRates()
        } catch (err: unknown) {
            const msg =
                err instanceof Error ? err.message : 'Failed to save rates'
            logger.error('useUWRateTableData', 'save failed', msg)
            toast.error(msg)
        } finally {
            setIsSaving(false)
        }
    }, [entries, isGenerated, fetchRates, quotationGroupId, quotationId])

    return {
        overallRates,
        coverSpecificRates,
        ageBandRates,
        occupationRates,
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
