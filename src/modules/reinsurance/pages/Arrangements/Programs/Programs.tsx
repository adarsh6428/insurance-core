/**
 * Reinsurance Programs Page
 * Displays reinsurance programs with cession patterns and XL arrangements
 */
import { useTranslation } from '@/context/LanguageContext'
import type { ReinsuranceProgram } from '@/types/reinsurance'
import { programService, riGroupService } from '@/services/reinsurance'
import { getMasterKeywordValues } from '@/services/masterDataService'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { useQuery } from '@tanstack/react-query'
import {
    ChevronLeft,
    ChevronRight,
    Edit,
    Eye,
    FolderKanban,
    Trash2,
} from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { RiPageHeader, RiStatusBadge } from '../../shared'
import {
    AddProgramModal,
    ViewProgramModal,
    type ProgramFormData,
    type DeletedItems,
} from './components'
import { useProgramsList, type ProgramStatusFilter } from './hooks'

function formatProgramDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

export function Programs() {
    const { t } = useTranslation()
    const [isAddModalOpen, setIsAddModalOpen] = useState(false)
    const [isViewModalOpen, setIsViewModalOpen] = useState(false)
    const [isEditModalOpen, setIsEditModalOpen] = useState(false)
    const [selectedProgramData, setSelectedProgramData] =
        useState<ProgramFormData | null>(null)
    const [selectedProgramId, setSelectedProgramId] = useState<string | null>(
        null
    )

    const {
        data,
        isLoading,
        searchTerm,
        setSearchTerm,
        page,
        setPage,
        pageSize,
        setPageSize,
        statusFilter,
        setStatusFilter,
        refresh,
        activeCount,
        inactiveCount,
        draftCount,
    } = useProgramsList()

    const { data: statusMasterData } = useQuery({
        queryKey: [...queryKeys.masterData.all, 'REINSURANCESTATUS'],
        queryFn: () => getMasterKeywordValues(['REINSURANCESTATUS']),
        ...CACHE_TIMES.LONG,
    })

    const { data: allRiGroups = [] } = useQuery({
        queryKey: queryKeys.reinsurance.riGroups.list({ all: true }),
        queryFn: async () => {
            const result = await riGroupService.list({
                page: 1,
                pageSize: 1000,
                searchTerm: '',
            })
            return result.data
        },
        ...CACHE_TIMES.LONG,
    })

    const riGroupNameMap = useMemo(() => {
        const map = new Map<string, string>()
        allRiGroups.forEach((g) => map.set(g.groupCode, g.groupName))
        return map
    }, [allRiGroups])

    const getStatusLabel = (status: string) =>
        statusMasterData
            ?.getValues('REINSURANCESTATUS')
            .find((v) => v.keywordvalue === status)?.keyworddisplay

    const STATUS_BADGE_MAP: Record<string, string> = {
        ACTV: 'active',
        INACTV: 'inactive',
        DRAFT: 'draft',
    }

    const tabs = useMemo(
        () => [
            {
                id: 'all',
                label: t('reinsurance.tabs.all', 'ALL'),
                color: 'slate',
            },
            {
                id: 'ACTV',
                label: 'ACTIVE',
                count: activeCount,
                color: 'emerald',
            },
            {
                id: 'INACTV',
                label: 'INACTIVE',
                count: inactiveCount,
                color: 'gray',
            },
            { id: 'DRAFT', label: 'DRAFT', count: draftCount, color: 'amber' },
        ],
        [activeCount, inactiveCount, draftCount, t]
    )

    const handleDelete = async (item: ReinsuranceProgram) => {
        if (
            confirm(
                t(
                    'reinsurance.pages.programs.confirmDelete',
                    'Are you sure you want to delete program {{code}}?',
                    { code: item.programCode }
                )
            )
        ) {
            try {
                const result = await programService.delete(item.id)
                if (result.success) {
                    refresh()
                } else {
                    alert(
                        t(
                            'reinsurance.pages.programs.deleteError',
                            result.errors?.join(', ') ||
                                'Failed to delete program'
                        )
                    )
                }
            } catch (error) {
                console.error('Failed to delete program:', error)
                alert(
                    t(
                        'reinsurance.pages.programs.deleteError',
                        'Failed to delete program'
                    )
                )
            }
        }
    }

    const loadProgramData = useCallback(
        async (programId: string) => {
            try {
                const { apiClient, getSelectedConfig } =
                    await import('@/utils/apiClient')
                const { API_ENDPOINTS } = await import('@/constants/api')
                const { companycode } = getSelectedConfig()

                // Fetch program details, treaty type master, LOB master, and treaties in parallel
                const [
                    programResponse,
                    treatyTypeMasterResponse,
                    lobResponse,
                    treatyResponse,
                ] = await Promise.all([
                    apiClient.post(
                        API_ENDPOINTS.REINSURANCE.GET_PROGRAM_WITH_DETAILS,
                        {
                            riprogramsetupid: Number(programId),
                            companycode,
                        }
                    ),
                    apiClient.post(
                        API_ENDPOINTS.REINSURANCE.GET_TREATY_TYPE_MASTER,
                        {
                            companycode,
                        }
                    ),
                    apiClient.post(
                        API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES,
                        {
                            keyword: 'LOB',
                            companycode,
                        }
                    ),
                    apiClient.post(API_ENDPOINTS.REINSURANCE.GET_TREATY_SETUP, {
                        companycode,
                    }),
                ])

                if (
                    programResponse.data?.statusCode === 200 &&
                    programResponse.data?.response?.length > 0
                ) {
                    const rawData = programResponse.data.response[0]

                    // Create treaty type master lookup map
                    const treatyTypeMasterMap = new Map<
                        string,
                        { name: string; category: string }
                    >()
                    if (
                        treatyTypeMasterResponse.data?.statusCode === 200 &&
                        treatyTypeMasterResponse.data?.response
                    ) {
                        treatyTypeMasterResponse.data.response.forEach(
                            (tt: any) => {
                                treatyTypeMasterMap.set(tt.treatytypecode, {
                                    name: tt.treatytypename,
                                    category: tt.treatycategory,
                                })
                            }
                        )
                    }

                    // Create LOB lookup map
                    const lobMap = new Map<string, string>()
                    if (
                        lobResponse.data?.statusCode === 200 &&
                        lobResponse.data?.response
                    ) {
                        lobResponse.data.response.forEach((item: any) => {
                            // Master keyword response has keywordvalue (code) and keyworddisplay (name)
                            lobMap.set(item.keywordvalue, item.keyworddisplay)
                        })
                    }

                    // Create treaty lookup map
                    const treatyMap = new Map<string, string>()
                    if (
                        treatyResponse.data?.statusCode === 200 &&
                        treatyResponse.data?.response
                    ) {
                        treatyResponse.data.response.forEach((treaty: any) => {
                            treatyMap.set(treaty.treatycode, treaty.treatyname)
                        })
                    }

                    // Group ceding types by treaty type for cessionConfig
                    // Sort by sequence first to maintain correct order
                    const sortedCedingTypes = [
                        ...(rawData.cedingtypes || []),
                    ].sort(
                        (a: any, b: any) =>
                            (a.sequence || 0) - (b.sequence || 0)
                    )
                    const treatyTypeGroups = new Map<string, any[]>()
                    sortedCedingTypes.forEach((ct: any) => {
                        const typeCode = ct.treatytype
                        if (!treatyTypeGroups.has(typeCode)) {
                            treatyTypeGroups.set(typeCode, [])
                        }
                        treatyTypeGroups.get(typeCode)!.push(ct)
                    })

                    // Create commission overrides lookup by treatycode (from program level)
                    const commissionOverridesByTreaty = new Map<string, any[]>()
                    ;(rawData.commissionoverrides || []).forEach((co: any) => {
                        const treatyCode = co.treatycode
                        if (!commissionOverridesByTreaty.has(treatyCode)) {
                            commissionOverridesByTreaty.set(treatyCode, [])
                        }
                        commissionOverridesByTreaty.get(treatyCode)!.push(co)
                    })

                    // Build cessionConfig.selectedTreatyTypes
                    const selectedTreatyTypes = Array.from(
                        treatyTypeGroups.entries()
                    ).map(([typeCode, cedingTypes]) => {
                        const treatyTypeMaster =
                            treatyTypeMasterMap.get(typeCode)
                        // Get treaty type ID from treaty type master response
                        const treatyTypeInfo =
                            treatyTypeMasterResponse.data?.response?.find(
                                (tt: any) => tt.treatytypecode === typeCode
                            )

                        return {
                            treatytypeid:
                                treatyTypeInfo?.treatytypeid || typeCode,
                            treatytypecode: typeCode,
                            treatytypename: treatyTypeMaster?.name || typeCode,
                            treatycategory:
                                treatyTypeMaster?.category || 'proportional',
                            businesstype:
                                treatyTypeMaster?.category || 'proportional',
                            isExpanded: true,
                            // Sort treaties by sequence to maintain correct order
                            selectedTreaties: cedingTypes
                                .map((ct: any) => {
                                    const treatyCode =
                                        ct.treatymap?.treatycode || ''
                                    // Get commission overrides for this treaty from program level
                                    const treatyCommissionOverrides =
                                        commissionOverridesByTreaty.get(
                                            treatyCode
                                        ) || []

                                    return {
                                        id: String(ct.riprogramcedingtypemapid),
                                        treatyMapId: ct.treatymap
                                            ?.riprogramtreatymapid
                                            ? String(
                                                  ct.treatymap
                                                      .riprogramtreatymapid
                                              )
                                            : undefined,
                                        treatyId: treatyCode,
                                        treatyCode: treatyCode,
                                        treatyName:
                                            treatyMap.get(treatyCode) ||
                                            treatyCode,
                                        treatyTypeCode: typeCode,
                                        treatyTypeName:
                                            treatyTypeMaster?.name || typeCode,
                                        sequence: ct.sequence || 1,
                                        cessionpercentage: ct.cessionpercentage
                                            ? ct.cessionpercentage * 100
                                            : null,
                                        maxcessionlimit: ct.maxcessionlimit,
                                        retentionamount: ct.retentionamount,
                                        surpluslinesize: ct.surpluslinesize,
                                        nooflines: ct.nooflines,
                                        surplustotalcapacity:
                                            ct.surplustotalcapacity,
                                        businesstype:
                                            treatyTypeMaster?.category ||
                                            'proportional',
                                        treatytypecode: typeCode,
                                        // Commission overrides (from program level, filtered by treaty code)
                                        commissionOverrides:
                                            treatyCommissionOverrides.map(
                                                (co: any) => ({
                                                    id: String(
                                                        co.programricommissionoverrideid
                                                    ),
                                                    reinsurerCode:
                                                        co.reinsurercode,
                                                    reinsurerName:
                                                        co.reinsurername,
                                                    commissionType:
                                                        co.commissiontype,
                                                    fixedCommissionRate:
                                                        co.fixedcommissionrate
                                                            ? co.fixedcommissionrate *
                                                              100
                                                            : null,
                                                    isProfitCommission:
                                                        co.isprofitcommission ??
                                                        false,
                                                    commissionSetups: (
                                                        co.commissionsetups ||
                                                        []
                                                    ).map((setup: any) => ({
                                                        id: String(
                                                            setup.programricommissionsetupid
                                                        ),
                                                        setupType:
                                                            setup.setuptype,
                                                        commissionRate:
                                                            setup.commissionrate
                                                                ? setup.commissionrate *
                                                                  100
                                                                : 0,
                                                        minPercentage:
                                                            setup.minpercentage
                                                                ? setup.minpercentage *
                                                                  100
                                                                : 0,
                                                        maxPercentage:
                                                            setup.maxpercentage
                                                                ? setup.maxpercentage *
                                                                  100
                                                                : 0,
                                                        slidingScaleBasis:
                                                            setup.slidingscalebasis,
                                                        isActive:
                                                            setup.isactive ??
                                                            true,
                                                    })),
                                                })
                                            ),
                                    }
                                })
                                .sort((a, b) => a.sequence - b.sequence),
                        }
                    })

                    // Transform API response to ProgramFormData
                    const formData: ProgramFormData = {
                        basicInfo: {
                            programCode: rawData.programcode || '',
                            programName: rawData.programname || '',
                            lob: rawData.lob || '',
                            lobName: rawData.lob
                                ? rawData.lob
                                      .split(',')
                                      .map(
                                          (l: string) =>
                                              lobMap.get(l.trim()) || l.trim()
                                      )
                                      .join(', ')
                                : '',
                            programType:
                                rawData.programtype?.toUpperCase() || 'PROP',
                            fromEffectiveDate: rawData.fromeffectivedate || '',
                            toEffectiveDate: rawData.toeffectivedate || '',
                            fromUwDate: rawData.fromuwdate || '',
                            toUwDate: rawData.touwdate || '',
                            riGroupCode: rawData.riproportionalgroupcode || '',
                            remarks: rawData.remarks || '',
                            isActive: rawData.isactive ?? true,
                        },
                        treatyMapping: {
                            treaties: [],
                            selectedTreatyIds: [],
                        },
                        cessionConfig: {
                            selectedTreatyTypes,
                        },
                        commissionOverrides: [],
                        nonProportionalTreaties: (
                            rawData.nonproportionaltreaties || []
                        ).map((npt: any) => ({
                            id: String(npt.riprogramnonproportionaltreatyid),
                            treatyCode: npt.treatycode,
                            layerNumber: npt.layernumber,
                            aggregateDeductible: npt.aggregatedeductible,
                            aggregateLimit: npt.aggregatelimit,
                            premiumType: npt.premiumtype,
                            annualPremium: npt.annualpremium,
                            minimumDepositPremium: npt.minimumdepositpremium,
                            layerPremium: npt.layerpremium,
                            rateOnLine: npt.rateonline
                                ? npt.rateonline * 100
                                : null,
                            noOfReinstatement: npt.noofreinstatement,
                            freeReinstatement: npt.freereinstatement,
                            reinstatementPremiumPercent:
                                npt.reinstatementpremiumpercent
                                    ? npt.reinstatementpremiumpercent * 100
                                    : null,
                        })),
                    }

                    setSelectedProgramData(formData)
                    return formData
                }

                return null
            } catch (error) {
                console.error('Failed to load program data:', error)
                alert(
                    t(
                        'reinsurance.pages.programs.loadError',
                        'Failed to load program data'
                    )
                )
                return null
            }
        },
        [t]
    )

    const handleView = useCallback(
        async (item: ReinsuranceProgram) => {
            const formData = await loadProgramData(item.id)
            if (formData) {
                setSelectedProgramId(item.id) // Store program ID for edit button in view modal
                setIsViewModalOpen(true)
            }
        },
        [loadProgramData]
    )

    const handleEdit = useCallback(
        async (item: ReinsuranceProgram) => {
            const formData = await loadProgramData(item.id)
            if (formData) {
                setSelectedProgramId(item.id)
                setIsEditModalOpen(true)
            }
        },
        [loadProgramData]
    )

    const handleAddProgram = useCallback(() => {
        setIsAddModalOpen(true)
    }, [])

    const handleSaveProgram = useCallback(
        async (
            data: ProgramFormData,
            programId?: string,
            deletedItems?: DeletedItems
        ) => {
            try {
                // DATE ADJUSTMENT HANDLING:
                // When saving (new or edit), all child table dates are synchronized with basicInfo.fromEffectiveDate:
                // 1. riprogramcedingtypemap.fromeffectivedate - Ceding type mappings
                // 2. riprogramtreatymap.fromeffectivedate - Treaty mappings
                // 3. riprogramnonproportionaltreaty.fromeffectivedate - Non-proportional treaties
                // This ensures date consistency across all related records when the effective date is updated

                // If we have deleted items, call delete APIs first
                if (deletedItems && programId) {
                    const { apiClient, getSelectedConfig } =
                        await import('@/utils/apiClient')
                    const { API_ENDPOINTS } = await import('@/constants/api')
                    const { companycode } = getSelectedConfig()

                    // Delete commission overrides
                    for (const id of deletedItems.commissionOverrides) {
                        try {
                            await apiClient.post(
                                API_ENDPOINTS.REINSURANCE
                                    .DELETE_PROGRAM_RI_COMMISSION_OVERRIDE,
                                {
                                    programricommissionoverrideid: Number(id),
                                    companycode,
                                }
                            )
                        } catch (error) {
                            console.error(
                                'Failed to delete commission override:',
                                id,
                                error
                            )
                        }
                    }

                    // Delete commission setups
                    for (const id of deletedItems.commissionSetups) {
                        try {
                            await apiClient.post(
                                API_ENDPOINTS.REINSURANCE
                                    .DELETE_PROGRAM_COMMISSION_SETUP_OVERRIDE,
                                {
                                    programricommissionsetupid: Number(id),
                                    companycode,
                                }
                            )
                        } catch (error) {
                            console.error(
                                'Failed to delete commission setup:',
                                id,
                                error
                            )
                        }
                    }

                    // Delete ceding type maps
                    for (const id of deletedItems.cedingTypeMaps) {
                        try {
                            await apiClient.post(
                                API_ENDPOINTS.REINSURANCE
                                    .DELETE_PROGRAM_CEDING_TYPE_MAP,
                                {
                                    riprogramcedingtypemapid: Number(id),
                                    companycode,
                                }
                            )
                        } catch (error) {
                            console.error(
                                'Failed to delete ceding type map:',
                                id,
                                error
                            )
                        }
                    }

                    // Delete treaty maps
                    for (const id of deletedItems.treatyMaps) {
                        try {
                            await apiClient.post(
                                API_ENDPOINTS.REINSURANCE
                                    .DELETE_PROGRAM_TREATY_MAP,
                                {
                                    riprogramtreatymapid: Number(id),
                                    companycode,
                                }
                            )
                        } catch (error) {
                            console.error(
                                'Failed to delete treaty map:',
                                id,
                                error
                            )
                        }
                    }

                    // Delete non-proportional treaties
                    for (const id of deletedItems.nonProportionalTreaties) {
                        try {
                            await apiClient.post(
                                API_ENDPOINTS.REINSURANCE
                                    .DELETE_RI_NON_PRO_PROGRAM_TREATY_MAP,
                                {
                                    riprogramnonproportionaltreatyid:
                                        Number(id),
                                    companycode,
                                }
                            )
                        } catch (error) {
                            console.error(
                                'Failed to delete non-proportional treaty:',
                                id,
                                error
                            )
                        }
                    }
                }

                // Flatten cessionConfig.selectedTreatyTypes into cedingtypes for API
                // Build cedingtypes preserving the sequence from form data
                // IMPORTANT: Date Adjustment - fromeffectivedate is applied to both:
                // 1. riprogramcedingtypemap (ceding type mappings)
                // 2. riprogramtreatymap (treaty mappings)
                // This ensures date consistency across parent and child records
                const cedingtypes =
                    data.cessionConfig.selectedTreatyTypes.flatMap(
                        (treatyType, treatyTypeIndex) =>
                            treatyType.selectedTreaties.map(
                                (treaty, treatyIndex) => {
                                    console.log(
                                        'Processing treaty for save:',
                                        treaty.treatyCode,
                                        'sequence:',
                                        treaty.sequence,
                                        'commissionOverrides:',
                                        treaty.commissionOverrides
                                    )

                                    // Check if ID is a real server-assigned ID (not a temp local ID)
                                    const hasRealId =
                                        treaty.id &&
                                        !treaty.id.startsWith('temp-')

                                    // Check if treatyMapId is a real server-assigned ID
                                    const hasRealTreatyMapId =
                                        treaty.treatyMapId &&
                                        !treaty.treatyMapId.startsWith('temp-')

                                    // Preserve the sequence from form data, fallback to index+1 if not set
                                    const preservedSequence =
                                        treaty.sequence || treatyIndex + 1

                                    // Date Adjustment: Apply updated effective date to ceding type map and treaty map
                                    const effectiveDate =
                                        data.basicInfo.fromEffectiveDate

                                    return {
                                        riprogramcedingtypemapid: hasRealId
                                            ? Number(treaty.id)
                                            : 0,
                                        treatytype: treatyType.treatytypecode,
                                        cessionpercentage:
                                            treaty.cessionpercentage
                                                ? treaty.cessionpercentage / 100
                                                : undefined,
                                        maxcessionlimit: treaty.maxcessionlimit,
                                        retentionamount: treaty.retentionamount,
                                        surpluslinesize: treaty.surpluslinesize,
                                        nooflines: treaty.nooflines,
                                        surplustotalcapacity:
                                            treaty.surplustotalcapacity,
                                        sequence: preservedSequence,
                                        fromeffectivedate: effectiveDate, // Date Adjustment: riprogramcedingtypemap
                                        treatymap: {
                                            riprogramtreatymapid:
                                                hasRealTreatyMapId
                                                    ? Number(treaty.treatyMapId)
                                                    : 0,
                                            treatycode: treaty.treatyCode,
                                            fromeffectivedate: effectiveDate, // Date Adjustment: riprogramtreatymap
                                        },
                                    }
                                }
                            )
                    )

                console.log(
                    '[Date Adjustment] Applied effective date',
                    data.basicInfo.fromEffectiveDate,
                    'to',
                    cedingtypes.length,
                    'ceding type records and their treaty maps'
                )

                // Collect all commission overrides from all treaties (at program level)
                const commissionoverrides =
                    data.cessionConfig.selectedTreatyTypes.flatMap(
                        (treatyType) =>
                            treatyType.selectedTreaties.flatMap((treaty) =>
                                (treaty.commissionOverrides || []).map(
                                    (co: any) => {
                                        console.log(
                                            `[API SAVE] Treaty ${treaty.treatyCode} commissionOverride:`,
                                            co
                                        )

                                        const hasRealOverrideId =
                                            co.id && !co.id.startsWith('temp-')

                                        return {
                                            programricommissionoverrideid:
                                                hasRealOverrideId
                                                    ? Number(co.id)
                                                    : 0,
                                            treatycode: treaty.treatyCode, // Link to treaty
                                            reinsurercode: co.reinsurerCode,
                                            commissiontype: co.commissionType,
                                            fixedcommissionrate:
                                                co.fixedCommissionRate
                                                    ? co.fixedCommissionRate /
                                                      100
                                                    : undefined,
                                            isprofitcommission:
                                                co.isProfitCommission ?? false,
                                            isactive: true,
                                            // Commission setups (sliding scale / profit commission details)
                                            commissionsetups: (
                                                co.commissionSetups || []
                                            ).map((setup: any) => {
                                                const hasRealSetupId =
                                                    setup.id &&
                                                    !setup.id.startsWith(
                                                        'temp-'
                                                    )

                                                return {
                                                    programricommissionsetupid:
                                                        hasRealSetupId
                                                            ? Number(setup.id)
                                                            : 0,
                                                    setuptype: setup.setupType,
                                                    commissionrate:
                                                        setup.commissionRate
                                                            ? setup.commissionRate /
                                                              100
                                                            : undefined,
                                                    minpercentage:
                                                        setup.minPercentage
                                                            ? setup.minPercentage /
                                                              100
                                                            : undefined,
                                                    maxpercentage:
                                                        setup.maxPercentage
                                                            ? setup.maxPercentage /
                                                              100
                                                            : undefined,
                                                    slidingscalebasis:
                                                        setup.slidingScaleBasis,
                                                    isactive:
                                                        setup.isActive ?? true,
                                                }
                                            }),
                                        }
                                    }
                                )
                            )
                    )

                // Map form data to API format
                const apiData = {
                    riprogramsetupid: programId ? Number(programId) : 0,
                    programcode: data.basicInfo.programCode || undefined,
                    programname: data.basicInfo.programName,
                    lob: data.basicInfo.lob,
                    programtype: data.basicInfo.programType,
                    fromeffectivedate: data.basicInfo.fromEffectiveDate,
                    toeffectivedate:
                        data.basicInfo.toEffectiveDate || undefined,
                    fromuwdate: data.basicInfo.fromUwDate || undefined,
                    touwdate: data.basicInfo.toUwDate || undefined,
                    riproportionalgroupcode:
                        data.basicInfo.riGroupCode || undefined,
                    remarks: data.basicInfo.remarks || undefined,
                    status: 'ACTV',
                    approvalstatus: 'pending',
                    isactive: data.basicInfo.isActive,
                    cedingtypes,
                    commissionoverrides,
                    nonproportionaltreaties: data.nonProportionalTreaties.map(
                        (treaty) => {
                            const hasRealId =
                                treaty.id && !treaty.id.startsWith('temp-')

                            // Date Adjustment: Apply updated effective date to non-proportional treaties
                            const effectiveDate =
                                data.basicInfo.fromEffectiveDate

                            return {
                                riprogramnonproportionaltreatyid: hasRealId
                                    ? Number(treaty.id)
                                    : 0,
                                treatycode: treaty.treatyCode,
                                layernumber: treaty.layerNumber,
                                aggregatedeductible: treaty.aggregateDeductible,
                                aggregatelimit: treaty.aggregateLimit,
                                premiumtype: treaty.premiumType,
                                annualpremium: treaty.annualPremium,
                                minimumdepositpremium:
                                    treaty.minimumDepositPremium,
                                layerpremium: treaty.layerPremium,
                                rateonline: treaty.rateOnLine
                                    ? treaty.rateOnLine / 100
                                    : undefined,
                                noofreinstatement: treaty.noOfReinstatement,
                                freereinstatement: treaty.freeReinstatement,
                                reinstatementpremiumpercent:
                                    treaty.reinstatementPremiumPercent
                                        ? treaty.reinstatementPremiumPercent /
                                          100
                                        : undefined,
                                fromeffectivedate: effectiveDate, // Date Adjustment: riprogramnonproportionaltreaty
                            }
                        }
                    ),
                }

                console.log(
                    '[Date Adjustment] Applied effective date',
                    data.basicInfo.fromEffectiveDate,
                    'to',
                    data.nonProportionalTreaties.length,
                    'non-proportional treaty records'
                )
                console.log('[Date Adjustment Summary] Total records updated:')
                console.log(
                    '  - riprogramcedingtypemap:',
                    cedingtypes.length,
                    'records'
                )
                console.log(
                    '  - riprogramtreatymap:',
                    cedingtypes.length,
                    'records (nested within ceding types)'
                )
                console.log(
                    '  - riprogramnonproportionaltreaty:',
                    data.nonProportionalTreaties.length,
                    'records'
                )
                console.log(
                    'Final API data to save:',
                    JSON.stringify(apiData, null, 2)
                )

                const result = await programService.save(apiData)

                if (result.success) {
                    setIsAddModalOpen(false)
                    setIsEditModalOpen(false)
                    setSelectedProgramId(null)
                    refresh()
                } else {
                    alert(
                        t(
                            'reinsurance.pages.programs.saveError',
                            result.errors?.join(', ') ||
                                'Failed to save program'
                        )
                    )
                }
            } catch (error) {
                console.error('Failed to save program:', error)
                alert(
                    t(
                        'reinsurance.pages.programs.saveError',
                        'Failed to save program'
                    )
                )
            }
        },
        [refresh, t]
    )

    const totalPages = data.totalPages

    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title={t(
                    'reinsurance.pages.programs.title',
                    'Reinsurance Programs'
                )}
                subtitle={t(
                    'reinsurance.pages.programs.subtitle',
                    'Manage reinsurance programs with cession patterns and XL arrangements'
                )}
                icon={FolderKanban}
                actions={
                    <div className="relative">
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value)
                                setPage(1)
                            }}
                            placeholder={t(
                                'reinsurance.pages.programs.searchPlaceholder',
                                'Search programs...'
                            )}
                            className="w-56 pl-3 pr-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-1 focus:ring-primary-500 focus:border-primary-500 outline-hidden transition-all text-slate-900 dark:text-white placeholder-slate-400"
                        />
                    </div>
                }
                onAdd={handleAddProgram}
                addLabel={t('reinsurance.pages.programs.addNew', 'New Program')}
                onRefresh={refresh}
            />

            {/* Status Tabs */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700/50 rounded-lg p-1 w-fit mb-3">
                {tabs.map((tab) => {
                    const isActive = statusFilter === tab.id
                    const badgeColors: Record<string, string> = {
                        emerald: isActive
                            ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                            : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400',
                        amber: isActive
                            ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                            : 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400',
                        gray: isActive
                            ? 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                            : 'bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400',
                        slate: isActive
                            ? 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            : 'bg-slate-200 dark:bg-slate-600 text-slate-500 dark:text-slate-400',
                    }
                    const tabTextColors: Record<string, string> = {
                        emerald: isActive
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400',
                        amber: isActive
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400',
                        gray: isActive
                            ? 'text-gray-700 dark:text-gray-200'
                            : 'text-slate-500 dark:text-slate-400 hover:text-gray-600 dark:hover:text-gray-300',
                        slate: isActive
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300',
                    }
                    return (
                        <button
                            key={tab.id}
                            onClick={() => {
                                setStatusFilter(tab.id as ProgramStatusFilter)
                                setPage(1)
                            }}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                                isActive
                                    ? 'bg-white dark:bg-slate-800 shadow-sm'
                                    : ''
                            } ${tabTextColors[tab.color]}`}
                        >
                            {tab.label}
                            {tab.count !== undefined && (
                                <span
                                    className={`px-1.5 py-0.5 rounded-full text-xs font-medium leading-none ${badgeColors[tab.color]}`}
                                >
                                    {tab.count}
                                </span>
                            )}
                        </button>
                    )
                })}
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50">
                                {[
                                    'Program',
                                    'Period',
                                    'Program Group',
                                    'Layers',
                                    'Status',
                                    '',
                                ].map((h, i) => (
                                    <th
                                        key={i}
                                        className={`text-left px-3 py-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider ${i === 5 ? 'w-20' : ''}`}
                                    >
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-xs">
                            {isLoading ? (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-4 py-8 text-center"
                                    >
                                        <div className="flex items-center justify-center gap-2 text-slate-500 dark:text-slate-400 text-xs">
                                            <div className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                                            {t('common.loading', 'Loading...')}
                                        </div>
                                    </td>
                                </tr>
                            ) : data.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-4 py-8 text-center"
                                    >
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {t(
                                                'reinsurance.pages.programs.noData',
                                                'No reinsurance programs found'
                                            )}
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                data.data.map((item) => (
                                    <tr
                                        key={item.id}
                                        onClick={() => handleView(item)}
                                        className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer"
                                    >
                                        {/* Program */}
                                        <td className="px-3 py-1.5">
                                            <div className="font-medium text-slate-900 dark:text-white leading-tight">
                                                {item.programName}
                                            </div>
                                            <div className="text-slate-500 dark:text-slate-400 leading-tight">
                                                {item.programCode}
                                            </div>
                                        </td>
                                        {/* Period */}
                                        <td className="px-3 py-1.5">
                                            <div className="text-slate-900 dark:text-white leading-tight whitespace-nowrap">
                                                <span className="text-slate-500 dark:text-slate-400">
                                                    Effective:{' '}
                                                </span>
                                                {item.programPeriod
                                                    ?.effectiveFrom
                                                    ? formatProgramDate(
                                                          item.programPeriod
                                                              .effectiveFrom
                                                      )
                                                    : '—'}
                                                {item.programPeriod?.effectiveTo
                                                    ? ` – ${formatProgramDate(item.programPeriod.effectiveTo)}`
                                                    : ''}
                                            </div>
                                            {(item.fromUwDate ||
                                                item.toUwDate) && (
                                                <div className="text-slate-500 dark:text-slate-400 leading-tight whitespace-nowrap">
                                                    <span>UW: </span>
                                                    {item.fromUwDate
                                                        ? formatProgramDate(
                                                              item.fromUwDate
                                                          )
                                                        : '—'}
                                                    {item.toUwDate
                                                        ? ` – ${formatProgramDate(item.toUwDate)}`
                                                        : ''}
                                                </div>
                                            )}
                                        </td>
                                        {/* Program Group */}
                                        <td className="px-3 py-1.5 text-slate-900 dark:text-white">
                                            {item.riProportionalGroupCode
                                                ? riGroupNameMap.get(
                                                      item.riProportionalGroupCode
                                                  ) ||
                                                  item.riProportionalGroupCode
                                                : '—'}
                                        </td>
                                        {/* Treaties */}
                                        <td className="px-3 py-1.5">
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-semibold text-xs">
                                                {item.cessionPatterns?.length ||
                                                    0}{' '}
                                                Layers
                                            </span>
                                        </td>
                                        {/* Status */}
                                        <td className="px-3 py-1.5">
                                            <RiStatusBadge
                                                status={
                                                    STATUS_BADGE_MAP[
                                                        item.status
                                                    ] ?? item.status
                                                }
                                                label={getStatusLabel(
                                                    item.status
                                                )}
                                                size="sm"
                                            />
                                        </td>
                                        {/* Actions */}
                                        <td
                                            className="px-2 py-1.5"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <div className="flex items-center gap-1">
                                                <button
                                                    onClick={() =>
                                                        handleView(item)
                                                    }
                                                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                                                    title="View"
                                                >
                                                    <Eye className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    onClick={() =>
                                                        handleEdit(item)
                                                    }
                                                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                                                    title="Edit"
                                                >
                                                    <Edit className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    onClick={() =>
                                                        handleDelete(item)
                                                    }
                                                    className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                                                    title="Delete"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {!isLoading && data.data.length > 0 && (
                    <div className="flex items-center justify-between px-3 py-2 border-t border-slate-200 dark:border-slate-700">
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            {(page - 1) * pageSize + 1}–
                            {Math.min(page * pageSize, data.total)} of{' '}
                            {data.total} programs
                        </div>
                        <div className="flex items-center gap-1.5">
                            <button
                                onClick={() =>
                                    setPage((p) => Math.max(1, p - 1))
                                }
                                disabled={page === 1}
                                className="flex items-center gap-0.5 px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronLeft className="w-3 h-3" />
                                {t('common.previous', 'Previous')}
                            </button>
                            <button
                                onClick={() =>
                                    setPage((p) => Math.min(totalPages, p + 1))
                                }
                                disabled={page >= totalPages}
                                className="flex items-center gap-0.5 px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                {t('common.next', 'Next')}
                                <ChevronRight className="w-3 h-3" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <AddProgramModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                onSave={handleSaveProgram}
            />

            <AddProgramModal
                isOpen={isEditModalOpen}
                onClose={() => {
                    setIsEditModalOpen(false)
                    setSelectedProgramId(null)
                }}
                onSave={(data, programId, deletedItems) =>
                    handleSaveProgram(data, programId, deletedItems)
                }
                initialData={selectedProgramData}
                isEditMode={true}
                programId={selectedProgramId || undefined}
            />

            <ViewProgramModal
                isOpen={isViewModalOpen}
                onClose={() => setIsViewModalOpen(false)}
                formData={selectedProgramData}
                programName={selectedProgramData?.basicInfo?.programName}
                onEdit={() => {
                    setIsViewModalOpen(false)
                    setIsEditModalOpen(true)
                }}
            />
        </div>
    )
}

export default Programs
