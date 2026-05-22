/**
 * AddOn Management (Rider) Hook
 * Fetches rider map + master data, merges into display rows,
 * and provides row manipulation handlers.
 */

import { useState, useCallback, useMemo, useEffect } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig, useAuthStore } from '@/store/authStore'
import { toast } from '@/utils/toast'
import { addOnManagementService } from '../../services/ProductGenericSetup/addOnManagementService'
import type {
    IRiderRow,
    ICalcTypeMappingRow,
    IWopConfig,
    ProductMasterRiderRecord,
} from '../../types/ProductGenericSetup/addOnManagement.types'

// ─── Constants ───────────────────────────────────────────────────────────────

const PT_PPT_OPTIONS = [
    { label: 'NOT APPLICABLE', value: 0 },
    { label: 'INPUT', value: 1 },
    { label: 'OUTPUT', value: 2 },
]

const COVERAGE_TYPE_OPTIONS = [
    { label: 'Individual', value: 'INDIVIDUAL' },
    { label: 'Family Floater', value: 'FAMILY_FLOATER' },
    { label: 'Family Individual', value: 'FAMILY_INDIVIDUAL' },
]

const CALCULATION_TYPE_OPTIONS = [
    { label: 'Policy Detail', value: 'POLICY_DETAIL' },
    { label: 'Insured Detail', value: 'INSURED_DETAIL' },
]

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useAddOnManagement() {
    const { t } = useTranslation()
    const { productid, companycode, lob, sublob, regcode, productname } =
        getSelectedConfig()
    const user = useAuthStore((s) => s.user)
    const [rows, setRows] = useState<IRiderRow[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [calcTypeModalRider, setCalcTypeModalRider] =
        useState<IRiderRow | null>(null)

    // ── Rider sidebar state ──────────────────────────────────────────────
    const [isRiderSidebarOpen, setIsRiderSidebarOpen] = useState(false)
    const [masterRiders, setMasterRiders] = useState<
        ProductMasterRiderRecord[]
    >([])
    const [isSavingRiders, setIsSavingRiders] = useState(false)
    const [mappedRiderIds, setMappedRiderIds] = useState<Set<number>>(new Set())

    // ── WOP Configuration sidebar state ──────────────────────────────────
    const [wopSidebarRider, setWopSidebarRider] = useState<IRiderRow | null>(
        null
    )
    const [isSavingWopConfig, setIsSavingWopConfig] = useState(false)
    const [isSavingChanges, setIsSavingChanges] = useState(false)

    // ── Calculation Type modal state ──────────────────────────────────
    const [calcTypeMappings, setCalcTypeMappings] = useState<
        ICalcTypeMappingRow[]
    >([])
    const [isLoadingCalcTypes, setIsLoadingCalcTypes] = useState(false)
    const [isSavingCalcTypes, setIsSavingCalcTypes] = useState(false)

    // ── Fetch & merge data ──────────────────────────────────────────────────
    useEffect(() => {
        if (!productid || !companycode || !lob) {
            setLoading(false)
            return
        }

        let cancelled = false

        const load = async () => {
            setLoading(true)
            setError(null)
            try {
                const [riderMapRecords, masterRecords] = await Promise.all([
                    addOnManagementService.fetchProductRiderMap(
                        productid,
                        companycode,
                        lob
                    ),
                    addOnManagementService.fetchRiderMasterProducts(
                        companycode
                    ),
                ])

                if (cancelled) return

                // Store master riders for sidebar
                setMasterRiders(masterRecords)

                // Build productid → master record lookup
                const masterMap = new Map<number, ProductMasterRiderRecord>()
                for (const m of masterRecords) {
                    masterMap.set(m.productid, m)
                }

                // Track already-mapped rider IDs
                const mapped = new Set<number>(
                    riderMapRecords.map((r) => r.riderid)
                )
                setMappedRiderIds(mapped)

                // Map each productridermap record to a display row and sort by evalSequence
                const merged: IRiderRow[] = riderMapRecords
                    .map((r, idx) => {
                        const master = masterMap.get(r.riderid)
                        return {
                            id: String(r.id ?? idx),
                            riderName:
                                master?.productname ?? `Rider ${r.riderid}`,
                            modalFactors: r.useridermode ? 'Yes' : 'No',
                            pt: Number(r.pt) || 0,
                            ppt: Number(r.ppt) || 0,
                            riderWaiver: r.iswop ? 'Yes' : 'No',
                            applicableRiders: String(r.riderid),
                            evalSequence: Number(r.evalsequence) || idx + 1,
                            lob: r.lob,
                            sublob: master?.sublob ?? r.sublob,
                            riderid: r.riderid,
                            wopcalcindividual: !!r.wopcalcindividual,
                            wopvalindividual: !!r.wopvalindividual,
                            wopproducts: r.wopproducts,
                        }
                    })
                    .sort((a, b) => a.evalSequence - b.evalSequence)

                setRows(merged)
            } catch {
                if (!cancelled) {
                    toast.error(
                        t(
                            'config.products.addOnManagement.fetchError',
                            'Failed to load rider data. Please try again.'
                        )
                    )
                }
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        load()
        return () => {
            cancelled = true
        }
    }, [productid, companycode, lob, t])

    // ── Shared refresh helper ─────────────────────────────────────────────
    const refreshRiderData = useCallback(async () => {
        if (!productid || !companycode || !lob) return

        const [riderMapRecords, freshMasterRecords] = await Promise.all([
            addOnManagementService.fetchProductRiderMap(
                productid,
                companycode,
                lob
            ),
            addOnManagementService.fetchRiderMasterProducts(companycode),
        ])

        setMasterRiders(freshMasterRecords)

        const freshMasterMap = new Map<number, ProductMasterRiderRecord>()
        for (const m of freshMasterRecords) {
            freshMasterMap.set(m.productid, m)
        }

        const mapped = new Set<number>(riderMapRecords.map((r) => r.riderid))
        setMappedRiderIds(mapped)

        const merged: IRiderRow[] = riderMapRecords
            .map((r, idx) => {
                const master = freshMasterMap.get(r.riderid)
                return {
                    id: String(r.id ?? idx),
                    riderName: master?.productname ?? `Rider ${r.riderid}`,
                    modalFactors: r.useridermode ? 'Yes' : 'No',
                    pt: Number(r.pt) || 0,
                    ppt: Number(r.ppt) || 0,
                    riderWaiver: r.iswop ? 'Yes' : 'No',
                    applicableRiders: String(r.riderid),
                    evalSequence: Number(r.evalsequence) || idx + 1,
                    lob: r.lob,
                    sublob: master?.sublob ?? r.sublob,
                    riderid: r.riderid,
                    wopcalcindividual: !!r.wopcalcindividual,
                    wopvalindividual: !!r.wopvalindividual,
                    wopproducts: r.wopproducts,
                }
            })
            .sort((a, b) => a.evalSequence - b.evalSequence)

        setRows(merged)
    }, [productid, companycode, lob])

    // ── Calculation Type handlers ───────────────────────────────────────────

    const handleCalculationType = useCallback(
        async (row: IRiderRow) => {
            if (!productid || !companycode) return

            setCalcTypeModalRider(row)
            setIsLoadingCalcTypes(true)

            try {
                const records =
                    await addOnManagementService.fetchProductRiderCalcType(
                        productid,
                        row.riderid,
                        companycode
                    )

                // Map API records to ICalcTypeMappingRow
                if (records.length > 0) {
                    const mapped = records.map((r) => ({
                        id: crypto.randomUUID(),
                        coverageType: r.coveragetype || '',
                        calculationType: r.calculationtype || 'INSURED_DETAIL',
                    }))
                    setCalcTypeMappings(mapped)
                } else {
                    // Default empty row if no records
                    setCalcTypeMappings([
                        {
                            id: crypto.randomUUID(),
                            coverageType: '',
                            calculationType: 'INSURED_DETAIL',
                        },
                    ])
                }
            } catch {
                toast.error(
                    t(
                        'config.products.addOnManagement.fetchCalcTypeError',
                        'Failed to load calculation types. Please try again.'
                    )
                )
                // Default empty row on error
                setCalcTypeMappings([
                    {
                        id: crypto.randomUUID(),
                        coverageType: '',
                        calculationType: 'INSURED_DETAIL',
                    },
                ])
            } finally {
                setIsLoadingCalcTypes(false)
            }
        },
        [productid, companycode, t]
    )

    const handleCalcTypeMappingSave = useCallback(
        async (riderRow: IRiderRow, mappings: ICalcTypeMappingRow[]) => {
            if (!productid || !companycode) return

            setIsSavingCalcTypes(true)
            try {
                const now = new Date().toISOString()
                const addedby = user?.email ?? ''
                const todayDate = now.split('T')[0]

                await addOnManagementService.saveProductRiderCalcType({
                    productid: String(productid),
                    riderid: String(riderRow.riderid),
                    companycode,
                    productridercalculationtypelist: mappings.map((m) => ({
                        coveragetype: m.coverageType,
                        isaggregate: true,
                        regcode: regcode ?? 'DEFAULT',
                        addedby,
                        fromeffectivedate: todayDate,
                        toeffectivedate: todayDate,
                        toversionid: null,
                        fromversionid: 1,
                        addeddate: now,
                        calculationtype: m.calculationType,
                    })),
                })

                toast.success(
                    t(
                        'config.products.addOnManagement.saveCalcTypeSuccess',
                        'Calculation type mappings saved successfully.'
                    )
                )
                setCalcTypeModalRider(null)
            } catch {
                toast.error(
                    t(
                        'config.products.addOnManagement.saveCalcTypeError',
                        'Failed to save calculation types. Please try again.'
                    )
                )
            } finally {
                setIsSavingCalcTypes(false)
            }
        },
        [productid, companycode, regcode, user?.email, t]
    )

    const handleCloseCalcTypeModal = useCallback(() => {
        setCalcTypeModalRider(null)
    }, [])

    // ── Row update handler ──────────────────────────────────────────────────
    const handleRowFieldChange = useCallback(
        (rowId: string, field: 'pt' | 'ppt', value: number) => {
            setRows((prev) =>
                prev.map((row) =>
                    row.id === rowId ? { ...row, [field]: value } : row
                )
            )
        },
        []
    )

    // ── Modal factors toggle handler ──────────────────────────────────────
    const handleModalFactorsChange = useCallback(
        (rowId: string, value: boolean) => {
            setRows((prev) =>
                prev.map((row) =>
                    row.id === rowId
                        ? { ...row, modalFactors: value ? 'Yes' : 'No' }
                        : row
                )
            )
        },
        []
    )

    // ── Reorder handler ─────────────────────────────────────────────────────
    const handleReorder = useCallback((reorderedItems: IRiderRow[]) => {
        const synced = reorderedItems.map((item, idx) => ({
            ...item,
            evalSequence: idx + 1,
        }))
        setRows(synced)
    }, [])

    // ── Table config ────────────────────────────────────────────────────────
    const tableConfig = useMemo(
        () => ({
            enableDragDrop: true,
            enableArrowReorder: true,
            enableSequenceInput: true,
        }),
        []
    )

    // ── Rider sidebar handlers ───────────────────────────────────────────
    const handleOpenRiderSidebar = useCallback(() => {
        setIsRiderSidebarOpen(true)
    }, [])

    const handleCloseRiderSidebar = useCallback(() => {
        setIsRiderSidebarOpen(false)
    }, [])

    /** Save selected riders via SaveProductRiderMap, then refresh data */
    const handleSaveSelectedRiders = useCallback(
        async (selectedRiderIds: number[]) => {
            if (!productid || !companycode || !lob || !sublob) return

            setIsSavingRiders(true)
            try {
                const now = new Date().toISOString()
                const addedby = user?.email ?? ''
                const todayDate = now.split('T')[0]

                await addOnManagementService.saveProductRiderMap({
                    companycode,
                    productid: String(productid),
                    lob,
                    sublob,
                    productridermaplist: selectedRiderIds.map((riderid) => ({
                        riderid,
                        addeddate: now,
                        addedby,
                        regcode,
                        fromeffectivedate: todayDate,
                    })),
                })

                // Refresh data after saving
                await refreshRiderData()
                setIsRiderSidebarOpen(false)
            } catch {
                toast.error(
                    t(
                        'config.products.addOnManagement.saveRiderError',
                        'Failed to save rider mappings. Please try again.'
                    )
                )
            } finally {
                setIsSavingRiders(false)
            }
        },
        [productid, companycode, lob, regcode, user?.email, t, refreshRiderData]
    )

    // ── WOP Configuration sidebar handlers ─────────────────────────────
    const handleOpenWopSidebar = useCallback((row: IRiderRow) => {
        setWopSidebarRider(row)
    }, [])

    const handleCloseWopSidebar = useCallback(() => {
        setWopSidebarRider(null)
    }, [])

    const handleWopConfigSave = useCallback(
        async (config: IWopConfig) => {
            if (
                !wopSidebarRider ||
                !productid ||
                !companycode ||
                !lob ||
                !sublob
            )
                return

            setIsSavingWopConfig(true)
            try {
                const now = new Date().toISOString()
                const addedby = user?.email ?? ''
                const todayDate = now.split('T')[0]

                await addOnManagementService.saveProductRiderMap({
                    companycode,
                    productid: String(productid),
                    lob,
                    sublob,
                    productridermaplist: [
                        {
                            riderid: wopSidebarRider.riderid,
                            addeddate: now,
                            addedby,
                            regcode,
                            fromeffectivedate: todayDate,
                            wopcalcindividual: config.wopcalcindividual ? 1 : 0,
                            // wopvalindividual: config.wopvalindividual ? 1 : 0,
                            wopproducts: config.wopproducts.join(','),
                        },
                    ],
                })

                // Refresh data from API so wopproducts status updates
                await refreshRiderData()
                setWopSidebarRider(null)
            } catch {
                toast.error(
                    t(
                        'config.products.addOnManagement.saveWopError',
                        'Failed to save WOP configuration. Please try again.'
                    )
                )
            } finally {
                setIsSavingWopConfig(false)
            }
        },
        [
            wopSidebarRider,
            productid,
            companycode,
            lob,
            sublob,
            regcode,
            user?.email,
            t,
            refreshRiderData,
        ]
    )

    /** Save all rider configuration changes */
    const handleSaveChanges = useCallback(async () => {
        if (!productid || !companycode || !lob || rows.length === 0) return

        setIsSavingChanges(true)
        try {
            const now = new Date().toISOString()
            const addedby = user?.email ?? ''
            const todayDate = now.split('T')[0]

            const productridermaplist = rows.map((row) => ({
                riderid: row.riderid,
                addeddate: now,
                regcode: regcode ?? '',
                validation: 'standard',
                useridermode: row.modalFactors === 'Yes',
                evalsequence: row.evalSequence,
                iswop: null,
                wopcalcindividual: row.wopcalcindividual ? 1 : undefined,
                wopvalindividual: row.wopvalindividual ? 1 : undefined,
                wopproducts: row.wopproducts ?? undefined,
                isdiffformula: false,
                updateddate: now,
                addedby,
                fromeffectivedate: todayDate,
                toeffectivedate: todayDate,
                companycode,
                pt: row.pt,
                ppt: row.ppt,
            }))

            await addOnManagementService.saveProductRiderMap({
                companycode,
                productid: String(productid),
                lob,
                sublob: sublob ?? undefined,
                productridermaplist,
            })

            // Refresh data after saving
            await refreshRiderData()
        } catch {
            toast.error(
                t(
                    'config.products.addOnManagement.saveChangesError',
                    'Failed to save changes. Please try again.'
                )
            )
        } finally {
            setIsSavingChanges(false)
        }
    }, [
        productid,
        companycode,
        lob,
        sublob,
        regcode,
        user?.email,
        rows,
        t,
        refreshRiderData,
    ])

    /** Products available for WOP waiver selection (value = productname to match API format) */
    const wopProductOptions = useMemo(() => {
        const options = masterRiders.map((r) => ({
            label: r.productname,
            value: r.productname,
        }))
        // Add current product to the list if productname exists
        if (productname) {
            options.unshift({
                label: productname,
                value: productname,
            })
        }
        return options
    }, [masterRiders, productname])

    return {
        rows,
        loading,
        error,
        calcTypeModalRider,
        handleCalculationType,
        handleCalcTypeMappingSave,
        handleCloseCalcTypeModal,
        handleRowFieldChange,
        handleReorder,
        tableConfig,
        PT_PPT_OPTIONS,
        COVERAGE_TYPE_OPTIONS,
        CALCULATION_TYPE_OPTIONS,
        // Calculation Type modal
        calcTypeMappings,
        isLoadingCalcTypes,
        isSavingCalcTypes,
        // Rider sidebar
        isRiderSidebarOpen,
        masterRiders,
        mappedRiderIds,
        isSavingRiders,
        handleOpenRiderSidebar,
        handleCloseRiderSidebar,
        handleSaveSelectedRiders,
        // WOP sidebar
        wopSidebarRider,
        wopProductOptions,
        isSavingWopConfig,
        handleOpenWopSidebar,
        handleCloseWopSidebar,
        handleWopConfigSave,
        // Save changes
        isSavingChanges,
        handleSaveChanges,
        // Modal factors
        handleModalFactorsChange,
    }
}
