/**
 * useEncryptionDetails - Hook for encryption details CRUD
 */

import { useState, useEffect, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'
import {
    fetchEncryptionMasterData,
    saveEncryptionMasterData,
} from '../../../services/APIconfig/ApiConfigService'
import type { EncryptionMasterRow } from '../../../types/apiConfig/apiConfig.types'

function mapApiRowToLocal(row: EncryptionMasterRow): Record<string, string> {
    return {
        id: row.encruuid || crypto.randomUUID(),
        encryptionCode: row.encrcode || '',
        encryptionMethod: row.encrmethod || '',
        encryptionParam: row.encrparam || '',
    }
}

function createEmptyRow(): Record<string, string> {
    return {
        id: crypto.randomUUID(),
        encryptionCode: '',
        encryptionMethod: '',
        encryptionParam: '',
    }
}

export function useEncryptionDetails(isOpen: boolean) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [rows, setRows] = useState<Record<string, string>[]>([])

    const query = useQuery({
        queryKey: ['config', 'apiConfig', 'encryptionMaster'],
        queryFn: fetchEncryptionMasterData,
        enabled: isOpen,
    })

    // Sync fetched data into local state when panel opens
    useEffect(() => {
        if (query.data && query.data.length > 0) {
            setRows(query.data.map(mapApiRowToLocal))
        } else if (isOpen && !query.isLoading) {
            setRows([])
        }
    }, [query.data, isOpen, query.isLoading])

    const saveMutation = useMutation({
        mutationFn: (data: {
            encruuid: string | null
            encrcode: string
            encrmethod: string
            encrparam: string
        }) => saveEncryptionMasterData(data),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['config', 'apiConfig', 'encryptionMaster'],
            })
        },
    })

    const handleFieldChange = useCallback(
        (id: string, field: string, value: string) => {
            setRows((prev) =>
                prev.map((row) =>
                    row.id === id ? { ...row, [field]: value } : row
                )
            )
        },
        []
    )

    const handleAddRow = useCallback((): string => {
        const newRow = createEmptyRow()
        setRows((prev) => [...prev, newRow])
        return newRow.id
    }, [])

    const handleDeleteRow = useCallback((id: string) => {
        setRows((prev) => prev.filter((row) => row.id !== id))
    }, [])

    const handleDiscardRow = useCallback(
        (id: string) => {
            const original = query.data?.find((r) => r.encruuid === id)
            if (original) {
                setRows((prev) =>
                    prev.map((row) =>
                        row.id === id ? mapApiRowToLocal(original) : row
                    )
                )
            } else {
                // New row with no original data — remove it
                setRows((prev) => prev.filter((row) => row.id !== id))
            }
        },
        [query.data]
    )

    const handleSaveRow = useCallback(
        async (id: string) => {
            const row = rows.find((r) => r.id === id)
            if (!row) return

            // Validate encrparam is valid JSON (database column is JSON type)
            if (row.encryptionParam) {
                try {
                    JSON.parse(row.encryptionParam)
                } catch {
                    toast.error(
                        t(
                            'config.apiConfig.invalidJsonParam',
                            'Encryption Param must be valid JSON (e.g. {"secretkey": "value"})'
                        )
                    )
                    return
                }
            }

            const isExisting = query.data?.some((r) => r.encruuid === id)
            await saveMutation.mutateAsync({
                encruuid: isExisting ? id : null,
                encrcode: row.encryptionCode,
                encrmethod: row.encryptionMethod,
                encrparam: row.encryptionParam,
            })
        },
        [rows, query.data, saveMutation, t]
    )

    return {
        t,
        rows,
        isLoading: query.isLoading,
        isSaving: saveMutation.isPending,
        handleFieldChange,
        handleAddRow,
        handleDeleteRow,
        handleDiscardRow,
        handleSaveRow,
    }
}
