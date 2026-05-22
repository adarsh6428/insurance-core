/**
 * useReceiptMapping - State management hook for receipt mapping
 * Consolidates purpose selection, allocations, validation, and output building
 */
import { useState, useMemo, useEffect, useRef, useCallback } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { useDueReferences } from '@/hooks/queries/useReceiptsList'
import { getReferenceIdKey } from '@modules/banking/services/receiptService'

import type {
    UseReceiptMappingReturn,
    PurposeOption,
    MappingProgress,
    MappingValidation,
    AllocationEntry,
    SelectedMappingEntry,
    DueReferenceType,
} from './types'
import { isFinancialAccountType, getMaxAllocatable } from './utils'

interface UseReceiptMappingOptions {
    /** Payer ID to fetch due references for */
    payerId: string | null
    /** Payer type (CUST for customer, AGNT for agent, etc.) */
    payerType?: string
    /** Available amount to allocate */
    availableAmount: number
    /** Whether mapping is required */
    isMandatory: boolean
    /** Initial mappings (for edit mode) */
    initialMappings?: SelectedMappingEntry[]
    /** Initial purpose selection (single mode) */
    initialPurpose?: string | null
    /** Initial purposes (multi mode) */
    initialPurposes?: string[]
    /** Whether multiple purposes can be selected */
    allowMultiplePurposes?: boolean
    /** Filter purposes to only these values (from AllowedPurposesForInstrument config) */
    allowedPurposes?: string[]
    /** Callback when allocations change */
    onAllocationsChange?: (entries: SelectedMappingEntry[]) => void
    /** Callback when purpose changes (single mode) */
    onPurposeChange?: (purpose: string | null) => void
    /** Callback when purposes change (multi mode) */
    onPurposesChange?: (purposes: string[]) => void
    /** Reference ID to exclude from the list (e.g., the selected instrument account) */
    excludeReferenceId?: string
    /** Whether to fetch references when purpose changes */
    enabled?: boolean
}

export function useReceiptMapping({
    payerId,
    payerType,
    availableAmount,
    isMandatory,
    initialMappings = [],
    initialPurpose = null,
    initialPurposes = [],
    allowMultiplePurposes = false,
    allowedPurposes,
    excludeReferenceId,
    onAllocationsChange,
    onPurposeChange,
    onPurposesChange,
    enabled = true,
}: UseReceiptMappingOptions): UseReceiptMappingReturn {
    const { t } = useTranslation()

    // State - single purpose (backward compatible)
    const [selectedPurpose, setSelectedPurposeState] = useState<string | null>(
        initialPurpose
    )
    // State - multiple purposes
    const [selectedPurposes, setSelectedPurposesState] =
        useState<string[]>(initialPurposes)
    const [allocations, setAllocations] = useState<AllocationEntry[]>([])

    // Track processed refs to prevent infinite loops
    const processedRefsKey = useRef<string>('')
    const initializedFromMappings = useRef<boolean>(false)

    // Fetch purposes from master keywords
    const { getOptions, isLoading: loadingKeywords } = useMasterKeywordOptions([
        'RECEIPTPURPOSE',
    ])
    const purposeOptions: PurposeOption[] = useMemo(() => {
        const allOptions = getOptions('RECEIPTPURPOSE')
        // Filter out ORPH (Orphan) and REFU (Refund) - not valid for mapping
        const validOptions = allOptions.filter(
            (opt) => opt.value !== 'ORPH' && opt.value !== 'REFU'
        )

        // If allowedPurposes is undefined (modal mode), show all valid purposes
        // If allowedPurposes is empty array (no config for instrument), show no purposes
        // If allowedPurposes has values, filter to only those
        if (allowedPurposes === undefined) {
            return validOptions
        }
        if (allowedPurposes.length === 0) {
            return []
        }
        return validOptions.filter((opt) => allowedPurposes.includes(opt.value))
    }, [getOptions, allowedPurposes])

    // Determine active purposes for fetching references
    const activePurposes = allowMultiplePurposes
        ? selectedPurposes
        : selectedPurpose
          ? [selectedPurpose]
          : []

    // Fetch due references based on selected purpose(s)
    const { data: dueReferences = [], isLoading: loadingReferences } =
        useDueReferences(
            payerId,
            activePurposes as DueReferenceType[],
            enabled && activePurposes.length > 0 && !!payerId,
            payerType
        )

    // Set purpose with callback (single mode)
    const setSelectedPurpose = useCallback(
        (purpose: string | null) => {
            // Treat empty string as null (deselection)
            const normalizedPurpose = purpose === '' ? null : purpose
            setSelectedPurposeState(normalizedPurpose)
            onPurposeChange?.(normalizedPurpose)
            // Reset allocations when purpose changes
            processedRefsKey.current = ''
            setAllocations([])
        },
        [onPurposeChange]
    )

    // Toggle purpose (multi mode)
    const togglePurpose = useCallback(
        (purpose: string) => {
            setSelectedPurposesState((prev) => {
                const newPurposes = prev.includes(purpose)
                    ? prev.filter((p) => p !== purpose)
                    : [...prev, purpose]
                onPurposesChange?.(newPurposes)
                // Reset allocations when purposes change
                processedRefsKey.current = ''
                setAllocations([])
                return newPurposes
            })
        },
        [onPurposesChange]
    )

    // Initialize allocations from dueReferences
    useEffect(() => {
        // Exclude the selected instrument account from the reference list
        const filteredReferences = excludeReferenceId
            ? dueReferences.filter(
                  (ref) => ref.referenceid !== excludeReferenceId
              )
            : dueReferences

        const currentKey = filteredReferences
            .map((ref) => ref.referenceid)
            .sort()
            .join(',')

        if (
            currentKey !== processedRefsKey.current &&
            filteredReferences.length > 0
        ) {
            processedRefsKey.current = currentKey

            // Check if we have initial mappings to restore
            const newAllocations = filteredReferences.map((ref) => {
                // Find matching initial mapping
                const existingMapping = initialMappings.find((m) => {
                    const mappingRefId =
                        typeof m.referenceid === 'string'
                            ? m.referenceid
                            : Object.values(m.referenceid)[0]
                    return mappingRefId === ref.referenceid
                })

                return {
                    referenceid: ref.referenceid,
                    referencetype: ref.referencetype,
                    planname: ref.planname,
                    dueamount: ref.dueamount,
                    duedate: ref.duedate,
                    status: ref.status,
                    allocatedamount: existingMapping?.amount || 0,
                    selected: !!existingMapping,
                    customerid: ref.customerid,
                    limitamount: ref.limitamount,
                    balanceamount: ref.balanceamount,
                }
            })

            setAllocations(newAllocations)
        } else if (
            dueReferences.length === 0 &&
            processedRefsKey.current !== ''
        ) {
            processedRefsKey.current = ''
            setAllocations([])
        }
    }, [dueReferences, initialMappings, excludeReferenceId])

    // Initialize from initial mappings on first load
    useEffect(() => {
        if (
            !initializedFromMappings.current &&
            initialMappings.length > 0 &&
            initialPurpose
        ) {
            initializedFromMappings.current = true
            setSelectedPurposeState(initialPurpose)
        }
    }, [initialMappings, initialPurpose])

    // Handlers
    const handleAllocationToggle = useCallback((referenceid: string) => {
        setAllocations((prev) =>
            prev.map((alloc) => {
                if (alloc.referenceid === referenceid) {
                    const newSelected = !alloc.selected
                    return {
                        ...alloc,
                        selected: newSelected,
                        allocatedamount: newSelected
                            ? getMaxAllocatable(alloc)
                            : 0,
                    }
                }
                return alloc
            })
        )
    }, [])

    const handleAmountChange = useCallback(
        (referenceid: string, amount: number) => {
            setAllocations((prev) =>
                prev.map((alloc) =>
                    alloc.referenceid === referenceid
                        ? {
                              ...alloc,
                              allocatedamount: amount,
                              selected: amount > 0,
                          }
                        : alloc
                )
            )
        },
        []
    )

    const resetAllocations = useCallback(() => {
        setAllocations((prev) =>
            prev.map((alloc) => ({
                ...alloc,
                allocatedamount: 0,
                selected: false,
            }))
        )
    }, [])

    // Calculations
    const totalAllocated = useMemo(
        () =>
            allocations.reduce(
                (sum, alloc) =>
                    sum + (alloc.selected ? alloc.allocatedamount : 0),
                0
            ),
        [allocations]
    )

    const mappingProgress: MappingProgress = useMemo(() => {
        const total = availableAmount
        const previouslyMapped = 0 // For new receipts, nothing is previously mapped
        const newlyAllocated = totalAllocated
        const remaining = total - newlyAllocated

        return {
            total,
            previouslyMapped,
            newlyAllocated,
            remaining,
        }
    }, [availableAmount, totalAllocated])

    // Group references by type
    const groupedReferences = useMemo(() => {
        const groups: Record<string, AllocationEntry[]> = {}
        allocations.forEach((alloc) => {
            if (!groups[alloc.referencetype]) {
                groups[alloc.referencetype] = []
            }
            groups[alloc.referencetype].push(alloc)
        })
        return groups
    }, [allocations])

    // Validation
    const validateMappings = useCallback((): MappingValidation => {
        const activeAllocations = allocations.filter(
            (a) => a.selected && a.allocatedamount > 0
        )

        if (isMandatory && activeAllocations.length === 0) {
            return {
                isValid: false,
                error: t(
                    'receipts.mappingRequired',
                    'At least one reference must be mapped for this instrument type.'
                ),
            }
        }

        if (totalAllocated > availableAmount) {
            return {
                isValid: false,
                error: t(
                    'receipts.overAllocation',
                    'Total allocation cannot exceed the available balance.'
                ),
            }
        }

        // Check individual allocations don't exceed max allocatable amount
        const overAllocated = activeAllocations.find((a) => {
            const maxAmount = getMaxAllocatable(a)
            return a.allocatedamount > maxAmount
        })
        if (overAllocated) {
            const isFinancial = isFinancialAccountType(
                overAllocated.referencetype
            )
            return {
                isValid: false,
                error: isFinancial
                    ? t(
                          'receipts.exceedsAvailableLimit',
                          'Allocation amount cannot exceed available limit.'
                      )
                    : t(
                          'receipts.exceedsDueAmount',
                          'Allocation amount cannot exceed due amount.'
                      ),
            }
        }

        return { isValid: true }
    }, [allocations, isMandatory, totalAllocated, availableAmount, t])

    const validation = useMemo(() => validateMappings(), [validateMappings])

    // Build output entries for API
    const buildMappingEntries = useCallback((): SelectedMappingEntry[] => {
        const activeAllocations = allocations.filter(
            (a) => a.selected && a.allocatedamount > 0
        )

        return activeAllocations.map((alloc) => ({
            referenceid: {
                [getReferenceIdKey(alloc.referencetype)]: alloc.referenceid,
            },
            customerdetails: {
                customerid: alloc.customerid || '',
            },
            amount: alloc.allocatedamount,
            purpose: selectedPurpose || '',
        }))
    }, [allocations, selectedPurpose])

    // Notify parent of allocation changes
    useEffect(() => {
        if (onAllocationsChange) {
            const entries = buildMappingEntries()
            onAllocationsChange(entries)
        }
    }, [allocations, buildMappingEntries, onAllocationsChange])

    return {
        // State
        selectedPurpose,
        selectedPurposes,
        allocations,
        purposeOptions,
        isLoading: loadingKeywords,
        loadingReferences,

        // Handlers
        setSelectedPurpose,
        togglePurpose,
        handleAllocationToggle,
        handleAmountChange,
        resetAllocations,

        // Calculations
        totalAllocated,
        mappingProgress,
        groupedReferences,

        // Validation
        validation,
        validateMappings,

        // Build output
        buildMappingEntries,
    }
}

export default useReceiptMapping
