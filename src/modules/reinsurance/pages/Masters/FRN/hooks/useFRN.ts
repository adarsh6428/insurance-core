/**
 * FRN Hook - Manages reinsurer list, expand/collapse, and FRN CRUD state
 */
import { useState, useCallback, useMemo, useEffect } from 'react'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { frnMasterService } from '@/services/reinsurance'

import type { IReinsurerItem, IFRNMaster, IFRNFormData } from '../types'
import { initialFRNForm } from '../types'

// --- Hook ---

export function useFRN() {
    // List state
    const [reinsurers, setReinsurers] = useState<IReinsurerItem[]>([])
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(25)
    const [isLoading, setIsLoading] = useState(false)

    // Expand state
    const [expandedReinsurerCode, setExpandedReinsurerCode] = useState<
        string | null
    >(null)
    const [expandedReinsurerName, setExpandedReinsurerName] = useState('')
    const [frnRecords, setFrnRecords] = useState<IFRNMaster[]>([])
    const [isLoadingFrn, setIsLoadingFrn] = useState(false)

    // FRN modal state
    const [showFilingModal, setShowFilingModal] = useState(false)
    const [editingFiling, setEditingFiling] = useState<IFRNMaster | null>(null)
    const [filingForm, setFilingForm] = useState<IFRNFormData>(initialFRNForm)
    const [filingFormErrors, setFilingFormErrors] = useState<
        Record<string, string>
    >({})
    const [isSavingFiling, setIsSavingFiling] = useState(false)

    // Load reinsurer list on mount
    const loadReinsurers = useCallback(async () => {
        setIsLoading(true)
        try {
            const { companycode, regcode } = getSelectedConfig()
            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_REINSURER_MASTER,
                {
                    companycode,
                    regcode,
                }
            )

            if (response.data?.statusCode === 200) {
                const data = response.data.response || []
                setReinsurers(data)
            }
        } catch (error) {
            console.error('Failed to load reinsurers:', error)
            setReinsurers([])
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        loadReinsurers()
    }, [loadReinsurers])

    // Filtered + paginated data
    const filteredData = useMemo(() => {
        const term = searchTerm.toLowerCase()
        if (!term) return reinsurers
        return reinsurers.filter(
            (item) =>
                item.reinsurercode.toLowerCase().includes(term) ||
                item.reinsurername.toLowerCase().includes(term)
        )
    }, [searchTerm, reinsurers])

    const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize))

    const paginatedData = useMemo(() => {
        const start = (page - 1) * pageSize
        return filteredData.slice(start, start + pageSize)
    }, [filteredData, page, pageSize])

    // Toggle expand and load FRN records
    const toggleExpand = useCallback(
        async (reinsurerCode: string, reinsurerName: string) => {
            if (expandedReinsurerCode === reinsurerCode) {
                setExpandedReinsurerCode(null)
                setExpandedReinsurerName('')
                setFrnRecords([])
            } else {
                setExpandedReinsurerCode(reinsurerCode)
                setExpandedReinsurerName(reinsurerName)
                setIsLoadingFrn(true)
                try {
                    const records =
                        await frnMasterService.getByReinsurer(reinsurerCode)
                    setFrnRecords(records as IFRNMaster[])
                } catch (error) {
                    console.error('Failed to load FRN records:', error)
                    setFrnRecords([])
                } finally {
                    setIsLoadingFrn(false)
                }
            }
        },
        [expandedReinsurerCode]
    )

    // FRN modal actions
    const openFilingModal = useCallback((filing?: IFRNMaster) => {
        if (filing) {
            setEditingFiling(filing)
            setFilingForm({
                frnmasterid: filing.frnmasterid,
                frnnumber: filing.frnnumber,
                validfrom: filing.validfrom.split('T')[0],
                validto: filing.validto ? filing.validto.split('T')[0] : '',
                metadata: filing.metadata || '',
            })
        } else {
            setEditingFiling(null)
            setFilingForm(initialFRNForm)
        }
        setFilingFormErrors({})
        setShowFilingModal(true)
    }, [])

    const closeFilingModal = useCallback(() => {
        setShowFilingModal(false)
        setEditingFiling(null)
        setFilingForm(initialFRNForm)
        setFilingFormErrors({})
    }, [])

    const updateFilingField = useCallback(
        <K extends keyof IFRNFormData>(field: K, value: IFRNFormData[K]) => {
            setFilingForm((prev) => ({ ...prev, [field]: value }))
            setFilingFormErrors((prev) => {
                const next = { ...prev }
                delete next[field]
                return next
            })
        },
        []
    )

    const validateFilingForm = useCallback((): boolean => {
        const errors: Record<string, string> = {}

        // Required field validations
        if (!filingForm.frnnumber.trim()) {
            errors.frnnumber = 'FRN Number is required'
        } else {
            // Check for duplicate FRN number
            const duplicateFRN = frnRecords.find((record) => {
                // Skip the record being edited
                if (
                    editingFiling &&
                    record.frnmasterid === editingFiling.frnmasterid
                ) {
                    return false
                }
                // Check if FRN number matches (case-insensitive)
                return (
                    record.frnnumber.trim().toUpperCase() ===
                    filingForm.frnnumber.trim().toUpperCase()
                )
            })

            if (duplicateFRN) {
                errors.frnnumber = `FRN Number "${filingForm.frnnumber}" already exists for this reinsurer`
            }
        }

        if (!filingForm.validfrom) {
            errors.validfrom = 'Valid From date is required'
        }

        // Date range validation - Valid To must always be after Valid From
        if (filingForm.validfrom && filingForm.validto) {
            if (filingForm.validfrom >= filingForm.validto) {
                errors.validto = 'Valid To date must be after Valid From date'
            }
        }

        // Date overlap validation - check against existing FRN records
        if (filingForm.validfrom) {
            const newValidFrom = new Date(filingForm.validfrom)
            const newValidTo = filingForm.validto
                ? new Date(filingForm.validto)
                : null

            // Filter out:
            // 1. The record being edited (if any)
            // 2. Active FRN (validto = null) - will be auto-closed by API
            const existingRecords = frnRecords.filter((record) => {
                // Skip the record being edited
                if (
                    editingFiling &&
                    record.frnmasterid === editingFiling.frnmasterid
                ) {
                    return false
                }
                // Skip active FRN (will be auto-closed)
                if (!record.validto) {
                    return false
                }
                return true
            })

            // Check for date overlaps with existing records
            for (const record of existingRecords) {
                const existingFrom = new Date(record.validfrom.split('T')[0])
                const existingTo = record.validto
                    ? new Date(record.validto.split('T')[0])
                    : null

                // Skip if existing record doesn't have a validto (shouldn't happen after filtering, but just in case)
                if (!existingTo) continue

                // Check for overlap
                const hasOverlap = newValidTo
                    ? newValidFrom <= existingTo && newValidTo >= existingFrom
                    : newValidFrom <= existingTo

                if (hasOverlap) {
                    errors.validfrom = `Date range conflicts with existing FRN "${record.frnnumber}" (${record.validfrom.split('T')[0]} to ${record.validto?.split('T')[0]})`
                    break
                }
            }
        }

        setFilingFormErrors(errors)
        return Object.keys(errors).length === 0
    }, [filingForm, frnRecords, editingFiling])

    const handleSaveFiling = useCallback(async () => {
        if (!validateFilingForm() || !expandedReinsurerCode) return

        setIsSavingFiling(true)
        try {
            await frnMasterService.save({
                frnmasterid: filingForm.frnmasterid,
                reinsurercode: expandedReinsurerCode,
                frnnumber: filingForm.frnnumber,
                validfrom: filingForm.validfrom,
                validto: filingForm.validto || null,
                metadata: filingForm.metadata || null,
            })

            // Reload FRN records for the expanded reinsurer
            const records = await frnMasterService.getByReinsurer(
                expandedReinsurerCode
            )
            setFrnRecords(records as IFRNMaster[])
            closeFilingModal()
        } catch (error) {
            console.error('Failed to save FRN:', error)
        } finally {
            setIsSavingFiling(false)
        }
    }, [
        validateFilingForm,
        expandedReinsurerCode,
        filingForm,
        closeFilingModal,
    ])

    const handleDeleteFiling = useCallback(
        async (filing: IFRNMaster) => {
            if (!confirm(`Delete FRN "${filing.frnnumber}"?`)) return

            try {
                await frnMasterService.delete(filing.frnmasterid)
                // Reload FRN records
                if (expandedReinsurerCode) {
                    const records = await frnMasterService.getByReinsurer(
                        expandedReinsurerCode
                    )
                    setFrnRecords(records as IFRNMaster[])
                }
            } catch (error) {
                console.error('Failed to delete FRN:', error)
            }
        },
        [expandedReinsurerCode]
    )

    return {
        // List
        data: paginatedData,
        total: filteredData.length,
        page,
        setPage,
        pageSize,
        setPageSize,
        totalPages,
        isLoading,
        searchTerm,
        setSearchTerm,
        loadData: loadReinsurers,

        // Expand
        expandedFrn: expandedReinsurerCode,
        expandedFrnName: expandedReinsurerName,
        filings: frnRecords,
        isLoadingFilings: isLoadingFrn,
        toggleExpand,

        // Filing modal
        showFilingModal,
        editingFiling,
        filingForm,
        filingFormErrors,
        isSavingFiling,
        openFilingModal,
        closeFilingModal,
        updateFilingField,
        handleSaveFiling,
        handleDeleteFiling,
    }
}
