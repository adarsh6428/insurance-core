import { useState, useCallback, useMemo } from 'react'

import { logger } from '@/utils/logger'

// =============================================================================
// Types
// =============================================================================

export type MedicalEvidenceStatus =
    | 'PENDING'
    | 'RECEIVED'
    | 'REVIEWED'
    | 'WAIVED'

export interface IMedicalEvidenceItem {
    employeeId: string
    insuredName: string
    sumAssured: number
    excessAmount: number
    status: MedicalEvidenceStatus
    remarks?: string
    updatedAt?: string
}

interface IUseUWMedicalEvidenceReturn {
    evidenceItems: IMedicalEvidenceItem[]
    pendingCount: number
    receivedCount: number
    reviewedCount: number
    waivedCount: number
    totalCount: number
    allReviewed: boolean
    updateStatus: (
        employeeId: string,
        newStatus: MedicalEvidenceStatus,
        remarks?: string
    ) => void
    batchUpdateStatus: (
        employeeIds: string[],
        newStatus: MedicalEvidenceStatus,
        remarks?: string
    ) => void
    resetAll: () => void
    isDirty: boolean
}

// =============================================================================
// Hook
// =============================================================================

export function useUWMedicalEvidence(
    aboveFCLMembers: Array<{
        employeeId: string
        insuredName: string
        sumAssured: number
        excessAmount: number
        medicalEvidenceStatus: string
    }>
): IUseUWMedicalEvidenceReturn {
    const initialItems = useMemo<IMedicalEvidenceItem[]>(
        () =>
            aboveFCLMembers.map((m) => ({
                employeeId: m.employeeId,
                insuredName: m.insuredName,
                sumAssured: m.sumAssured,
                excessAmount: m.excessAmount,
                status: normalizeStatus(m.medicalEvidenceStatus),
                remarks: undefined,
                updatedAt: undefined,
            })),
        [aboveFCLMembers]
    )

    const [evidenceItems, setEvidenceItems] =
        useState<IMedicalEvidenceItem[]>(initialItems)

    // Sync with upstream changes
    useMemo(() => {
        setEvidenceItems(initialItems)
    }, [initialItems])

    const updateStatus = useCallback(
        (
            employeeId: string,
            newStatus: MedicalEvidenceStatus,
            remarks?: string
        ) => {
            try {
                setEvidenceItems((prev) =>
                    prev.map((item) =>
                        item.employeeId === employeeId
                            ? {
                                  ...item,
                                  status: newStatus,
                                  remarks,
                                  updatedAt: new Date().toISOString(),
                              }
                            : item
                    )
                )
            } catch (error) {
                logger.error(
                    'useUWMedicalEvidence',
                    'Failed to update status',
                    error
                )
            }
        },
        []
    )

    const batchUpdateStatus = useCallback(
        (
            employeeIds: string[],
            newStatus: MedicalEvidenceStatus,
            remarks?: string
        ) => {
            try {
                const idSet = new Set(employeeIds)
                setEvidenceItems((prev) =>
                    prev.map((item) =>
                        idSet.has(item.employeeId)
                            ? {
                                  ...item,
                                  status: newStatus,
                                  remarks,
                                  updatedAt: new Date().toISOString(),
                              }
                            : item
                    )
                )
            } catch (error) {
                logger.error(
                    'useUWMedicalEvidence',
                    'Failed to batch update status',
                    error
                )
            }
        },
        []
    )

    const resetAll = useCallback(() => {
        setEvidenceItems(initialItems)
    }, [initialItems])

    const pendingCount = useMemo(
        () => evidenceItems.filter((i) => i.status === 'PENDING').length,
        [evidenceItems]
    )
    const receivedCount = useMemo(
        () => evidenceItems.filter((i) => i.status === 'RECEIVED').length,
        [evidenceItems]
    )
    const reviewedCount = useMemo(
        () => evidenceItems.filter((i) => i.status === 'REVIEWED').length,
        [evidenceItems]
    )
    const waivedCount = useMemo(
        () => evidenceItems.filter((i) => i.status === 'WAIVED').length,
        [evidenceItems]
    )
    const totalCount = evidenceItems.length
    const allReviewed =
        totalCount > 0 &&
        evidenceItems.every(
            (i) => i.status === 'REVIEWED' || i.status === 'WAIVED'
        )

    const isDirty = useMemo(() => {
        if (evidenceItems.length !== initialItems.length) return true
        return evidenceItems.some((item, idx) => {
            const original = initialItems[idx]
            return (
                item.status !== original?.status ||
                item.remarks !== original?.remarks
            )
        })
    }, [evidenceItems, initialItems])

    return {
        evidenceItems,
        pendingCount,
        receivedCount,
        reviewedCount,
        waivedCount,
        totalCount,
        allReviewed,
        updateStatus,
        batchUpdateStatus,
        resetAll,
        isDirty,
    }
}

// =============================================================================
// Helpers
// =============================================================================

function normalizeStatus(raw: string): MedicalEvidenceStatus {
    const upper = (raw || '').toUpperCase()
    if (upper === 'RECEIVED' || upper === 'SUBMITTED') return 'RECEIVED'
    if (upper === 'REVIEWED' || upper === 'APPROVED') return 'REVIEWED'
    if (upper === 'WAIVED') return 'WAIVED'
    return 'PENDING'
}
