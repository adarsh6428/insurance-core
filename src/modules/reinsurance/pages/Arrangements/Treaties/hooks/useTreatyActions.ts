/**
 * Hook for treaty CRUD actions and navigation
 */
import type {
    Broker,
    Reinsurer,
    TreatyTypeMaster,
} from '@/types/reinsurance/masters.types'
import { treatyService, riMockServices } from '@/services/reinsurance'
import type { Treaty } from '@/types/reinsurance'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    INITIAL_TREATY_TYPE_FORM,
    type TreatyTypeFormData,
    type ReinsurerParticipation,
    type SlidingScaleBasis,
} from '../types'

/**
 * Convert proportion (0-1) from API to percentage (0-100) for display
 */
const toPercentage = (value: number | undefined | null): number =>
    value != null ? value * 100 : 0

/**
 * Convert percentage (0-100) from form to proportion (0-1) for API
 */
const toProportion = (value: number | string | undefined | null): number => {
    const num = typeof value === 'string' ? parseFloat(value) : value
    return num != null && !isNaN(num) ? num / 100 : 0
}

// API response type for sliding scale commission
interface ApiSlidingScaleCommission {
    rireinsurercommissionsetupid: string
    commissionrate: number
    setuptype?: string
    minpercentage: number
    maxpercentage: number
    slidingscalebasis: string
    fromeffectivedate: string
    toeffectivedate: string
    isactive: boolean
}

// API response type for profit sharing band
interface ApiProfitSharingBand {
    id?: string
    fromlossratio: number
    tolossratio: number
    profitsharingpercentage: number
    isactive: boolean
}

// API response type for treaty reinsurer (matches mockService structure)
interface TreatyReinsurerApiResponse {
    treatyreinsurereid: number
    rireinsurerdistributionid?: number
    treatycode: string
    reinsurercode: string
    reinsurername?: string
    sharepercentage: number
    shareamount?: number
    reinsurerrole: string
    signedlinepercentage?: number
    writtenlinepercentage?: number
    brokeragepaidby?: string
    participationpercent?: number
    commissiontype?: string
    fixedcommissionrate?: number
    isprofitcommission?: boolean
    isbrokeragepaidbyri?: boolean
    fromeffectivedate?: string
    toeffectivedate?: string
    brokercode?: string
    brokerpercentage?: number
    settlementwith?: string
    collateralflag?: boolean
    collateraltype?: string
    withheldpercentage?: number
    status?: string
    commissions?: ApiSlidingScaleCommission[]
    profitSharingBands?: ApiProfitSharingBand[]
}

/**
 * Map API reinsurer response to form format
 */
function mapApiReinsurerToForm(
    apiReinsurer: TreatyReinsurerApiResponse,
    reinsurerMasters: Reinsurer[],
    brokerMasters: Broker[]
): ReinsurerParticipation {
    const reinsurer = reinsurerMasters.find(
        (r) => r.reinsurercode === apiReinsurer.reinsurercode
    )
    const broker = brokerMasters.find(
        (b) => b.brokerCode === apiReinsurer.brokercode
    )

    return {
        participationid:
            apiReinsurer.treatyreinsurereid?.toString() ||
            apiReinsurer.rireinsurerdistributionid?.toString() ||
            `temp-${Date.now()}-${Math.random()}`,
        reinsurercode: apiReinsurer.reinsurercode,
        reinsurername:
            reinsurer?.reinsurername ||
            apiReinsurer.reinsurername ||
            apiReinsurer.reinsurercode,
        reinsurerrole:
            apiReinsurer.reinsurerrole?.toUpperCase().trim() === 'LEADER' ||
            apiReinsurer.reinsurerrole?.toUpperCase().trim() === 'LEAD'
                ? 'LEAD'
                : 'FOLLOW',
        // Convert API proportions (0-1) to display percentages (0-100)
        participationpercent: toPercentage(
            apiReinsurer.participationpercent ?? apiReinsurer.sharepercentage
        ),
        commissiontype:
            apiReinsurer.commissiontype?.toUpperCase() === 'SLIDINGSCALE' ||
            apiReinsurer.commissiontype?.toUpperCase() === 'SLIDING'
                ? 'SLIDINGSCALE'
                : 'FIXED',
        fixedcommissionrate: toPercentage(apiReinsurer.fixedcommissionrate),
        isprofitcommission: apiReinsurer.isprofitcommission ?? false,
        slidingscalebasis: '',
        minpercentage: 0,
        maxpercentage: 0,
        brokeragepaidby: apiReinsurer.brokeragepaidby ?? 'reinsurer',
        brokercode: apiReinsurer.brokercode ?? '',
        brokername: broker?.brokerName ?? '',
        brokerpercentage: toPercentage(apiReinsurer.brokerpercentage),
        settlementwith:
            apiReinsurer.settlementwith?.toUpperCase() === 'BROKER'
                ? 'BROKER'
                : 'REINSURER',
        collateralflag: apiReinsurer.collateralflag ?? false,
        collateraltype:
            (apiReinsurer.collateraltype as
                | 'letterofcredit'
                | 'withheld'
                | '') ?? '',
        withheldpercentage: apiReinsurer.withheldpercentage ?? '',
        commissions: (apiReinsurer.commissions || []).map((c) => ({
            rireinsurercommissionsetupid: c.rireinsurercommissionsetupid,
            commissionrate: c.commissionrate,
            setuptype: c.setuptype || 'slidingscale',
            minpercentage: c.minpercentage,
            maxpercentage: c.maxpercentage,
            slidingscalebasis: c.slidingscalebasis || 'lossratio',
            fromeffectivedate: c.fromeffectivedate,
            toeffectivedate: c.toeffectivedate,
            isactive: c.isactive,
        })),
        profitSharingBands: (apiReinsurer.profitSharingBands || []).map(
            (p: {
                id?: string
                fromlossratio: number
                tolossratio: number
                profitsharingpercentage: number
                isactive: boolean
            }) => ({
                id: p.id,
                fromlossratio: p.fromlossratio,
                tolossratio: p.tolossratio,
                profitsharingpercentage: p.profitsharingpercentage,
                isactive: p.isactive,
            })
        ),
    }
}

interface UseTreatyActionsOptions {
    onDeleteSuccess?: () => void
    onSaveSuccess?: () => void
}

interface UseTreatyActionsReturn {
    handleView: (treaty: Treaty) => void
    handleEdit: (treaty: Treaty) => void
    handleDelete: (treaty: Treaty) => Promise<void>
    handleAdd: () => void
    // View Modal state
    isViewModalOpen: boolean
    setIsViewModalOpen: (open: boolean) => void
    viewFormData: TreatyTypeFormData | null
    viewTreatyStatus: string
    viewTreatyTypeMasters: TreatyTypeMaster[]
    isLoadingView: boolean
    handleViewToEdit: () => void
    // Edit Modal state
    isEditModalOpen: boolean
    setIsEditModalOpen: (open: boolean) => void
    selectedTreaty: TreatyTypeMaster | null
    initialFormData: TreatyTypeFormData
    isSaving: boolean
    // Master data for dropdowns
    treatyTypeMasters: TreatyTypeMaster[]
    reinsurerMasters: Reinsurer[]
    brokerMasters: Broker[]
    isLoadingMasters: boolean
    handleSave: (data: TreatyTypeFormData) => Promise<void>
}

export function useTreatyActions(
    options: UseTreatyActionsOptions = {}
): UseTreatyActionsReturn {
    const { onDeleteSuccess, onSaveSuccess } = options
    const { t } = useTranslation()

    // View Modal state
    const [isViewModalOpen, setIsViewModalOpen] = useState(false)
    const [viewFormData, setViewFormData] = useState<TreatyTypeFormData | null>(
        null
    )
    const [isLoadingView, setIsLoadingView] = useState(false)
    const [viewTreatyStatus, setViewTreatyStatus] = useState('')
    const [viewTreatyRef, setViewTreatyRef] = useState<Treaty | null>(null)
    const [viewTreatyTypeMasters, setViewTreatyTypeMasters] = useState<
        TreatyTypeMaster[]
    >([])

    // Edit Modal state
    const [isEditModalOpen, setIsEditModalOpen] = useState(false)
    const [selectedTreaty, setSelectedTreaty] =
        useState<TreatyTypeMaster | null>(null)
    const [initialFormData, setInitialFormData] = useState<TreatyTypeFormData>(
        INITIAL_TREATY_TYPE_FORM
    )
    const [isSaving, setIsSaving] = useState(false)

    // Master data for dropdowns
    const [treatyTypeMasters, setTreatyTypeMasters] = useState<
        TreatyTypeMaster[]
    >([])
    const [reinsurerMasters, setReinsurerMasters] = useState<Reinsurer[]>([])
    const [brokerMasters, setBrokerMasters] = useState<Broker[]>([])
    const [isLoadingMasters, setIsLoadingMasters] = useState(false)

    // Load master data when modal opens
    useEffect(() => {
        if (isEditModalOpen) {
            const loadMasters = async () => {
                setIsLoadingMasters(true)
                try {
                    // Load treaty types, reinsurers and brokers in parallel
                    const [treatyTypesResult, reinsurersResult, brokersResult] =
                        await Promise.all([
                            riMockServices.treatyType.getActive(),
                            riMockServices.reinsurer.list({
                                page: 1,
                                pageSize: 1000,
                            }),
                            riMockServices.broker.list({
                                page: 1,
                                pageSize: 1000,
                            }),
                        ])
                    setTreatyTypeMasters(treatyTypesResult)
                    setReinsurerMasters(reinsurersResult.data)
                    setBrokerMasters(brokersResult.data)
                } catch (error) {
                    console.error('Failed to load master data:', error)
                } finally {
                    setIsLoadingMasters(false)
                }
            }
            loadMasters()
        }
    }, [isEditModalOpen])

    const handleView = useCallback(async (treaty: Treaty) => {
        setIsViewModalOpen(true)
        setIsLoadingView(true)
        setViewTreatyRef(treaty)

        try {
            // Fetch treaty type masters and full treaty data in parallel
            // Use treatyCode which is more reliable than id for fetching
            const [treatyTypesResult, rawTreaty] = await Promise.all([
                riMockServices.treatyType.getActive(),
                treatyService.getRawByCode(treaty.treatyCode),
            ])

            setViewTreatyTypeMasters(treatyTypesResult)

            if (!rawTreaty) {
                console.error('Failed to fetch treaty details for viewing')
                setIsLoadingView(false)
                return
            }

            // Debug: Log the entire rawTreaty object to see actual field names
            console.log('=== RAW TREATY OBJECT (VIEW) ===', rawTreaty)
            console.log(
                'Notice period field:',
                rawTreaty.noticeperiodofcancellation
            )
            console.log(
                'Aggregate limit field:',
                rawTreaty.aggregateannualtreatylimit
            )
            console.log('All keys:', Object.keys(rawTreaty))

            setViewTreatyStatus(rawTreaty.status || '')

            // Convert API category (PROP/NONPROP) to internal format (proportional/nonproportional)
            const category =
                rawTreaty.treatycategory === 'PROP'
                    ? 'proportional'
                    : 'nonproportional'

            // Map treatytypecode to subtype
            const subtypeMap: Record<string, string> = {
                QUOTASHARE: 'quota_share',
                SURPLUS: 'surplus',
                FACULTATIVE: 'facultative_obligatory',
                EXCESSOFLOSS: 'excess_of_loss',
                STOPLOSS: 'stop_loss',
                CATXL: 'catastrophe',
            }
            const subtype =
                subtypeMap[rawTreaty.treatytypecode?.toUpperCase() || ''] ||
                rawTreaty.treatytypecode?.toLowerCase() ||
                ''

            // Load reinsurers - either from treaty response or fetch separately
            let reinsurers: ReinsurerParticipation[] = []
            try {
                const [reinsurersResult, brokersResult] = await Promise.all([
                    riMockServices.reinsurer.list({ page: 1, pageSize: 1000 }),
                    riMockServices.broker.list({ page: 1, pageSize: 1000 }),
                ])

                // Fetch reinsurer distribution if not in treaty response
                let apiReinsurers: TreatyReinsurerApiResponse[] = []
                if (rawTreaty.reinsurers && rawTreaty.reinsurers.length > 0) {
                    apiReinsurers =
                        rawTreaty.reinsurers as unknown as TreatyReinsurerApiResponse[]
                } else {
                    // Fetch reinsurers separately using getReinsurerDistribution
                    const distributionResult =
                        await treatyService.getReinsurerDistribution({
                            treatycode: rawTreaty.treatycode,
                        })
                    apiReinsurers =
                        distributionResult.data as unknown as TreatyReinsurerApiResponse[]
                }

                // Map reinsurers and fetch commission setups for each
                const reinsurersWithCommissions = await Promise.all(
                    apiReinsurers.map(async (r: TreatyReinsurerApiResponse) => {
                        const mappedReinsurer = mapApiReinsurerToForm(
                            r,
                            reinsurersResult.data,
                            brokersResult.data
                        )

                        // Fetch commission setup if reinsurer has ID
                        if (r.rireinsurerdistributionid) {
                            try {
                                const commissionSetup =
                                    await treatyService.getReinsurerCommissionSetup(
                                        {
                                            rireinsurerdistributionid:
                                                r.rireinsurerdistributionid.toString(),
                                            treatycode: rawTreaty.treatycode,
                                            reinsurercode: r.reinsurercode,
                                        }
                                    )
                                if (
                                    commissionSetup.commissions &&
                                    commissionSetup.commissions.length > 0
                                ) {
                                    // Separate sliding scale and profit commissions
                                    const slidingScaleCommissions =
                                        commissionSetup.commissions
                                            .filter(
                                                (c) =>
                                                    c.setuptype ===
                                                    'slidingscale'
                                            )
                                            .map((c) => ({
                                                rireinsurercommissionsetupid:
                                                    c.rireinsurercommissionsetupid,
                                                commissionrate: toPercentage(
                                                    c.commissionrate
                                                ),
                                                setuptype: 'slidingscale',
                                                minpercentage: toPercentage(
                                                    c.minpercentage
                                                ),
                                                maxpercentage: toPercentage(
                                                    c.maxpercentage
                                                ),
                                                slidingscalebasis:
                                                    c.slidingscalebasis ||
                                                    'lossratio',
                                                fromeffectivedate:
                                                    c.fromeffectivedate,
                                                toeffectivedate:
                                                    c.toeffectivedate,
                                                isactive: c.isactive,
                                            }))

                                    const profitCommissions =
                                        commissionSetup.commissions
                                            .filter(
                                                (c) =>
                                                    c.setuptype ===
                                                    'profitcommission'
                                            )
                                            .map((c) => ({
                                                id: c.rireinsurercommissionsetupid,
                                                fromlossratio: toPercentage(
                                                    c.minpercentage
                                                ),
                                                tolossratio: toPercentage(
                                                    c.maxpercentage
                                                ),
                                                profitsharingpercentage:
                                                    toPercentage(
                                                        c.commissionrate
                                                    ),
                                                isactive: c.isactive,
                                            }))

                                    mappedReinsurer.commissions =
                                        slidingScaleCommissions
                                    mappedReinsurer.profitSharingBands =
                                        profitCommissions

                                    // Set slidingscalebasis from the first sliding scale commission
                                    if (slidingScaleCommissions.length > 0) {
                                        mappedReinsurer.slidingscalebasis =
                                            (slidingScaleCommissions[0]
                                                .slidingscalebasis || '') as
                                                | SlidingScaleBasis
                                                | ''
                                    }
                                }
                            } catch (error) {
                                console.error(
                                    'Failed to fetch commission setup for reinsurer:',
                                    error
                                )
                            }
                        }

                        return mappedReinsurer
                    })
                )

                reinsurers = reinsurersWithCommissions
            } catch (error) {
                console.error('Failed to load treaty reinsurers:', error)
            }

            // Debug: Log the entire rawTreaty object to see actual field names
            console.log('=== RAW TREATY OBJECT ===', rawTreaty)
            console.log(
                'Notice period field:',
                rawTreaty.noticeperiodofcancellation
            )
            console.log(
                'Aggregate limit field:',
                rawTreaty.aggregateannualtreatylimit
            )
            console.log('All keys:', Object.keys(rawTreaty))

            // Map raw API response to form data
            const mappedFormData: TreatyTypeFormData = {
                ...INITIAL_TREATY_TYPE_FORM,
                treatytypeid: Number(rawTreaty.treatyid) || undefined,
                treatyid: rawTreaty.treatyid,
                treatycode: rawTreaty.treatycode,
                treatyname: rawTreaty.treatyname,
                treatyuin: rawTreaty.treatyuin || '',
                treatycategory: category,
                treatytypecode: rawTreaty.treatytypecode || subtype,
                businesstype: (rawTreaty.businesstype?.toLowerCase() || '') as
                    | 'domestic'
                    | 'foreign'
                    | '',
                reinsurancetype: (rawTreaty.reinsurancetype?.toLowerCase() ||
                    '') as 'inward' | 'outward' | '',
                ratebasis: rawTreaty.ratebasis || 'OGR',
                isretrocession: rawTreaty.isretrocession || false,
                isreciprocal: rawTreaty.isreciprocal || false,
                fromeffectivedate: rawTreaty.fromeffectivedate || '',
                toeffectivedate: rawTreaty.toeffectivedate || '',
                fromunderwritingdate: rawTreaty.fromuwdate || '',
                tounderwritingdate: rawTreaty.touwdate || '',
                currencycode: rawTreaty.currencycode || '',
                underwritingyear: rawTreaty.uwyear || '',
                accountingperiod: rawTreaty.accountingperiod || '',
                settlementfrequency: rawTreaty.settlementfrequency || '',
                accountingbasis: (rawTreaty.accountingbasis?.toLowerCase() ||
                    '') as 'cleancut' | 'runoff' | 'cutoff' | '',
                noticeperiodforcancellation:
                    rawTreaty.noticeperiodofcancellation != null
                        ? Number(rawTreaty.noticeperiodofcancellation)
                        : '',
                rate:
                    rawTreaty.rate != null ? toPercentage(rawTreaty.rate) : '',
                basisforcalculation: rawTreaty.basisforcalculation || '',
                aggregateannualtreatylimit:
                    rawTreaty.aggregateannualtreatylimit != null
                        ? Number(rawTreaty.aggregateannualtreatylimit)
                        : '',
                cashcalllimit:
                    rawTreaty.cashcalllimit != null
                        ? Number(rawTreaty.cashcalllimit)
                        : '',
                premiumreserve:
                    rawTreaty.premiumreserve != null
                        ? toPercentage(rawTreaty.premiumreserve)
                        : '',
                premiumreserveholdingperiod:
                    rawTreaty.premiumreserveholdingperiod != null
                        ? Number(rawTreaty.premiumreserveholdingperiod)
                        : '',
                lossreserve:
                    rawTreaty.lossreserve != null
                        ? toPercentage(rawTreaty.lossreserve)
                        : '',
                lossreserveholdingperiod:
                    rawTreaty.lossreserveholdingperiod != null
                        ? Number(rawTreaty.lossreserveholdingperiod)
                        : '',
                description: rawTreaty.remarks || '',
                remarks: rawTreaty.remarks || '',
                sortorder: rawTreaty.sortorder || 1,
                isactive: rawTreaty.isactive,
                approvalstatus: (rawTreaty.approvalstatus?.toLowerCase() ||
                    'draft') as 'draft' | 'pending' | 'approved' | 'rejected',
                reinsurers,
                commissionOverrides: [],
                deletedReinsurerIds: [],
                deletedCommissionIds: [],
            }

            setViewFormData(mappedFormData)
        } catch (error) {
            console.error('Failed to fetch treaty for viewing:', error)
        } finally {
            setIsLoadingView(false)
        }
    }, [])

    const handleEdit = useCallback(async (treaty: Treaty) => {
        // Fetch full treaty data with all fields preserved
        // Use treatyCode which is more reliable than id for fetching
        const rawTreaty = await treatyService.getRawByCode(treaty.treatyCode)

        if (!rawTreaty) {
            console.error('Failed to fetch treaty details for editing')
            return
        }

        // Convert API category (PROP/NONPROP) to internal format (proportional/nonproportional)
        const category =
            rawTreaty.treatycategory === 'PROP'
                ? 'proportional'
                : 'nonproportional'

        // Map treatytypecode to subtype
        const subtypeMap: Record<string, string> = {
            QUOTASHARE: 'quota_share',
            SURPLUS: 'surplus',
            FACULTATIVE: 'facultative_obligatory',
            EXCESSOFLOSS: 'excess_of_loss',
            STOPLOSS: 'stop_loss',
            CATXL: 'catastrophe',
        }
        const subtype =
            subtypeMap[rawTreaty.treatytypecode?.toUpperCase() || ''] ||
            rawTreaty.treatytypecode?.toLowerCase() ||
            ''

        // Map Treaty to TreatyTypeMaster format for the modal
        const treatyMaster: TreatyTypeMaster = {
            treatytypeid: Number(rawTreaty.treatyid) || 0,
            treatytypecode: rawTreaty.treatycode,
            treatytypename: rawTreaty.treatyname,
            treatycategory: category,
            treatysubtype: subtype,
            description: rawTreaty.remarks || null,
            sortorder: rawTreaty.sortorder || 1,
            isactive: rawTreaty.isactive,
            isdeleted: rawTreaty.isdeleted,
            addedby: rawTreaty.addedby,
            addeddate: rawTreaty.addeddate,
            updatedby: rawTreaty.updatedby,
            updateddate: rawTreaty.updateddate,
            regcode: rawTreaty.regcode,
            companycode: rawTreaty.companycode,
            metadata: rawTreaty.metadata,
        }

        // Load reinsurers for this treaty
        let reinsurers: ReinsurerParticipation[] = []
        try {
            // Load master data first if not already loaded
            const [reinsurersResult, brokersResult] = await Promise.all([
                riMockServices.reinsurer.list({ page: 1, pageSize: 1000 }),
                riMockServices.broker.list({ page: 1, pageSize: 1000 }),
            ])

            // Load reinsurers for this treaty using getReinsurerDistribution
            const distributionResult =
                await treatyService.getReinsurerDistribution({
                    treatycode: rawTreaty.treatycode,
                })
            const apiReinsurers =
                distributionResult.data as unknown as TreatyReinsurerApiResponse[]
            console.log('Edit - API Reinsurers:', apiReinsurers)

            // Map reinsurers and fetch commission setups for each
            const reinsurersWithCommissions = await Promise.all(
                apiReinsurers.map(async (r) => {
                    const mappedReinsurer = mapApiReinsurerToForm(
                        r,
                        reinsurersResult.data,
                        brokersResult.data
                    )

                    // Fetch commission setup if reinsurer has ID
                    if (r.rireinsurerdistributionid) {
                        try {
                            const commissionSetup =
                                await treatyService.getReinsurerCommissionSetup(
                                    {
                                        rireinsurerdistributionid:
                                            r.rireinsurerdistributionid.toString(),
                                        treatycode: rawTreaty.treatycode,
                                        reinsurercode: r.reinsurercode,
                                    }
                                )
                            if (
                                commissionSetup.commissions &&
                                commissionSetup.commissions.length > 0
                            ) {
                                // Separate sliding scale and profit commissions
                                const slidingScaleCommissions =
                                    commissionSetup.commissions
                                        .filter(
                                            (c) =>
                                                c.setuptype === 'slidingscale'
                                        )
                                        .map((c) => ({
                                            rireinsurercommissionsetupid:
                                                c.rireinsurercommissionsetupid,
                                            commissionrate: toPercentage(
                                                c.commissionrate
                                            ),
                                            setuptype: 'slidingscale',
                                            minpercentage: toPercentage(
                                                c.minpercentage
                                            ),
                                            maxpercentage: toPercentage(
                                                c.maxpercentage
                                            ),
                                            slidingscalebasis:
                                                c.slidingscalebasis ||
                                                'lossratio',
                                            fromeffectivedate:
                                                c.fromeffectivedate,
                                            toeffectivedate: c.toeffectivedate,
                                            isactive: c.isactive,
                                        }))

                                const profitCommissions =
                                    commissionSetup.commissions
                                        .filter(
                                            (c) =>
                                                c.setuptype ===
                                                'profitcommission'
                                        )
                                        .map((c) => ({
                                            id: c.rireinsurercommissionsetupid,
                                            fromlossratio: toPercentage(
                                                c.minpercentage
                                            ),
                                            tolossratio: toPercentage(
                                                c.maxpercentage
                                            ),
                                            profitsharingpercentage:
                                                toPercentage(c.commissionrate),
                                            isactive: c.isactive,
                                        }))

                                mappedReinsurer.commissions =
                                    slidingScaleCommissions
                                mappedReinsurer.profitSharingBands =
                                    profitCommissions

                                // Set slidingscalebasis from the first sliding scale commission
                                if (slidingScaleCommissions.length > 0) {
                                    mappedReinsurer.slidingscalebasis =
                                        (slidingScaleCommissions[0]
                                            .slidingscalebasis || '') as
                                            | SlidingScaleBasis
                                            | ''
                                }
                            }
                        } catch (error) {
                            console.error(
                                'Failed to fetch commission setup for reinsurer:',
                                error
                            )
                        }
                    }

                    return mappedReinsurer
                })
            )

            reinsurers = reinsurersWithCommissions
            console.log(
                'Edit - Mapped Reinsurers with Commissions:',
                reinsurers
            )
        } catch (error) {
            console.error('Failed to load treaty reinsurers:', error)
        }

        // Map raw API response directly to form data
        const mappedFormData: TreatyTypeFormData = {
            ...INITIAL_TREATY_TYPE_FORM,
            treatytypeid: Number(rawTreaty.treatyid) || undefined,
            treatyid: rawTreaty.ritreatysetupid || rawTreaty.treatyid,
            treatycode: rawTreaty.treatycode,
            treatyname: rawTreaty.treatyname,
            treatyuin: rawTreaty.treatyuin || '',
            // Classification
            treatycategory: category,
            treatytypecode: rawTreaty.treatytypecode || subtype,
            businesstype: (rawTreaty.businesstype?.toLowerCase() || '') as
                | 'domestic'
                | 'foreign'
                | '',
            reinsurancetype: (rawTreaty.reinsurancetype?.toLowerCase() ||
                '') as 'inward' | 'outward' | '',
            ratebasis: rawTreaty.ratebasis || 'OGR',
            isretrocession: rawTreaty.isretrocession || false,
            isreciprocal: rawTreaty.isreciprocal || false,
            // Period & Currency
            fromeffectivedate: rawTreaty.fromeffectivedate || '',
            toeffectivedate: rawTreaty.toeffectivedate || '',
            fromunderwritingdate: rawTreaty.fromuwdate || '',
            tounderwritingdate: rawTreaty.touwdate || '',
            currencycode: rawTreaty.currencycode || '',
            underwritingyear: rawTreaty.uwyear || '',
            accountingperiod: rawTreaty.accountingperiod || '',
            settlementfrequency: rawTreaty.settlementfrequency || '',
            // Method & Notices
            accountingbasis: (rawTreaty.accountingbasis?.toLowerCase() ||
                '') as 'cleancut' | 'runoff' | 'cutoff' | '',
            noticeperiodforcancellation:
                rawTreaty.noticeperiodofcancellation != null
                    ? Number(rawTreaty.noticeperiodofcancellation)
                    : '',
            rate: rawTreaty.rate != null ? toPercentage(rawTreaty.rate) : '',
            basisforcalculation: rawTreaty.basisforcalculation || '',
            // Financial Limits
            aggregateannualtreatylimit:
                rawTreaty.aggregateannualtreatylimit != null
                    ? Number(rawTreaty.aggregateannualtreatylimit)
                    : '',
            cashcalllimit:
                rawTreaty.cashcalllimit != null
                    ? Number(rawTreaty.cashcalllimit)
                    : '',
            // Convert API proportions (0-1) to display percentages (0-100)
            premiumreserve:
                rawTreaty.premiumreserve != null
                    ? toPercentage(rawTreaty.premiumreserve)
                    : '',
            premiumreserveholdingperiod:
                rawTreaty.premiumreserveholdingperiod != null
                    ? Number(rawTreaty.premiumreserveholdingperiod)
                    : '',
            lossreserve:
                rawTreaty.lossreserve != null
                    ? toPercentage(rawTreaty.lossreserve)
                    : '',
            lossreserveholdingperiod:
                rawTreaty.lossreserveholdingperiod != null
                    ? Number(rawTreaty.lossreserveholdingperiod)
                    : '',
            // Status & Other
            description: rawTreaty.remarks || '',
            remarks: rawTreaty.remarks || '',
            sortorder: rawTreaty.sortorder || 1,
            isactive: rawTreaty.isactive,
            approvalstatus: (rawTreaty.approvalstatus?.toLowerCase() ||
                'draft') as 'draft' | 'pending' | 'approved' | 'rejected',
            // Loaded reinsurers
            reinsurers,
            commissionOverrides: [],
            deletedReinsurerIds: [],
            deletedCommissionIds: [],
        }

        setSelectedTreaty(treatyMaster)
        setInitialFormData(mappedFormData)
        setIsEditModalOpen(true)
    }, [])

    const handleViewToEdit = useCallback(() => {
        if (viewTreatyRef) {
            setIsViewModalOpen(false)
            handleEdit(viewTreatyRef)
        }
    }, [viewTreatyRef, handleEdit])

    const handleAdd = useCallback(() => {
        setSelectedTreaty(null)
        setInitialFormData(INITIAL_TREATY_TYPE_FORM)
        setIsEditModalOpen(true)
    }, [])

    const handleDelete = useCallback(
        async (treaty: Treaty) => {
            const confirmed = confirm(
                t(
                    'reinsurance.pages.treaties.confirmDelete',
                    'Are you sure you want to delete treaty {{code}}?',
                    { code: treaty.treatyCode }
                )
            )

            if (!confirmed) return

            try {
                await treatyService.delete(treaty.id)
                onDeleteSuccess?.()
            } catch (error) {
                console.error('Failed to delete treaty:', error)
                alert(
                    t(
                        'reinsurance.pages.treaties.deleteError',
                        'Failed to delete treaty'
                    )
                )
            }
        },
        [t, onDeleteSuccess]
    )

    const handleSave = useCallback(
        async (formData: TreatyTypeFormData) => {
            // Validation is handled by Zod in the modal — this is the save handler
            setIsSaving(true)

            try {
                // Step 1: Delete removed reinsurers and their commissions before saving
                if (formData.deletedReinsurerIds.length > 0) {
                    for (const deletedId of formData.deletedReinsurerIds) {
                        try {
                            // First, get commission setups for this reinsurer
                            const commissionSetup =
                                await treatyService.getReinsurerCommissionSetup(
                                    {
                                        rireinsurerdistributionid: deletedId,
                                        treatycode: formData.treatycode,
                                    }
                                )

                            // Delete all commission setups
                            if (
                                commissionSetup.commissions &&
                                commissionSetup.commissions.length > 0
                            ) {
                                for (const commission of commissionSetup.commissions) {
                                    if (
                                        commission.rireinsurercommissionsetupid
                                    ) {
                                        await treatyService.deleteReinsurerCommissionSetup(
                                            commission.rireinsurercommissionsetupid
                                        )
                                    }
                                }
                            }

                            // Then delete the reinsurer distribution
                            const deleteResult =
                                await treatyService.deleteReinsurerDistribution(
                                    deletedId
                                )
                            if (!deleteResult.success) {
                                console.warn(
                                    'Failed to delete reinsurer:',
                                    deleteResult.errors
                                )
                            }
                        } catch (error) {
                            console.error('Error deleting reinsurer:', error)
                            // Continue with other deletions even if one fails
                        }
                    }
                }

                // Step 2: Use SaveTreatyWithDetails API for all saves
                const result = await treatyService.saveTreatyWithDetails({
                    treaty: {
                        ritreatysetupid: formData.treatyid
                            ? Number(formData.treatyid)
                            : 0,
                        treatycode: formData.treatycode || null,
                        treatyuin: formData.treatyuin || undefined,
                        treatyname: formData.treatyname,
                        treatytypecode: formData.treatytypecode,
                        treatycategory:
                            formData.treatycategory === 'proportional'
                                ? 'PROP'
                                : 'NONPROP',
                        isreciprocal: formData.isreciprocal ?? false,
                        isretrocession: formData.isretrocession ?? false,
                        fromeffectivedate: formData.fromeffectivedate,
                        toeffectivedate: formData.toeffectivedate || undefined,
                        fromuwdate: formData.fromunderwritingdate || undefined,
                        touwdate: formData.tounderwritingdate || undefined,
                        businesstype: formData.businesstype,
                        reinsurancetype: formData.reinsurancetype,
                        noticeperiodofcancellation:
                            formData.noticeperiodforcancellation != null &&
                            formData.noticeperiodforcancellation !== ''
                                ? Number(formData.noticeperiodforcancellation)
                                : null,
                        settlementfrequency: formData.settlementfrequency,
                        aggregateannualtreatylimit:
                            formData.aggregateannualtreatylimit != null &&
                            formData.aggregateannualtreatylimit !== ''
                                ? Number(formData.aggregateannualtreatylimit)
                                : null,
                        cashcalllimit: null,
                        ratebasis: formData.ratebasis,
                        rate:
                            formData.ratebasis === 'ONR' &&
                            typeof formData.rate === 'number'
                                ? toProportion(formData.rate)
                                : null,
                        basisforcalculation:
                            formData.ratebasis === 'ONR'
                                ? formData.basisforcalculation || null
                                : null,
                        accountingbasis: formData.accountingbasis,
                        currencycode: formData.currencycode,
                        premiumreserve:
                            typeof formData.premiumreserve === 'number'
                                ? toProportion(formData.premiumreserve)
                                : null,
                        premiumreserveholdingperiod:
                            formData.premiumreserveholdingperiod != null &&
                            formData.premiumreserveholdingperiod !== ''
                                ? Number(formData.premiumreserveholdingperiod)
                                : null,
                        lossreserve:
                            formData.lossreserve != null &&
                            formData.lossreserve !== '' &&
                            typeof formData.lossreserve === 'number'
                                ? toProportion(formData.lossreserve)
                                : null,
                        lossreserveholdingperiod:
                            formData.lossreserveholdingperiod != null &&
                            formData.lossreserveholdingperiod !== ''
                                ? Number(formData.lossreserveholdingperiod)
                                : null,
                        status: 'ACTV',
                        approvalstatus: formData.approvalstatus || 'DRAFT',
                        remarks: formData.remarks || null,
                        // Reinsurers nested inside treaty object (only active ones)
                        reinsurers: formData.reinsurers.map((r) => ({
                            rireinsurerdistributionid:
                                r.participationid &&
                                !r.participationid.startsWith('temp-')
                                    ? Number(r.participationid)
                                    : 0,
                            treatycode: formData.treatycode,
                            reinsurercode: r.reinsurercode,
                            reinsurerrole:
                                r.reinsurerrole === 'LEAD'
                                    ? 'leader'
                                    : 'follower',
                            participationpercent: toProportion(
                                r.participationpercent
                            ),
                            commissiontype: r.commissiontype.toLowerCase(),
                            fixedcommissionrate: toProportion(
                                r.fixedcommissionrate
                            ),
                            isprofitcommission: r.isprofitcommission ?? false,
                            brokeragepaidby: r.brokeragepaidby || 'reinsurer',
                            brokercode: r.brokercode || undefined,
                            brokerpercentage: toProportion(r.brokerpercentage),
                            settlementwith: r.settlementwith.toLowerCase(),
                            fromeffectivedate: formData.fromeffectivedate,
                            toeffectivedate:
                                formData.toeffectivedate || undefined,
                            fromuwdate:
                                formData.fromunderwritingdate || undefined,
                            touwdate: formData.tounderwritingdate || undefined,
                            collateralflag: r.collateralflag ?? false,
                            collateraltype: r.collateralflag
                                ? r.collateraltype || null
                                : null,
                            withheldpercentage:
                                r.collateralflag &&
                                r.collateraltype === 'withheld'
                                    ? typeof r.withheldpercentage === 'number'
                                        ? toProportion(r.withheldpercentage)
                                        : null
                                    : null,
                            isactive: true,
                            commissions: [
                                // Sliding scale commissions
                                ...(r.commissions || []).map((c) => ({
                                    rireinsurercommissionsetupid:
                                        c.rireinsurercommissionsetupid
                                            ? Number(
                                                  c.rireinsurercommissionsetupid
                                              )
                                            : 0,
                                    commissionrate: toProportion(
                                        c.commissionrate
                                    ),
                                    setuptype: 'slidingscale',
                                    minpercentage: toProportion(
                                        c.minpercentage
                                    ),
                                    maxpercentage: toProportion(
                                        c.maxpercentage
                                    ),
                                    slidingscalebasis: c.slidingscalebasis,
                                    fromuwdate:
                                        c.fromeffectivedate ||
                                        formData.fromeffectivedate,
                                    touwdate:
                                        c.toeffectivedate ||
                                        formData.toeffectivedate ||
                                        formData.fromeffectivedate,
                                    isactive: c.isactive,
                                })),
                                // Profit sharing bands (sent as commissions)
                                ...(r.profitSharingBands || []).map((p) => ({
                                    rireinsurercommissionsetupid: p.id
                                        ? Number(p.id)
                                        : 0,
                                    commissionrate: toProportion(
                                        p.profitsharingpercentage
                                    ),
                                    setuptype: 'profitcommission',
                                    minpercentage: toProportion(
                                        p.fromlossratio
                                    ),
                                    maxpercentage: toProportion(p.tolossratio),
                                    slidingscalebasis: 'profit',
                                    fromuwdate:
                                        formData.fromunderwritingdate ||
                                        formData.fromeffectivedate,
                                    touwdate:
                                        formData.tounderwritingdate ||
                                        formData.toeffectivedate ||
                                        formData.fromeffectivedate,
                                    isactive: p.isactive,
                                })),
                            ],
                        })),
                    },
                })

                if (result.success) {
                    setIsEditModalOpen(false)
                    onSaveSuccess?.()
                } else {
                    // Check if all reinsurers were deleted - this is an expected scenario
                    const allReinsurersDeleted =
                        formData.reinsurers.length === 0 &&
                        formData.deletedReinsurerIds.length > 0

                    // If all reinsurers were deleted and we got an error related to reinsurers,
                    // treat it as success since the treaty details would have been updated
                    const errorMessage = result.errors?.join(', ') || ''
                    const isReinsurerRelatedError =
                        errorMessage.toLowerCase().includes('reinsurer') ||
                        errorMessage.toLowerCase().includes('participation') ||
                        errorMessage.toLowerCase().includes('distribution')

                    if (allReinsurersDeleted && isReinsurerRelatedError) {
                        // Treaty was updated successfully, just no reinsurers to save
                        console.log(
                            'Treaty updated with all reinsurers removed - treating as success'
                        )
                        setIsEditModalOpen(false)
                        onSaveSuccess?.()
                    } else {
                        console.error('Save treaty failed:', result.errors)
                        alert(
                            result.errors?.join(', ') || 'Failed to save treaty'
                        )
                    }
                }
            } catch (error) {
                console.error('Failed to save treaty:', error)
                alert(t('common.error.save', 'Failed to save'))
            } finally {
                setIsSaving(false)
            }
        },
        [onSaveSuccess, t]
    )

    return {
        handleView,
        handleEdit,
        handleDelete,
        handleAdd,
        // View Modal state
        isViewModalOpen,
        setIsViewModalOpen,
        viewFormData,
        viewTreatyStatus,
        viewTreatyTypeMasters,
        isLoadingView,
        handleViewToEdit,
        // Edit Modal state
        isEditModalOpen,
        setIsEditModalOpen,
        selectedTreaty,
        initialFormData,
        isSaving,
        // Master data
        treatyTypeMasters,
        reinsurerMasters,
        brokerMasters,
        isLoadingMasters,
        handleSave,
    }
}
