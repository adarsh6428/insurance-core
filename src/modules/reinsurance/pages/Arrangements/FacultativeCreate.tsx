/**
 * Facultative Create Page
 * Wizard for creating new facultative placements with Proportionate/Non-Proportionate/Mixed options
 */
import { Select } from '@/components/ui'
import { Button, IconButton } from '@/components/ui/Button'
import {
    ArrowRight,
    CalendarDays,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    Edit,
    Pencil,
    Plus,
    Save,
    Trash2,
    Users,
    X,
} from 'lucide-react'
import React, { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from '@/context/LanguageContext'
import { useTransactionNames } from '@/hooks/queries/useTransactionNames'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import {
    reinsurerService,
    brokerService,
    facultativeArrangementService,
    riMockServices,
} from '@/services/reinsurance'
import { useAuthStore } from '@/store/authStore'
import type {
    IFacCaseItem,
    IProcessFacPlacementRequest,
    IFacReinsurerDistribution,
    IFacArrangementDetail,
} from '@/types/reinsurance'

type TreatyType = 'proportionate' | 'non_proportionate' | 'mixed'

interface ReinsurerEntry {
    id: string
    reinsurer: string
    reinsurerName: string
    role: 'leader' | 'follower'
    broker: string | null
    brokerName: string
    settlementWith: 'reinsurer' | 'broker'
    share: number
    si: number
    netPremium: number
    ogr: number
    earningFunding: string
    commissionCalcOn: 'onr' | 'ogr'
    commissionType: 'percent' | 'amount'
    commissionPercent: number
    commissionAmount: number
    ppwDate: string
}

interface NonPropTreaty {
    id: string
    treatyType: string
    cessionPercentage: string
    maxCessionLimit: string
    retentionAmount: string
    surplusLineSize: string
    noOfLines: string
    surplusTotalCapacity: string
    reinsurers: ReinsurerEntry[]
}

interface NonPropLayer {
    id: string
    layerNumber: number
    deductible: number
    limit: number
    rateOnLine: number
    layerPremium: number
    isExpanded: boolean
    treaties: NonPropTreaty[]
}

const settlementWithOptions = [
    { value: 'reinsurer', label: 'Reinsurer' },
    { value: 'broker', label: 'Broker' },
]

const TREATY_TYPES_REQUIRING_CESSION = ['QUOTASHARE', 'FAOB', 'OBLIGATORY']

const PPW_WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const PPW_MONTHS = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
]

function getPPWCalDays(year: number, month: number): (Date | null)[] {
    const firstDay = new Date(year, month, 1)
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const days: (Date | null)[] = []
    for (let i = 0; i < firstDay.getDay(); i++) days.push(null)
    for (let d = 1; d <= daysInMonth; d++) days.push(new Date(year, month, d))
    const rem = (7 - (days.length % 7)) % 7
    for (let i = 0; i < rem; i++) days.push(null)
    return days
}

interface FacultativeCreateProps {
    isOpen?: boolean
    onClose?: () => void
    facCase?: IFacCaseItem
}

export function FacultativeCreate({
    isOpen = true,
    onClose = () => {},
    facCase,
}: FacultativeCreateProps) {
    const { t } = useTranslation()
    const { selectedConfig } = useAuthStore()

    const { getTransactionLabel } = useTransactionNames(
        facCase?.transactioncode ? [facCase.transactioncode] : []
    )

    const { data: reinsurerOptions = [] } = useQuery({
        queryKey: queryKeys.reinsurance.reinsurers.all,
        queryFn: () => reinsurerService.lookup(),
        ...CACHE_TIMES.STANDARD,
    })

    const { data: brokerData = [] } = useQuery({
        queryKey: queryKeys.reinsurance.brokers.all,
        queryFn: () => brokerService.lookup(),
        ...CACHE_TIMES.STANDARD,
    })
    const brokerOptions = [
        { value: 'NO_BROKER' as string, label: 'No Broker' },
        ...brokerData,
    ]

    const { data: treatyTypeMasters = [] } = useQuery({
        queryKey: queryKeys.reinsurance.treatyTypeMasters.all,
        queryFn: () => riMockServices.treatyType.getActive(),
        ...CACHE_TIMES.STATIC,
    })
    const treatyTypeOptions = treatyTypeMasters.map((t) => ({
        value: t.treatytypecode,
        label: t.treatytypename,
    }))

    const formatSI = (value: number | null): string => {
        if (value === null || value === undefined) return '-'
        if (value >= 10000000) return `${(value / 10000000).toFixed(0)} Cr`
        if (value >= 100000) return `${(value / 100000).toFixed(0)} L`
        return value.toLocaleString('en-IN')
    }

    const formatDate = (dateStr?: string): string => {
        if (!dateStr) return '-'
        return new Date(dateStr).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        })
    }

    const formatDisplayDate = (dateStr: string): string => {
        if (!dateStr) return ''
        const d = new Date(dateStr + 'T00:00:00')
        const day = String(d.getDate()).padStart(2, '0')
        const months = [
            'Jan',
            'Feb',
            'Mar',
            'Apr',
            'May',
            'Jun',
            'Jul',
            'Aug',
            'Sep',
            'Oct',
            'Nov',
            'Dec',
        ]
        return `${day}-${months[d.getMonth()]}-${d.getFullYear()}`
    }

    const calcAgeing = (dateStr?: string): string => {
        if (!dateStr) return '-'
        const created = new Date(dateStr)
        const now = new Date()
        const d1 = new Date(
            created.getFullYear(),
            created.getMonth(),
            created.getDate()
        )
        const d2 = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        const days = Math.round(
            (d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)
        )
        return `${days} days old`
    }

    // Treaty type selection
    const [treatyType, setTreatyType] = useState<TreatyType>('proportionate')
    const [proportionateSA, setProportionateSA] = useState('')
    const [nonProportionateSA, setNonProportionateSA] = useState('')

    useEffect(() => {
        const facSI =
            facCase?.totalfacsi != null ? String(facCase.totalfacsi) : ''
        setProportionateSA(facSI)
        setNonProportionateSA(facSI)
    }, [facCase])

    const shouldFetchDetail =
        isOpen &&
        facCase?.facarrangementid != null &&
        (facCase.status === 'DRAFT' ||
            facCase.status === 'PLACED' ||
            facCase.status === 'PLCD')

    const { data: arrangementDetail } = useQuery({
        queryKey: queryKeys.reinsurance.facultative.detail(
            String(facCase?.facarrangementid ?? '')
        ),
        queryFn: () =>
            facultativeArrangementService.detail({
                facarrangementid: facCase!.facarrangementid,
                companycode: selectedConfig.companycode,
            }),
        enabled: !!shouldFetchDetail,
        staleTime: 0,
    })

    useEffect(() => {
        if (!arrangementDetail) return
        const detail: IFacArrangementDetail = arrangementDetail

        // If draft or placed, go directly to review
        if (
            facCase?.status === 'DRAFT' ||
            facCase?.status === 'PLACED' ||
            facCase?.status === 'PLCD'
        )
            setShowReview(true)

        // Set treaty type from placement type (fallback: detect from section presence)
        if (detail.facplacementtype === 'PROP') setTreatyType('proportionate')
        else if (detail.facplacementtype === 'NONPROP')
            setTreatyType('non_proportionate')
        else if (detail.facplacementtype === 'MIXED') setTreatyType('mixed')
        else {
            const hasProp = !!detail.facprop?.reinsurerdistribution?.length
            const hasNp = !!detail.facnonprop?.faclayerdetail?.length
            if (hasProp && hasNp) setTreatyType('mixed')
            else if (hasProp) setTreatyType('proportionate')
            else if (hasNp) setTreatyType('non_proportionate')
        }

        // Populate section-specific SI from API
        const propSI =
            (detail.facprop as unknown as Record<string, unknown>)
                ?.facsuminsured ?? detail.facpropsi
        const npSI = detail.facnonprop?.facsuminsured ?? detail.facnonpropsi
        if (propSI != null) setProportionateSA(String(propSI))
        if (npSI != null) setNonProportionateSA(String(npSI))

        // Populate non-proportionate layers
        if (detail.facnonprop?.faclayerdetail?.length) {
            const layers: NonPropLayer[] = detail.facnonprop.faclayerdetail.map(
                (layer, lIdx) => {
                    const l = layer as unknown as Record<string, unknown>
                    const treaties: NonPropTreaty[] = (layer.treaty ?? []).map(
                        (treaty) => {
                            const t = treaty as unknown as Record<
                                string,
                                unknown
                            >
                            const reinsurers: ReinsurerEntry[] = (
                                treaty.reinsurerdistribution ?? []
                            ).map((r, rIdx) => ({
                                id: String(
                                    r.facnonpropparticipationid ??
                                        Date.now() + rIdx
                                ),
                                reinsurer: r.reinsurercode,
                                reinsurerName:
                                    reinsurerOptions.find(
                                        (o) => o.value === r.reinsurercode
                                    )?.label ?? r.reinsurercode,
                                role: r.reinsurerrole,
                                broker: r.brokercode,
                                brokerName:
                                    brokerOptions.find(
                                        (o) => o.value === r.brokercode
                                    )?.label ??
                                    r.brokercode ??
                                    '',
                                settlementWith:
                                    r.settlementwith?.toLowerCase() as
                                        | 'reinsurer'
                                        | 'broker',
                                share: r.participationpercent * 100,
                                si:
                                    (treaty.cessionpercentage ?? 0) *
                                    r.participationpercent *
                                    layer.layerlimit,
                                netPremium: r.facpremium,
                                ogr: r.ogrpremium ?? 0,
                                earningFunding: '',
                                commissionCalcOn:
                                    r.commissioncalculatedon?.toUpperCase() ===
                                    'OGR'
                                        ? 'ogr'
                                        : 'onr',
                                commissionType:
                                    r.commissiontype === 'FIXEDAMOUNT'
                                        ? 'amount'
                                        : 'percent',
                                commissionPercent:
                                    r.fixedcommissionrate != null
                                        ? r.fixedcommissionrate * 100
                                        : 0,
                                commissionAmount: r.fixedcommissionamount ?? 0,
                                ppwDate: r.ppwdate,
                            }))
                            return {
                                id: String(
                                    t.facxoltreatyid ??
                                        Date.now() + Math.random()
                                ),
                                treatyType: treaty.treatytype,
                                cessionPercentage:
                                    treaty.cessionpercentage != null
                                        ? String(treaty.cessionpercentage * 100)
                                        : '',
                                maxCessionLimit:
                                    treaty.maxcessionlimit != null
                                        ? String(treaty.maxcessionlimit)
                                        : '',
                                retentionAmount:
                                    t.retentionamount != null
                                        ? String(t.retentionamount)
                                        : '',
                                surplusLineSize:
                                    t.surpluslinesize != null
                                        ? String(t.surpluslinesize)
                                        : '',
                                noOfLines:
                                    t.nooflines != null
                                        ? String(t.nooflines)
                                        : '',
                                surplusTotalCapacity:
                                    t.surplustotalcapacity != null
                                        ? String(t.surplustotalcapacity)
                                        : '',
                                reinsurers,
                            }
                        }
                    )
                    return {
                        id: String(l.facnonproplayerid ?? Date.now() + lIdx),
                        layerNumber: lIdx + 1,
                        deductible: layer.deductible,
                        limit: layer.layerlimit,
                        rateOnLine: layer.rateonline ?? 0,
                        layerPremium: layer.layerpremium ?? 0,
                        isExpanded: false,
                        treaties,
                    }
                }
            )
            setNpLayers(layers)
            setOldNpLayers(layers)
        }

        // Populate proportionate reinsurers
        if (detail.facprop?.reinsurerdistribution?.length) {
            const entries: ReinsurerEntry[] =
                detail.facprop.reinsurerdistribution.map((r, idx) => ({
                    id: String(r.facnonpropparticipationid ?? Date.now() + idx),
                    reinsurer: r.reinsurercode,
                    reinsurerName:
                        reinsurerOptions.find(
                            (o) => o.value === r.reinsurercode
                        )?.label ?? r.reinsurercode,
                    role: r.reinsurerrole === 'leader' ? 'leader' : 'follower',
                    broker: r.brokercode,
                    brokerName:
                        brokerOptions.find((o) => o.value === r.brokercode)
                            ?.label ??
                        r.brokercode ??
                        '',
                    settlementWith: r.settlementwith.toLowerCase() as
                        | 'reinsurer'
                        | 'broker',
                    share: r.participationpercent * 100,
                    si: r.suminsured ?? 0,
                    netPremium: r.facpremium,
                    ogr: r.ogrpremium ?? 0,
                    earningFunding: '',
                    commissionCalcOn:
                        r.commissioncalculatedon?.toUpperCase() === 'OGR'
                            ? 'ogr'
                            : 'onr',
                    commissionType:
                        r.fixedcommissionamount != null ? 'amount' : 'percent',
                    commissionPercent:
                        r.fixedcommissionrate != null
                            ? r.fixedcommissionrate * 100
                            : 0,
                    commissionAmount: r.fixedcommissionamount ?? 0,
                    ppwDate: r.ppwdate,
                }))
            setPropReinsurers(entries)
            setOldPropReinsurers(entries)
        }
    }, [arrangementDetail])

    // Proportionate form state
    const [propReinsurer, setPropReinsurer] = useState('')
    const [propRole, setPropRole] = useState<'leader' | 'follower'>('follower')
    const [propBroker, setPropBroker] = useState<string | null>(null)
    const [propSettlementWith, setPropSettlementWith] = useState<
        'reinsurer' | 'broker'
    >('reinsurer')
    const [propShare, setPropShare] = useState('')
    const [propNetPremium, setPropNetPremium] = useState('')

    const [propCommCalcOn, setPropCommCalcOn] = useState<'onr' | 'ogr'>('onr')
    const [propCommType, setPropCommType] = useState<'percent' | 'amount'>(
        'percent'
    )
    const [propCommPercent, setPropCommPercent] = useState('')
    const [propCommAmount, setPropCommAmount] = useState('')
    const [propPPWDate, setPropPPWDate] = useState('')
    const [isPPWOpen, setIsPPWOpen] = useState(false)
    const [ppwCalYear, setPPWCalYear] = useState(new Date().getFullYear())
    const [ppwCalMonth, setPPWCalMonth] = useState(new Date().getMonth())
    const ppwContainerRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!isPPWOpen) return
        const handle = (e: MouseEvent) => {
            if (
                ppwContainerRef.current &&
                !ppwContainerRef.current.contains(e.target as Node)
            ) {
                setIsPPWOpen(false)
            }
        }
        document.addEventListener('mousedown', handle)
        return () => document.removeEventListener('mousedown', handle)
    }, [isPPWOpen])
    const [propReinsurers, setPropReinsurers] = useState<ReinsurerEntry[]>([])
    const [oldpropReinsurers, setOldPropReinsurers] = useState<
        ReinsurerEntry[]
    >([])

    // Non-Proportionate state
    const [npLayers, setNpLayers] = useState<NonPropLayer[]>([])
    const [npOldLayers, setOldNpLayers] = useState<NonPropLayer[]>([])
    const [npDeductible, setNpDeductible] = useState('')
    const [npLimit, setNpLimit] = useState('')
    const [npLayerError, setNpLayerError] = useState('')

    const [npEditingLayerId, setNpEditingLayerId] = useState<string | null>(
        null
    )
    const [npEditDeductible, setNpEditDeductible] = useState('')
    const [npEditLimit, setNpEditLimit] = useState('')

    const [npTreatyFormLayerId, setNpTreatyFormLayerId] = useState<
        string | null
    >(null)
    const [npTreatyType, setNpTreatyType] = useState('')
    const [npCessionPercentage, setNpCessionPercentage] = useState('')
    const [npMaxCessionLimit, setNpMaxCessionLimit] = useState('')
    const [npRetentionAmount, setNpRetentionAmount] = useState('')
    const [npSurplusLineSize, setNpSurplusLineSize] = useState('')
    const [npNoOfLines, setNpNoOfLines] = useState('')
    const [npSurplusTotalCapacity, setNpSurplusTotalCapacity] = useState('')
    const [editingPropReinsurerId, setEditingPropReinsurerId] = useState<
        string | null
    >(null)

    // Validation errors for Non-Proportionate treaty form
    const [treatyFormErrors, setTreatyFormErrors] = useState<
        Record<string, string>
    >({})

    // NP reinsurer per-treaty form state
    const [npReiExpandedTreatyId, setNpReiExpandedTreatyId] = useState<
        string | null
    >(null)
    const [npReiFormTreatyId, setNpReiFormTreatyId] = useState<{
        layerId: string
        treatyId: string
    } | null>(null)
    const [npReiReinsurer, setNpReiReinsurer] = useState('')
    const [npReiRole, setNpReiRole] = useState<'leader' | 'follower'>(
        'follower'
    )
    const [npReiBroker, setNpReiBroker] = useState<string | null>(null)
    const [npReiSettlement, setNpReiSettlement] = useState<
        'reinsurer' | 'broker'
    >('reinsurer')
    const [npReiShare, setNpReiShare] = useState('')
    const [npReiNetPremium, setNpReiNetPremium] = useState('')
    const [npReiCommCalcOn, setNpReiCommCalcOn] = useState<'onr' | 'ogr'>('onr')
    const [npReiCommType, setNpReiCommType] = useState<'percent' | 'amount'>(
        'percent'
    )
    const [npReiCommPercent, setNpReiCommPercent] = useState('')
    const [npReiCommAmount, setNpReiCommAmount] = useState('')
    const [npReiPPWDate, setNpReiPPWDate] = useState('')
    const [isNpReiPPWOpen, setIsNpReiPPWOpen] = useState(false)
    const [npReiPPWCalYear, setNpReiPPWCalYear] = useState(
        new Date().getFullYear()
    )
    const [npReiPPWCalMonth, setNpReiPPWCalMonth] = useState(
        new Date().getMonth()
    )
    const npReiPPWContainerRef = useRef<HTMLDivElement>(null)
    const [npReiFormErrors, setNpReiFormErrors] = useState<
        Record<string, string>
    >({})
    const [npEditingReinsurerEntryId, setNpEditingReinsurerEntryId] = useState<
        string | null
    >(null)

    // NP treaty editing state
    const [npEditingTreaty, setNpEditingTreaty] = useState<{
        layerId: string
        treatyId: string
    } | null>(null)
    // Validation errors for Proportionate form
    const [propFormErrors, setPropFormErrors] = useState<
        Record<string, string>
    >({})

    useEffect(() => {
        if (!propBroker) setPropSettlementWith('reinsurer')
    }, [propBroker])

    useEffect(() => {
        if (!npReiBroker) setNpReiSettlement('reinsurer')
    }, [npReiBroker])

    useEffect(() => {
        if (!isNpReiPPWOpen) return
        const handle = (e: MouseEvent) => {
            if (
                npReiPPWContainerRef.current &&
                !npReiPPWContainerRef.current.contains(e.target as Node)
            ) {
                setIsNpReiPPWOpen(false)
            }
        }
        document.addEventListener('mousedown', handle)
        return () => document.removeEventListener('mousedown', handle)
    }, [isNpReiPPWOpen])

    const calcPropSI =
        propShare && proportionateSA
            ? (parseFloat(propShare) / 100) * (parseFloat(proportionateSA) || 0)
            : 0
    const propSectionOGR = (() => {
        if (facCase?.totalogrpremium == null) return 0
        const propSA = parseFloat(proportionateSA) || 0
        const totalSI = facCase.totalfacsi ?? 0
        if (treatyType === 'mixed' && propSA > 0 && totalSI > 0)
            return (propSA / totalSI) * facCase.totalogrpremium
        return facCase.totalogrpremium
    })()
    const npSectionOGR = (() => {
        if (facCase?.totalogrpremium == null) return 0
        const npSA = parseFloat(nonProportionateSA) || 0
        const totalSI = facCase.totalfacsi ?? 0
        if (treatyType === 'mixed' && npSA > 0 && totalSI > 0)
            return (npSA / totalSI) * facCase.totalogrpremium
        return facCase.totalogrpremium
    })()

    // NP Distribution: total SI and allocated limits for validation
    const npTotalSI =
        parseFloat(nonProportionateSA) || (facCase?.totalfacsi ?? 0)
    const npTotalAllocatedLimits = npLayers.reduce((sum, l) => sum + l.limit, 0)

    const calcPropOGR = propShare
        ? (parseFloat(propShare) / 100) * propSectionOGR
        : 0

    const totalAllocatedShare = propReinsurers.reduce(
        (sum, r) => sum + r.share,
        0
    )
    const isShareComplete =
        !editingPropReinsurerId && totalAllocatedShare >= 100

    const resetPropForm = () => {
        setPropReinsurer('')
        setPropRole('follower')
        setPropBroker(null)
        setPropSettlementWith('reinsurer')
        setPropShare('')
        setPropNetPremium('')
        setPropCommCalcOn('onr')
        setPropCommType('percent')
        setPropCommPercent('')
        setPropCommAmount('')
        setPropPPWDate('')
        setPropFormErrors({})
        setEditingPropReinsurerId(null)
    }

    const handleAddPropReinsurer = () => {
        const errors: Record<string, string> = {}
        if (!propReinsurer)
            errors.reinsurer = t(
                'reinsurance.validation.reinsurerRequired',
                'Reinsurer is required'
            )
        const shareVal = parseFloat(propShare)
        const otherShares = editingPropReinsurerId
            ? propReinsurers
                  .filter((r) => r.id !== editingPropReinsurerId)
                  .reduce((s, r) => s + r.share, 0)
            : totalAllocatedShare
        if (!propShare) errors.share = 'Share is required'
        else if (isNaN(shareVal) || shareVal < 0 || shareVal > 100)
            errors.share = 'Share must be between 0 and 100'
        else if (otherShares + shareVal > 100)
            errors.share = `Share exceeds 100% (remaining: ${(100 - otherShares).toFixed(2)}%)`
        if (!propNetPremium) errors.netPremium = 'Net Premium is required'
        if (propCommType === 'percent' ? !propCommPercent : !propCommAmount)
            errors.commission = 'Commission is required'
        if (!propPPWDate) errors.ppwDate = 'PPW Date is required'
        if (Object.keys(errors).length > 0) {
            setPropFormErrors(errors)
            return
        }

        const reinsurerName =
            reinsurerOptions.find((r) => r.value === propReinsurer)?.label || ''
        const brokerName =
            brokerOptions.find((r) => r.value === propBroker)?.label || ''
        const entry = {
            reinsurer: propReinsurer,
            reinsurerName,
            role: propRole,
            broker: propBroker,
            brokerName,
            settlementWith: propSettlementWith,
            share: parseFloat(propShare) || 0,
            si: calcPropSI,
            netPremium: parseFloat(propNetPremium) || 0,
            ogr: calcPropOGR,
            earningFunding: '',
            commissionCalcOn: propCommCalcOn,
            commissionType: propCommType,
            commissionPercent: parseFloat(propCommPercent) || 0,
            commissionAmount: parseFloat(propCommAmount) || 0,
            ppwDate: propPPWDate,
        }

        if (editingPropReinsurerId) {
            setPropReinsurers(
                propReinsurers.map((r) =>
                    r.id === editingPropReinsurerId ? { ...r, ...entry } : r
                )
            )
        } else {
            setPropReinsurers([
                ...propReinsurers,
                { id: Date.now().toString(), ...entry },
            ])
        }
        resetPropForm()
    }

    const handleDeletePropReinsurer = (id: string) => {
        setPropReinsurers(propReinsurers.filter((r) => r.id !== id))
    }

    const handleEditPropReinsurer = (id: string) => {
        const r = propReinsurers.find((r) => r.id === id)
        if (r) {
            setPropReinsurer(r.reinsurer)
            setPropRole(r.role)
            setPropBroker(r.broker)
            setPropSettlementWith(r.settlementWith)
            setPropShare(String(r.share))
            setPropNetPremium(String(r.netPremium))
            setPropCommType(r.commissionType)
            setPropCommPercent(String(r.commissionPercent))
            setPropCommAmount(String(r.commissionAmount))
            setPropPPWDate(r.ppwDate)
            setEditingPropReinsurerId(id)
        }
    }

    const resetNpTreatyForm = () => {
        setNpTreatyType('')
        setNpCessionPercentage('')
        setNpMaxCessionLimit('')
        setNpRetentionAmount('')
        setNpSurplusLineSize('')
        setNpNoOfLines('')
        setNpSurplusTotalCapacity('')
        setTreatyFormErrors({})
        setNpTreatyFormLayerId(null)
    }

    const handleAddNpLayer = () => {
        if (!npDeductible && !npLimit) return
        const newLimit = parseFloat(npLimit) || 0
        const newDeductible = parseFloat(npDeductible) || 0

        // Validate: sum of all layer limits must not exceed Total SI
        if (npTotalSI > 0 && npTotalAllocatedLimits + newLimit > npTotalSI) {
            const remaining = npTotalSI - npTotalAllocatedLimits
            setNpLayerError(
                `Total layer limits would be ${formatSI(npTotalAllocatedLimits + newLimit)} which exceeds Total SI (${formatSI(npTotalSI)}). Remaining: ${formatSI(remaining)}`
            )
            return
        }

        const newLayer: NonPropLayer = {
            id: Date.now().toString(),
            layerNumber: npLayers.length + 1,
            deductible: newDeductible,
            limit: newLimit,
            rateOnLine: 0,
            layerPremium: 0,
            isExpanded: true,
            treaties: [],
        }
        setNpLayers([...npLayers, newLayer])
        setNpDeductible('')
        setNpLimit('')
        setNpLayerError('')
    }

    const handleDeleteNpLayer = (id: string) => {
        setNpLayers(
            npLayers
                .filter((l) => l.id !== id)
                .map((l, idx) => ({ ...l, layerNumber: idx + 1 }))
        )
    }

    const handleToggleNpLayer = (id: string) => {
        setNpLayers(
            npLayers.map((l) =>
                l.id === id ? { ...l, isExpanded: !l.isExpanded } : l
            )
        )
    }

    const handleStartNpLayerEdit = (layer: NonPropLayer) => {
        setNpEditingLayerId(layer.id)
        setNpEditDeductible(String(layer.deductible))
        setNpEditLimit(String(layer.limit))
    }

    const handleSaveNpLayerEdit = (id: string) => {
        const newLimit = parseFloat(npEditLimit) || 0
        const newDeductible = parseFloat(npEditDeductible) || 0
        const currentLayer = npLayers.find((l) => l.id === id)
        const otherLimits = npTotalAllocatedLimits - (currentLayer?.limit ?? 0)

        // Validate: sum of all layer limits must not exceed Total SI
        if (npTotalSI > 0 && otherLimits + newLimit > npTotalSI) {
            setNpLayerError(
                `Total layer limits would be ${formatSI(otherLimits + newLimit)} which exceeds Total SI (${formatSI(npTotalSI)}). Remaining: ${formatSI(npTotalSI - otherLimits)}`
            )
            return
        }

        setNpLayers(
            npLayers.map((l) =>
                l.id === id
                    ? {
                          ...l,
                          deductible: newDeductible,
                          limit: newLimit,
                      }
                    : l
            )
        )
        setNpEditingLayerId(null)
        setNpLayerError('')
    }

    const handleAddNpTreaty = (layerId: string) => {
        const errors: Record<string, string> = {}
        if (!npTreatyType) errors.treatyType = 'Treaty Type is required'
        if (TREATY_TYPES_REQUIRING_CESSION.includes(npTreatyType)) {
            if (!npCessionPercentage) errors.cessionPercentage = 'Required'
        }
        if (Object.keys(errors).length > 0) {
            setTreatyFormErrors(errors)
            return
        }

        const newTreaty: NonPropTreaty = {
            id: Date.now().toString(),
            treatyType: npTreatyType,
            cessionPercentage: npCessionPercentage,
            maxCessionLimit: npMaxCessionLimit,
            retentionAmount: npRetentionAmount,
            surplusLineSize: npSurplusLineSize,
            noOfLines: npNoOfLines,
            surplusTotalCapacity: npSurplusTotalCapacity,
            reinsurers: [],
        }
        setNpLayers(
            npLayers.map((l) =>
                l.id === layerId
                    ? { ...l, treaties: [...l.treaties, newTreaty] }
                    : l
            )
        )
        resetNpTreatyForm()
    }

    const handleDeleteNpTreaty = (layerId: string, treatyId: string) => {
        setNpLayers(
            npLayers.map((l) =>
                l.id === layerId
                    ? {
                          ...l,
                          treaties: l.treaties.filter((t) => t.id !== treatyId),
                      }
                    : l
            )
        )
    }

    const resetNpReiForm = () => {
        setNpReiReinsurer('')
        setNpReiRole('follower')
        setNpReiBroker(null)
        setNpReiSettlement('reinsurer')
        setNpReiShare('')
        setNpReiNetPremium('')
        setNpReiCommCalcOn('onr')
        setNpReiCommType('percent')
        setNpReiCommPercent('')
        setNpReiCommAmount('')
        setNpReiPPWDate('')
        setNpReiFormErrors({})
        setNpReiFormTreatyId(null)
        setNpEditingReinsurerEntryId(null)
    }

    const handleAddNpReinsurer = (layerId: string, treatyId: string) => {
        const errors: Record<string, string> = {}
        if (!npReiReinsurer) errors.reinsurer = 'Reinsurer is required'
        if (!npReiShare) errors.share = 'Share is required'
        else if (parseFloat(npReiShare) < 0 || parseFloat(npReiShare) > 100)
            errors.share = 'Must be 0–100'
        if (!npReiNetPremium) errors.netPremium = 'Net Premium is required'
        if (npReiCommType === 'percent' ? !npReiCommPercent : !npReiCommAmount)
            errors.commission = 'Commission is required'
        if (!npReiPPWDate) errors.ppwDate = 'PPW Date is required'
        if (Object.keys(errors).length > 0) {
            setNpReiFormErrors(errors)
            return
        }

        const reinsurerName =
            reinsurerOptions.find((r) => r.value === npReiReinsurer)?.label ||
            ''
        const brokerName =
            brokerOptions.find((b) => b.value === npReiBroker)?.label || ''
        const entry: ReinsurerEntry = {
            id: Date.now().toString(),
            reinsurer: npReiReinsurer,
            reinsurerName,
            role: npReiRole,
            broker: npReiBroker === 'NO_BROKER' ? null : npReiBroker,
            brokerName,
            settlementWith: npReiSettlement,
            share: parseFloat(npReiShare) || 0,
            si: (() => {
                const layer = npLayers.find((l) => l.id === layerId)
                const cession = layer?.treaties.find(
                    (t) => t.id === treatyId
                )?.cessionPercentage
                return layer && cession
                    ? (parseFloat(cession) / 100) *
                          (parseFloat(npReiShare) / 100) *
                          layer.limit
                    : 0
            })(),
            netPremium: parseFloat(npReiNetPremium) || 0,
            ogr: (() => {
                const layer = npLayers.find((l) => l.id === layerId)
                const cession = layer?.treaties.find(
                    (t) => t.id === treatyId
                )?.cessionPercentage
                const npSA = parseFloat(nonProportionateSA) || 0
                return layer &&
                    cession &&
                    npReiShare &&
                    npSectionOGR > 0 &&
                    npSA
                    ? (parseFloat(cession) / 100) *
                          (parseFloat(npReiShare) / 100) *
                          layer.limit *
                          (npSectionOGR / npSA)
                    : 0
            })(),
            earningFunding: '',
            commissionCalcOn: npReiCommCalcOn,
            commissionType: npReiCommType,
            commissionPercent: parseFloat(npReiCommPercent) || 0,
            commissionAmount: parseFloat(npReiCommAmount) || 0,
            ppwDate: npReiPPWDate,
        }
        setNpLayers(
            npLayers.map((l) =>
                l.id === layerId
                    ? {
                          ...l,
                          treaties: l.treaties.map((t) =>
                              t.id === treatyId
                                  ? {
                                        ...t,
                                        reinsurers: npEditingReinsurerEntryId
                                            ? t.reinsurers.map((r) =>
                                                  r.id ===
                                                  npEditingReinsurerEntryId
                                                      ? {
                                                            ...r,
                                                            ...entry,
                                                            id: r.id,
                                                        }
                                                      : r
                                              )
                                            : [...t.reinsurers, entry],
                                    }
                                  : t
                          ),
                      }
                    : l
            )
        )
        resetNpReiForm()
    }
    useEffect(() => {
        setPropCommPercent('0')
        setPropCommAmount('0')
    }, [propCommType])
    console.log(brokerOptions)
    const handleStartNpReiEdit = (
        layerId: string,
        treatyId: string,
        r: ReinsurerEntry
    ) => {
        setNpReiFormTreatyId({ layerId, treatyId })
        setNpEditingReinsurerEntryId(r.id)
        setNpReiReinsurer(r.reinsurer)
        setNpReiRole(r.role)
        setNpReiBroker(r.broker)
        setNpReiSettlement(r.settlementWith)
        setNpReiShare(String(r.share))
        setNpReiNetPremium(String(r.netPremium))
        setNpReiCommCalcOn(r.commissionCalcOn)
        setNpReiCommType(r.commissionType)
        setNpReiCommPercent(String(r.commissionPercent))
        setNpReiCommAmount(String(r.commissionAmount))
        setNpReiPPWDate(r.ppwDate)
    }

    const handleDeleteNpReinsurer = (
        layerId: string,
        treatyId: string,
        reinsurerEntryId: string
    ) => {
        setNpLayers(
            npLayers.map((l) =>
                l.id === layerId
                    ? {
                          ...l,
                          treaties: l.treaties.map((t) =>
                              t.id === treatyId
                                  ? {
                                        ...t,
                                        reinsurers: t.reinsurers.filter(
                                            (r) => r.id !== reinsurerEntryId
                                        ),
                                    }
                                  : t
                          ),
                      }
                    : l
            )
        )
    }

    const handleStartNpTreatyEdit = (
        layerId: string,
        treaty: NonPropTreaty
    ) => {
        setNpEditingTreaty({ layerId, treatyId: treaty.id })
        setNpTreatyType(treaty.treatyType)
        setNpCessionPercentage(treaty.cessionPercentage)
        setNpMaxCessionLimit(treaty.maxCessionLimit)
        setNpRetentionAmount(treaty.retentionAmount)
        setNpSurplusLineSize(treaty.surplusLineSize)
        setNpNoOfLines(treaty.noOfLines)
        setNpSurplusTotalCapacity(treaty.surplusTotalCapacity)
    }

    const handleSaveNpTreatyEdit = () => {
        if (!npEditingTreaty) return
        const { layerId, treatyId } = npEditingTreaty
        setNpLayers(
            npLayers.map((l) =>
                l.id === layerId
                    ? {
                          ...l,
                          treaties: l.treaties.map((t) =>
                              t.id === treatyId
                                  ? {
                                        ...t,
                                        treatyType: npTreatyType,
                                        cessionPercentage: npCessionPercentage,
                                        maxCessionLimit: npMaxCessionLimit,
                                        retentionAmount: npRetentionAmount,
                                        surplusLineSize: npSurplusLineSize,
                                        noOfLines: npNoOfLines,
                                        surplusTotalCapacity:
                                            npSurplusTotalCapacity,
                                    }
                                  : t
                          ),
                      }
                    : l
            )
        )
        setNpEditingTreaty(null)
        setNpTreatyType('')
        setNpCessionPercentage('')
        setNpMaxCessionLimit('')
        setNpRetentionAmount('')
        setNpSurplusLineSize('')
        setNpNoOfLines('')
        setNpSurplusTotalCapacity('')
    }

    const handleMoveNpTreaty = (
        layerId: string,
        treatyId: string,
        direction: 'up' | 'down'
    ) => {
        setNpLayers(
            npLayers.map((l) => {
                if (l.id !== layerId) return l
                const idx = l.treaties.findIndex((t) => t.id === treatyId)
                const swapIdx = direction === 'up' ? idx - 1 : idx + 1
                if (swapIdx < 0 || swapIdx >= l.treaties.length) return l
                const updated = [...l.treaties]
                ;[updated[idx], updated[swapIdx]] = [
                    updated[swapIdx],
                    updated[idx],
                ]
                return { ...l, treaties: updated }
            })
        )
    }

    const buildFacPayload = (
        status: 'PLACED' | 'DRAFT'
    ): IProcessFacPlacementRequest => {
        const base: IProcessFacPlacementRequest = {
            facarrangementid: facCase?.facarrangementid ?? undefined,
            policyid: facCase?.policyid ?? undefined,
            quotationid: facCase?.quotationid ?? undefined,
            proposalid: facCase?.proposalid ?? undefined,
            programcode: facCase?.programcode ?? undefined,
            transactioncode: facCase?.transactioncode ?? undefined,
            effectivedate: facCase?.addeddate,
            companycode: selectedConfig.companycode,
            status,
        }

        if (treatyType === 'proportionate' || treatyType === 'mixed') {
            const distribution: IFacReinsurerDistribution[] =
                propReinsurers.map((r) => ({
                    reinsurercode: r.reinsurer,
                    reinsurerrole: r.role,
                    participationpercent: r.share / 100,
                    risharesi: r.si || undefined,
                    ogrpremium: r.ogr || undefined,
                    facpremium: r.netPremium,
                    commissiontype: 'fixed',
                    commissionpercentage: r.commissionPercent
                        ? r.commissionPercent / 100
                        : undefined,
                    commissionamount: r.commissionAmount || undefined,
                    brokeragepaidby: r.broker ? 'INSURER' : 'NA',
                    brokercode: r.broker ?? undefined,
                    settlementwith: r.settlementWith.toUpperCase(),
                    ppwdate: r.ppwDate,
                }))
            base.facprop = {
                facsuminsured:
                    parseFloat(proportionateSA) || (facCase?.totalfacsi ?? 0),
                reinsurerdistribution: distribution,
            }
        }

        if (treatyType === 'non_proportionate' || treatyType === 'mixed') {
            base.facnonprop = {
                facsuminsured:
                    parseFloat(nonProportionateSA) ||
                    (facCase?.totalfacsi ?? 0),
                faclayerdetail: npLayers.map((layer, idx) => ({
                    layersequence: idx + 1,
                    deductible: layer.deductible,
                    layerlimit: layer.limit,
                    treaty: layer.treaties.map((treaty, tIdx) => ({
                        sequence: tIdx + 1,
                        treatytype: treaty.treatyType,
                        cessionpercentage: treaty.cessionPercentage
                            ? parseFloat(treaty.cessionPercentage) / 100
                            : undefined,
                        maxcessionlimit: treaty.maxCessionLimit
                            ? parseFloat(treaty.maxCessionLimit)
                            : undefined,
                        retentionamount: treaty.retentionAmount
                            ? parseFloat(treaty.retentionAmount)
                            : undefined,
                        surpluslinesize: treaty.surplusLineSize
                            ? parseFloat(treaty.surplusLineSize)
                            : undefined,
                        nooflines: treaty.noOfLines
                            ? parseInt(treaty.noOfLines)
                            : undefined,
                        surplustotalcapacity: treaty.surplusTotalCapacity
                            ? parseFloat(treaty.surplusTotalCapacity)
                            : undefined,
                        reinsurerdistribution: treaty.reinsurers.map((r) => ({
                            reinsurercode: r.reinsurer,
                            reinsurerrole: r.role,
                            participationpercent: r.share / 100,
                            risharesi: r.si || undefined,
                            ogrpremium: r.ogr || undefined,
                            facpremium: r.netPremium,
                            commissiontype: 'fixed',
                            commissionpercentage:
                                r.commissionType === 'percent'
                                    ? r.commissionPercent / 100
                                    : undefined,
                            commissionamount:
                                r.commissionType === 'amount'
                                    ? r.commissionAmount
                                    : undefined,
                            brokeragepaidby: r.broker ? 'BROKER' : 'REINSURER',
                            brokercode: r.broker ?? undefined,
                            settlementwith: r.settlementWith,
                            ppwdate: r.ppwDate,
                        })),
                    })),
                })),
            }
        }

        return base
    }

    const queryClient = useQueryClient()
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [reviewErrors, setReviewErrors] = useState<string[]>([])

    const validateForReview = (): string[] => {
        const errors: string[] = []

        // Mixed SI split validation
        if (treatyType === 'mixed' && facCase?.totalfacsi) {
            const propSI = parseFloat(proportionateSA) || 0
            const npSI = parseFloat(nonProportionateSA) || 0
            if (Math.abs(propSI + npSI - facCase.totalfacsi) > 0.01) {
                errors.push(
                    `Mixed: Proportionate SI (${formatSI(propSI)}) + Non-Proportionate SI (${formatSI(npSI)}) must equal Total FAC SI (${formatSI(facCase.totalfacsi)}).`
                )
            }
        }

        // Proportionate validations
        if (treatyType === 'proportionate' || treatyType === 'mixed') {
            if (propReinsurers.length === 0) {
                errors.push(
                    'Proportionate: at least one reinsurer is required.'
                )
            } else {
                const totalShare = propReinsurers.reduce(
                    (s, r) => s + r.share,
                    0
                )
                if (Math.abs(totalShare - 100) > 0.01) {
                    errors.push(
                        `Proportionate: total reinsurer share is ${totalShare.toFixed(2)}% — must equal 100%.`
                    )
                }
            }
        }

        // Non-Proportionate validations
        if (treatyType === 'non_proportionate' || treatyType === 'mixed') {
            if (npLayers.length === 0) {
                errors.push(
                    'Non-Proportionate: at least one layer is required.'
                )
            } else {
                // Total layer limits validation
                if (npTotalSI > 0 && npTotalAllocatedLimits > npTotalSI) {
                    errors.push(
                        `Non-Proportionate: total layer limits (${formatSI(npTotalAllocatedLimits)}) exceed Total SI (${formatSI(npTotalSI)}).`
                    )
                }
                npLayers.forEach((layer) => {
                    const lLabel = `Layer ${layer.layerNumber}`
                    if (layer.treaties.length === 0) {
                        errors.push(
                            `${lLabel}: at least one treaty is required.`
                        )
                        return
                    }
                    layer.treaties.forEach((treaty, tIdx) => {
                        const tLabel = `${lLabel}, Treaty ${tIdx + 1}`
                        if (!treaty.treatyType) {
                            errors.push(`${tLabel}: treaty type is required.`)
                        }
                        if (
                            TREATY_TYPES_REQUIRING_CESSION.includes(
                                treaty.treatyType
                            ) &&
                            !treaty.cessionPercentage
                        ) {
                            errors.push(
                                `${tLabel}: cession % is required for ${treaty.treatyType}.`
                            )
                        }
                        if (treaty.reinsurers.length === 0) {
                            errors.push(
                                `${tLabel}: at least one reinsurer is required.`
                            )
                        } else {
                            const totalShare = treaty.reinsurers.reduce(
                                (s, r) => s + r.share,
                                0
                            )
                            if (Math.abs(totalShare - 100) > 0.01) {
                                errors.push(
                                    `${tLabel}: total reinsurer share is ${totalShare.toFixed(2)}% — must equal 100%.`
                                )
                            }
                        }
                    })
                })
            }
        }

        return errors
    }
    const [showReview, setShowReview] = useState(false)
    useEffect(() => {
        setPropReinsurers(oldpropReinsurers)
        setNpLayers(npOldLayers)
    }, [treatyType])

    const handleSaveAsDraft = async () => {
        try {
            setIsSubmitting(true)
            await facultativeArrangementService.processFacPlacement(
                buildFacPayload('DRAFT')
            )
            await queryClient.invalidateQueries({
                queryKey: queryKeys.reinsurance.facultative.list({}),
            })
            onClose()
        } catch {
            // error handled by apiClient interceptor
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleConfirmPlace = async () => {
        try {
            setIsSubmitting(true)
            await facultativeArrangementService.processFacPlacement(
                buildFacPayload('PLACED')
            )
            await queryClient.invalidateQueries({
                queryKey: queryKeys.reinsurance.facultative.list({}),
            })
            onClose()
        } catch {
            // error handled by apiClient interceptor
        } finally {
            setIsSubmitting(false)
        }
    }

    const isViewOnly =
        facCase?.status === 'PLACED' || facCase?.status === 'PLCD'

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
            {/* Backdrop - click to close */}
            <div className="absolute inset-0" onClick={onClose} />
            {/* Right-side Drawer - Wider */}
            <div className="relative bg-white dark:bg-slate-900 w-full max-w-5xl h-full shadow-2xl flex flex-col animate-slide-in-right">
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2">
                        {showReview && !isViewOnly && (
                            <button
                                type="button"
                                onClick={() => setShowReview(false)}
                                className="p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                title="Back"
                            >
                                <ChevronLeft className="w-5 h-5" />
                            </button>
                        )}
                        <div>
                            <h1 className="text-sm font-bold text-slate-900 dark:text-white">
                                {showReview
                                    ? isViewOnly
                                        ? 'View Placement'
                                        : t(
                                              'reinsurance.pages.facultative.reviewPlacement',
                                              'Review Placement'
                                          )
                                    : t(
                                          'reinsurance.pages.facultative.addNew',
                                          'Facultative Placement'
                                      )}
                            </h1>
                            {showReview && (
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {isViewOnly
                                        ? 'Placement confirmed — view only'
                                        : 'Verify all details before confirming placement'}
                                </p>
                            )}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                        title="Close"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>
                {/* Review Screen */}
                {showReview && (
                    <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
                        {/* Policy Info */}
                        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg px-4 py-3 grid grid-cols-4 gap-3">
                            <div>
                                <p className="text-xs text-slate-400 dark:text-slate-500">
                                    Policy / Quotation
                                </p>
                                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                                    {facCase?.policyid ??
                                        facCase?.quotationid ??
                                        '—'}
                                </p>
                                {facCase?.customername && (
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {facCase.customername}
                                    </p>
                                )}
                            </div>
                            <div>
                                <p className="text-xs text-slate-400 dark:text-slate-500">
                                    Program
                                </p>
                                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                                    {facCase?.programcode ?? '—'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-400 dark:text-slate-500">
                                    Total FAC SI
                                </p>
                                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                                    {facCase?.totalfacsi != null
                                        ? formatSI(facCase.totalfacsi)
                                        : '—'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-400 dark:text-slate-500">
                                    OGR Premium
                                </p>
                                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                                    {facCase?.totalogrpremium != null
                                        ? formatSI(facCase.totalogrpremium)
                                        : '—'}
                                </p>
                            </div>
                        </div>

                        {/* Treaty Type Badge */}
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                                Placement Type
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800">
                                {treatyType === 'proportionate'
                                    ? 'Proportionate'
                                    : treatyType === 'non_proportionate'
                                      ? 'Non-Proportionate'
                                      : 'Mixed'}
                            </span>
                        </div>

                        {/* PROP Distribution Review */}
                        {(treatyType === 'proportionate' ||
                            treatyType === 'mixed') &&
                            propReinsurers.length > 0 && (
                                <div>
                                    <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                                        Proportionate Distribution
                                    </h3>
                                    <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                                        <table className="w-full text-xs">
                                            <thead>
                                                <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                                                    {[
                                                        '#',
                                                        'Reinsurer',
                                                        'Broker',
                                                        'Settlement',
                                                        'Share',
                                                        'SI',
                                                        'OGR Prem',
                                                        'Net Prem',
                                                        'Earning/Funding',
                                                        'Commission',
                                                        'PPW Date',
                                                    ].map((h) => (
                                                        <th
                                                            key={h}
                                                            className="text-left px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 uppercase whitespace-nowrap"
                                                        >
                                                            {h}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                                {propReinsurers.map((r) => {
                                                    const efValue =
                                                        r.ogr - r.netPremium
                                                    const isEarning =
                                                        r.netPremium <= r.ogr
                                                    return (
                                                        <tr
                                                            key={r.id}
                                                            className={
                                                                r.role ===
                                                                'leader'
                                                                    ? 'bg-primary-50/30 dark:bg-primary-900/10'
                                                                    : ''
                                                            }
                                                        >
                                                            <td className="px-3 py-2 text-slate-500 dark:text-slate-400">
                                                                <span
                                                                    className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium ${r.role === 'leader' ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400'}`}
                                                                >
                                                                    {r.role ===
                                                                    'leader'
                                                                        ? 'Leader'
                                                                        : 'Follower'}
                                                                </span>
                                                            </td>
                                                            <td className="px-3 py-2 font-medium text-slate-900 dark:text-white">
                                                                {r.reinsurerName ||
                                                                    r.reinsurer}
                                                            </td>
                                                            <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                                                {r.brokerName ||
                                                                    'No Broker'}
                                                            </td>
                                                            <td className="px-3 py-2 text-slate-600 dark:text-slate-400 capitalize">
                                                                {
                                                                    r.settlementWith
                                                                }
                                                            </td>
                                                            <td className="px-3 py-2 font-medium text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                                                                {r.share}%
                                                            </td>
                                                            <td className="px-3 py-2 text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                                                                {formatSI(r.si)}
                                                            </td>
                                                            <td className="px-3 py-2 text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                                                                {formatSI(
                                                                    r.ogr
                                                                )}
                                                            </td>
                                                            <td className="px-3 py-2 text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                                                                {formatSI(
                                                                    r.netPremium
                                                                )}
                                                            </td>
                                                            <td className="px-3 py-2 whitespace-nowrap">
                                                                <div className="flex flex-col items-start gap-0.5">
                                                                    <span
                                                                        className={`text-xs tabular-nums font-semibold ${isEarning ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}
                                                                    >
                                                                        {isEarning
                                                                            ? '+'
                                                                            : '-'}
                                                                        {formatSI(
                                                                            Math.abs(
                                                                                efValue
                                                                            )
                                                                        )}
                                                                    </span>
                                                                    <span
                                                                        className={`text-[10px] ${isEarning ? 'text-emerald-500 dark:text-emerald-500' : 'text-rose-500 dark:text-rose-500'}`}
                                                                    >
                                                                        {isEarning
                                                                            ? 'Earning'
                                                                            : 'Funding'}
                                                                    </span>
                                                                </div>
                                                            </td>
                                                            <td className="px-3 py-2 text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                                                                {formatSI(
                                                                    r.commissionType ===
                                                                        'percent'
                                                                        ? (r.commissionPercent /
                                                                              100) *
                                                                              r.netPremium
                                                                        : r.commissionAmount
                                                                )}
                                                            </td>
                                                            <td className="px-3 py-2 text-slate-900 dark:text-white whitespace-nowrap">
                                                                {formatDisplayDate(
                                                                    r.ppwDate
                                                                )}
                                                            </td>
                                                        </tr>
                                                    )
                                                })}
                                            </tbody>
                                            <tfoot>
                                                <tr className="bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700 font-semibold">
                                                    <td
                                                        colSpan={4}
                                                        className="px-3 py-2 text-xs text-slate-600 dark:text-slate-400"
                                                    >
                                                        Total
                                                    </td>
                                                    <td className="px-3 py-2 text-xs tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                                                        {propReinsurers.reduce(
                                                            (s, r) =>
                                                                s + r.share,
                                                            0
                                                        )}
                                                        %
                                                    </td>
                                                    <td className="px-3 py-2 text-xs tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                                                        {formatSI(
                                                            propReinsurers.reduce(
                                                                (s, r) =>
                                                                    s + r.si,
                                                                0
                                                            )
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-2 text-xs tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                                                        {formatSI(
                                                            propReinsurers.reduce(
                                                                (s, r) =>
                                                                    s + r.ogr,
                                                                0
                                                            )
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-2 text-xs tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                                                        {formatSI(
                                                            propReinsurers.reduce(
                                                                (s, r) =>
                                                                    s +
                                                                    r.netPremium,
                                                                0
                                                            )
                                                        )}
                                                    </td>
                                                    <td colSpan={3} />
                                                </tr>
                                            </tfoot>
                                        </table>
                                    </div>
                                </div>
                            )}

                        {/* Non-Prop Review */}
                        {(treatyType === 'non_proportionate' ||
                            treatyType === 'mixed') &&
                            npLayers.length > 0 && (
                                <div>
                                    <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                                        Non-Proportionate Distribution
                                    </h3>
                                    <div className="space-y-3">
                                        {npLayers.map((layer) => {
                                            const layerOGR =
                                                npSectionOGR > 0 &&
                                                parseFloat(nonProportionateSA) >
                                                    0
                                                    ? layer.limit *
                                                      (npSectionOGR /
                                                          parseFloat(
                                                              nonProportionateSA
                                                          ))
                                                    : 0
                                            return (
                                                <div
                                                    key={layer.id}
                                                    className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden"
                                                >
                                                    {/* Layer header */}
                                                    <div className="bg-slate-50 dark:bg-slate-800 px-3 py-2 flex items-center gap-3 flex-wrap border-b border-slate-200 dark:border-slate-700">
                                                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                                            Layer{' '}
                                                            {layer.layerNumber}
                                                        </span>
                                                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800">
                                                            {formatSI(
                                                                layer.limit
                                                            )}{' '}
                                                            XS{' '}
                                                            {formatSI(
                                                                layer.deductible
                                                            )}
                                                        </span>
                                                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                                                            SI:{' '}
                                                            {formatSI(
                                                                layer.limit
                                                            )}
                                                        </span>
                                                        {layerOGR > 0 && (
                                                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                                                OGR:{' '}
                                                                {formatSI(
                                                                    layerOGR
                                                                )}
                                                            </span>
                                                        )}
                                                    </div>
                                                    {/* Treaties */}
                                                    {layer.treaties.map(
                                                        (treaty, tIdx) => (
                                                            <div
                                                                key={treaty.id}
                                                                className="border-b border-slate-100 dark:border-slate-700 last:border-0"
                                                            >
                                                                {/* Treaty sub-header */}
                                                                <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50/50 dark:bg-slate-800/30 flex-wrap">
                                                                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                                                        Treaty{' '}
                                                                        {tIdx +
                                                                            1}
                                                                    </span>
                                                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800">
                                                                        {treatyTypeOptions.find(
                                                                            (
                                                                                o
                                                                            ) =>
                                                                                o.value ===
                                                                                treaty.treatyType
                                                                        )
                                                                            ?.label ??
                                                                            treaty.treatyType}
                                                                    </span>
                                                                    {treaty.cessionPercentage && (
                                                                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                                                            Cession:{' '}
                                                                            <span className="font-medium text-slate-700 dark:text-slate-300">
                                                                                {
                                                                                    treaty.cessionPercentage
                                                                                }

                                                                                %
                                                                            </span>
                                                                        </span>
                                                                    )}
                                                                    {treaty.maxCessionLimit && (
                                                                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                                                            Max
                                                                            Cession
                                                                            Limit:{' '}
                                                                            <span className="font-medium text-slate-700 dark:text-slate-300">
                                                                                {formatSI(
                                                                                    Number(
                                                                                        treaty.maxCessionLimit
                                                                                    )
                                                                                )}
                                                                            </span>
                                                                        </span>
                                                                    )}
                                                                    {treaty.retentionAmount && (
                                                                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                                                            Retention:{' '}
                                                                            <span className="font-medium text-slate-700 dark:text-slate-300">
                                                                                {formatSI(
                                                                                    Number(
                                                                                        treaty.retentionAmount
                                                                                    )
                                                                                )}
                                                                            </span>
                                                                        </span>
                                                                    )}
                                                                    {treaty.surplusLineSize && (
                                                                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                                                            Line
                                                                            Size:{' '}
                                                                            <span className="font-medium text-slate-700 dark:text-slate-300">
                                                                                {formatSI(
                                                                                    Number(
                                                                                        treaty.surplusLineSize
                                                                                    )
                                                                                )}
                                                                            </span>
                                                                        </span>
                                                                    )}
                                                                    {treaty.noOfLines && (
                                                                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                                                            Lines:{' '}
                                                                            <span className="font-medium text-slate-700 dark:text-slate-300">
                                                                                {
                                                                                    treaty.noOfLines
                                                                                }
                                                                            </span>
                                                                        </span>
                                                                    )}
                                                                    {treaty.surplusTotalCapacity && (
                                                                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                                                            Capacity:{' '}
                                                                            <span className="font-medium text-slate-700 dark:text-slate-300">
                                                                                {formatSI(
                                                                                    Number(
                                                                                        treaty.surplusTotalCapacity
                                                                                    )
                                                                                )}
                                                                            </span>
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                {/* Reinsurers table */}
                                                                {treaty
                                                                    .reinsurers
                                                                    .length >
                                                                0 ? (
                                                                    <div className="overflow-x-auto">
                                                                        <table className="w-full text-xs">
                                                                            <thead>
                                                                                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-700">
                                                                                    {[
                                                                                        '#',
                                                                                        'Reinsurer',
                                                                                        'Broker',
                                                                                        'Settlement',
                                                                                        'Share',
                                                                                        'SI',
                                                                                        'OGR Prem',
                                                                                        'Net Prem',
                                                                                        'Earning/Funding',
                                                                                        'Commission',
                                                                                        'PPW Date',
                                                                                    ].map(
                                                                                        (
                                                                                            h
                                                                                        ) => (
                                                                                            <th
                                                                                                key={
                                                                                                    h
                                                                                                }
                                                                                                className="text-left px-3 py-1.5 font-semibold text-slate-500 dark:text-slate-400 uppercase whitespace-nowrap text-[10px]"
                                                                                            >
                                                                                                {
                                                                                                    h
                                                                                                }
                                                                                            </th>
                                                                                        )
                                                                                    )}
                                                                                </tr>
                                                                            </thead>
                                                                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                                                                {treaty.reinsurers.map(
                                                                                    (
                                                                                        r
                                                                                    ) => {
                                                                                        const efValue =
                                                                                            r.ogr -
                                                                                            r.netPremium
                                                                                        const isEarning =
                                                                                            r.netPremium <=
                                                                                            r.ogr
                                                                                        return (
                                                                                            <tr
                                                                                                key={
                                                                                                    r.id
                                                                                                }
                                                                                                className={
                                                                                                    r.role ===
                                                                                                    'leader'
                                                                                                        ? 'bg-primary-50/20 dark:bg-primary-900/10'
                                                                                                        : ''
                                                                                                }
                                                                                            >
                                                                                                <td className="px-3 py-1.5">
                                                                                                    <span
                                                                                                        className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium ${r.role === 'leader' ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400'}`}
                                                                                                    >
                                                                                                        {r.role ===
                                                                                                        'leader'
                                                                                                            ? 'Leader'
                                                                                                            : 'Follower'}
                                                                                                    </span>
                                                                                                </td>
                                                                                                <td className="px-3 py-1.5 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                                                                                                    {r.reinsurerName ||
                                                                                                        r.reinsurer}
                                                                                                </td>
                                                                                                <td className="px-3 py-1.5 text-slate-600 dark:text-slate-400">
                                                                                                    {r.brokerName ||
                                                                                                        'No Broker'}
                                                                                                </td>
                                                                                                <td className="px-3 py-1.5 text-slate-600 dark:text-slate-400 capitalize">
                                                                                                    {
                                                                                                        r.settlementWith
                                                                                                    }
                                                                                                </td>
                                                                                                <td className="px-3 py-1.5 font-medium text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                                                                                                    {
                                                                                                        r.share
                                                                                                    }

                                                                                                    %
                                                                                                </td>
                                                                                                <td className="px-3 py-1.5 text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                                                                                                    {formatSI(
                                                                                                        r.si
                                                                                                    )}
                                                                                                </td>
                                                                                                <td className="px-3 py-1.5 text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                                                                                                    {formatSI(
                                                                                                        r.ogr
                                                                                                    )}
                                                                                                </td>
                                                                                                <td className="px-3 py-1.5 text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                                                                                                    {formatSI(
                                                                                                        r.netPremium
                                                                                                    )}
                                                                                                </td>
                                                                                                <td className="px-3 py-1.5 whitespace-nowrap">
                                                                                                    <div className="flex flex-col items-start gap-0.5">
                                                                                                        <span
                                                                                                            className={`text-xs tabular-nums font-semibold ${isEarning ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}
                                                                                                        >
                                                                                                            {isEarning
                                                                                                                ? '+'
                                                                                                                : '-'}
                                                                                                            {formatSI(
                                                                                                                Math.abs(
                                                                                                                    efValue
                                                                                                                )
                                                                                                            )}
                                                                                                        </span>
                                                                                                        <span
                                                                                                            className={`text-[10px] ${isEarning ? 'text-emerald-500' : 'text-rose-500'}`}
                                                                                                        >
                                                                                                            {isEarning
                                                                                                                ? 'Earning'
                                                                                                                : 'Funding'}
                                                                                                        </span>
                                                                                                    </div>
                                                                                                </td>
                                                                                                <td className="px-3 py-1.5 text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                                                                                                    {formatSI(
                                                                                                        r.commissionType ===
                                                                                                            'percent'
                                                                                                            ? (r.commissionPercent /
                                                                                                                  100) *
                                                                                                                  r.netPremium
                                                                                                            : r.commissionAmount
                                                                                                    )}
                                                                                                </td>
                                                                                                <td className="px-3 py-1.5 text-slate-900 dark:text-white whitespace-nowrap">
                                                                                                    {r.ppwDate
                                                                                                        ? formatDisplayDate(
                                                                                                              r.ppwDate
                                                                                                          )
                                                                                                        : '—'}
                                                                                                </td>
                                                                                            </tr>
                                                                                        )
                                                                                    }
                                                                                )}
                                                                            </tbody>
                                                                            <tfoot>
                                                                                <tr className="bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700 font-semibold">
                                                                                    <td
                                                                                        colSpan={
                                                                                            4
                                                                                        }
                                                                                        className="px-3 py-1.5 text-[10px] text-slate-600 dark:text-slate-400"
                                                                                    >
                                                                                        Total
                                                                                    </td>
                                                                                    <td className="px-3 py-1.5 text-xs tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                                                                                        {treaty.reinsurers.reduce(
                                                                                            (
                                                                                                s,
                                                                                                r
                                                                                            ) =>
                                                                                                s +
                                                                                                r.share,
                                                                                            0
                                                                                        )}

                                                                                        %
                                                                                    </td>
                                                                                    <td className="px-3 py-1.5 text-xs tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                                                                                        {formatSI(
                                                                                            treaty.reinsurers.reduce(
                                                                                                (
                                                                                                    s,
                                                                                                    r
                                                                                                ) =>
                                                                                                    s +
                                                                                                    r.si,
                                                                                                0
                                                                                            )
                                                                                        )}
                                                                                    </td>
                                                                                    <td className="px-3 py-1.5 text-xs tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                                                                                        {formatSI(
                                                                                            treaty.reinsurers.reduce(
                                                                                                (
                                                                                                    s,
                                                                                                    r
                                                                                                ) =>
                                                                                                    s +
                                                                                                    r.ogr,
                                                                                                0
                                                                                            )
                                                                                        )}
                                                                                    </td>
                                                                                    <td className="px-3 py-1.5 text-xs tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                                                                                        {formatSI(
                                                                                            treaty.reinsurers.reduce(
                                                                                                (
                                                                                                    s,
                                                                                                    r
                                                                                                ) =>
                                                                                                    s +
                                                                                                    r.netPremium,
                                                                                                0
                                                                                            )
                                                                                        )}
                                                                                    </td>
                                                                                    <td
                                                                                        colSpan={
                                                                                            3
                                                                                        }
                                                                                    />
                                                                                </tr>
                                                                            </tfoot>
                                                                        </table>
                                                                    </div>
                                                                ) : (
                                                                    <p className="px-3 py-2 text-[10px] text-slate-400 dark:text-slate-500 italic">
                                                                        No
                                                                        reinsurers
                                                                        added
                                                                        for this
                                                                        treaty.
                                                                    </p>
                                                                )}
                                                            </div>
                                                        )
                                                    )}
                                                    {layer.treaties.length ===
                                                        0 && (
                                                        <p className="px-3 py-2 text-[10px] text-slate-400 dark:text-slate-500 italic">
                                                            No treaties added
                                                            for this layer.
                                                        </p>
                                                    )}
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            )}

                        {/* Empty state */}
                        {propReinsurers.length === 0 &&
                            npLayers.length === 0 && (
                                <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-slate-500">
                                    <p className="text-sm">
                                        No placement details to review.
                                    </p>
                                </div>
                            )}
                    </div>
                )}
                {/* Scrollable Content */}
                {!showReview && (
                    <div className="flex-1 overflow-y-auto px-4 py-3">
                        {/* Info Bar */}
                        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg px-3 py-2.5 mb-3">
                            <div className="grid grid-cols-4 gap-3">
                                <div>
                                    <div className="text-xs text-slate-400 dark:text-slate-500">
                                        Policy / Quotation
                                    </div>
                                    <div className="text-xs font-medium text-slate-900 dark:text-white leading-tight">
                                        {facCase?.policyid ??
                                            facCase?.quotationid ??
                                            facCase?.proposalid ??
                                            '—'}
                                    </div>
                                    {facCase?.customername && (
                                        <div className="text-xs text-slate-500 dark:text-slate-400 leading-tight">
                                            {facCase.customername}
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <div className="text-xs text-slate-400 dark:text-slate-500">
                                        Transaction
                                    </div>
                                    <div className="text-xs font-medium text-slate-900 dark:text-white leading-tight">
                                        {facCase?.transactioncode
                                            ? getTransactionLabel(
                                                  facCase.transactioncode
                                              )
                                            : '—'}
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400 leading-tight">
                                        {formatDate(facCase?.addeddate)}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-slate-400 dark:text-slate-500">
                                        SI
                                    </div>
                                    <div className="text-xs font-medium text-slate-900 dark:text-white leading-tight">
                                        FAC:{' '}
                                        {formatSI(facCase?.totalfacsi ?? null)}
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400 leading-tight">
                                        Total:{' '}
                                        {formatSI(facCase?.totalsi ?? null)}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-slate-400 dark:text-slate-500">
                                        Ageing
                                    </div>
                                    <div className="text-xs font-medium text-slate-900 dark:text-white leading-tight">
                                        {calcAgeing(facCase?.addeddate)}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Treaty Type Selection */}
                        <div className="mb-4">
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                                {t(
                                    'reinsurance.pages.facultative.treatyType',
                                    'Placement Type'
                                )}
                            </div>
                            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700/50 rounded-lg p-1 w-fit">
                                {(
                                    [
                                        {
                                            value: 'proportionate',
                                            label: t(
                                                'reinsurance.pages.facultative.proportionate',
                                                'Proportionate'
                                            ),
                                        },
                                        {
                                            value: 'non_proportionate',
                                            label: t(
                                                'reinsurance.pages.facultative.nonProportionate',
                                                'Non-Proportionate'
                                            ),
                                        },
                                        {
                                            value: 'mixed',
                                            label: t(
                                                'reinsurance.pages.facultative.mixed',
                                                'Mixed'
                                            ),
                                        },
                                    ] as { value: TreatyType; label: string }[]
                                ).map((opt) => (
                                    <button
                                        key={opt.value}
                                        onClick={() => setTreatyType(opt.value)}
                                        className={`px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                                            treatyType === opt.value
                                                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Mixed SI split */}
                        {treatyType === 'mixed' &&
                            (() => {
                                const propSI = parseFloat(proportionateSA) || 0
                                const npSI = parseFloat(nonProportionateSA) || 0
                                const totalSI = propSI + npSI
                                const facSI = facCase?.totalfacsi ?? 0
                                const isMatch =
                                    facSI > 0 &&
                                    Math.abs(totalSI - facSI) < 0.01
                                const hasValues = propSI > 0 || npSI > 0
                                return (
                                    <div className="mb-4 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                                        <div className="flex items-end gap-4">
                                            <div>
                                                <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                    Proportionate SI
                                                </label>
                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    value={proportionateSA}
                                                    onChange={(e) =>
                                                        setProportionateSA(
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder="0"
                                                    className="w-44 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                    Non-Proportionate SI
                                                </label>
                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    value={nonProportionateSA}
                                                    onChange={(e) =>
                                                        setNonProportionateSA(
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder="0"
                                                    className="w-44 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden"
                                                />
                                            </div>
                                            {hasValues && (
                                                <div className="pb-0.5">
                                                    <p className="text-[10px] text-slate-400 dark:text-slate-500 mb-0.5">
                                                        Total / FAC SI
                                                    </p>
                                                    <p
                                                        className={`text-xs font-semibold tabular-nums ${isMatch ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}
                                                    >
                                                        {formatSI(totalSI)} /{' '}
                                                        {formatSI(facSI)}
                                                        {isMatch
                                                            ? ' ✓'
                                                            : ` (${formatSI(Math.abs(facSI - totalSI))} ${totalSI > facSI ? 'over' : 'remaining'})`}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )
                            })()}

                        {/* ==================== PROPORTIONATE SECTION ==================== */}
                        {(treatyType === 'proportionate' ||
                            treatyType === 'mixed') && (
                            <div className="mb-4">
                                <div className="flex items-center gap-2 mb-2 flex-wrap">
                                    <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                        {t(
                                            'reinsurance.pages.facultative.proportionateDistribution',
                                            'Proportionate Facultative Distribution'
                                        )}
                                    </h2>
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800">
                                        SI:{' '}
                                        {proportionateSA
                                            ? Number(proportionateSA)
                                            : '—'}
                                    </span>
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                        OGR Prem:{' '}
                                        {propSectionOGR > 0
                                            ? formatSI(propSectionOGR)
                                            : '—'}
                                    </span>
                                </div>

                                {/* Facultative Distribution Form */}
                                {!isShareComplete && (
                                    <div className="border border-slate-200 dark:border-slate-700 rounded-lg mb-3 bg-slate-50 dark:bg-slate-800/50">
                                        <div className="flex items-center px-3 py-2 border-b border-slate-100 dark:border-slate-700 rounded-t-lg">
                                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                                {editingPropReinsurerId
                                                    ? t(
                                                          'reinsurance.pages.facultative.editDistribution',
                                                          'Edit Distribution'
                                                      )
                                                    : t(
                                                          'reinsurance.pages.facultative.facultativeDistribution',
                                                          'Facultative Distribution'
                                                      )}
                                            </span>
                                        </div>
                                        <div className="px-3 pb-2 pt-2">
                                            {/* Duplicate combination error */}
                                            {propFormErrors.duplicate && (
                                                <div className="mb-3 p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                                                    <p className="text-red-600 dark:text-red-400 text-xs">
                                                        {
                                                            propFormErrors.duplicate
                                                        }
                                                    </p>
                                                </div>
                                            )}
                                            {/* Role Toggle */}
                                            <div className="flex items-center gap-2 mb-2">
                                                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700/50 rounded-md p-0.5">
                                                    {(
                                                        [
                                                            'leader',
                                                            'follower',
                                                        ] as const
                                                    ).map((role) => (
                                                        <button
                                                            key={role}
                                                            onClick={() =>
                                                                setPropRole(
                                                                    role
                                                                )
                                                            }
                                                            className={`px-3 py-1 rounded text-xs font-medium transition-all cursor-pointer capitalize ${propRole === role ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400'}`}
                                                        >
                                                            {role}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            {/* Row 1: Reinsurer | Broker | Settlement With */}
                                            <div className="grid grid-cols-3 gap-2 mb-2">
                                                <div>
                                                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                        Reinsurer{' '}
                                                        <span className="text-red-500">
                                                            *
                                                        </span>
                                                    </label>
                                                    <Select
                                                        value={propReinsurer}
                                                        onChange={(v) => {
                                                            setPropReinsurer(
                                                                v as string
                                                            )
                                                            if (
                                                                propFormErrors.reinsurer
                                                            )
                                                                setPropFormErrors(
                                                                    (p) => {
                                                                        const {
                                                                            reinsurer,
                                                                            ...r
                                                                        } = p
                                                                        return r
                                                                    }
                                                                )
                                                        }}
                                                        options={
                                                            reinsurerOptions
                                                        }
                                                        placeholder="Select"
                                                        searchable
                                                        size="sm"
                                                        minWidth={120}
                                                    />
                                                    {propFormErrors.reinsurer && (
                                                        <p className="text-red-500 text-xs mt-0.5">
                                                            {
                                                                propFormErrors.reinsurer
                                                            }
                                                        </p>
                                                    )}
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                        Broker
                                                    </label>
                                                    <Select
                                                        value={
                                                            propBroker as string
                                                        }
                                                        onChange={(v) =>
                                                            setPropBroker(
                                                                v as string
                                                            )
                                                        }
                                                        options={brokerOptions}
                                                        placeholder="Select"
                                                        searchable
                                                        size="sm"
                                                        minWidth={120}
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                        Settlement With
                                                    </label>
                                                    <Select
                                                        value={
                                                            propSettlementWith
                                                        }
                                                        onChange={(v) =>
                                                            setPropSettlementWith(
                                                                v as
                                                                    | 'reinsurer'
                                                                    | 'broker'
                                                            )
                                                        }
                                                        options={
                                                            settlementWithOptions
                                                        }
                                                        placeholder="Select"
                                                        size="sm"
                                                        minWidth={120}
                                                        disabled={!propBroker}
                                                    />
                                                </div>
                                            </div>
                                            {/* Row 2: Share(+SI) | OGR Premium | Net Premium */}
                                            <div className="grid grid-cols-3 gap-2 mb-2">
                                                <div>
                                                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                        Share (%){' '}
                                                        <span className="text-red-500">
                                                            *
                                                        </span>
                                                    </label>
                                                    <div
                                                        className={`flex items-stretch border rounded-lg overflow-hidden ${propFormErrors.share ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'}`}
                                                    >
                                                        <input
                                                            type="number"
                                                            value={propShare}
                                                            min={0}
                                                            max={100}
                                                            onChange={(e) => {
                                                                const v =
                                                                    e.target
                                                                        .value
                                                                if (
                                                                    v === '' ||
                                                                    (parseFloat(
                                                                        v
                                                                    ) >= 0 &&
                                                                        parseFloat(
                                                                            v
                                                                        ) <=
                                                                            100)
                                                                ) {
                                                                    setPropShare(
                                                                        v
                                                                    )
                                                                    if (
                                                                        propFormErrors.share
                                                                    )
                                                                        setPropFormErrors(
                                                                            (
                                                                                p
                                                                            ) => {
                                                                                const {
                                                                                    share,
                                                                                    ...r
                                                                                } =
                                                                                    p
                                                                                return r
                                                                            }
                                                                        )
                                                                }
                                                            }}
                                                            placeholder="0–100"
                                                            className="no-spinner w-16 px-2 py-2 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:ring-0 outline-hidden border-r border-slate-200 dark:border-slate-700 shrink-0"
                                                        />
                                                        <div className="flex-1 px-2 py-2 bg-slate-50 dark:bg-slate-700/50 text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                                                            {calcPropSI > 0 ? (
                                                                calcPropSI.toLocaleString(
                                                                    'en-IN'
                                                                )
                                                            ) : (
                                                                <span className="text-slate-300 dark:text-slate-600">
                                                                    SI
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    {propFormErrors.share && (
                                                        <p className="text-red-500 text-xs mt-0.5">
                                                            {
                                                                propFormErrors.share
                                                            }
                                                        </p>
                                                    )}
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                        OGR Premium
                                                    </label>
                                                    <input
                                                        type="text"
                                                        readOnly
                                                        disabled
                                                        value={
                                                            calcPropOGR
                                                                ? calcPropOGR.toLocaleString(
                                                                      'en-IN'
                                                                  )
                                                                : ''
                                                        }
                                                        placeholder="Auto"
                                                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-500 dark:text-slate-400 cursor-not-allowed"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                        Net Premium{' '}
                                                        <span className="text-red-500">
                                                            *
                                                        </span>
                                                    </label>
                                                    <input
                                                        type="number"
                                                        value={propNetPremium}
                                                        onChange={(e) => {
                                                            setPropNetPremium(
                                                                e.target.value
                                                            )
                                                            if (
                                                                propFormErrors.netPremium
                                                            )
                                                                setPropFormErrors(
                                                                    (p) => {
                                                                        const {
                                                                            netPremium,
                                                                            ...r
                                                                        } = p
                                                                        return r
                                                                    }
                                                                )
                                                        }}
                                                        placeholder="0.00"
                                                        className={`no-spinner w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden ${propFormErrors.netPremium ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'}`}
                                                    />
                                                    {propFormErrors.netPremium && (
                                                        <p className="text-red-500 text-xs mt-0.5">
                                                            {
                                                                propFormErrors.netPremium
                                                            }
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            {/* Row 3: Commission Type | Commission % or Amount | PPW Date */}
                                            <div className="grid grid-cols-3 gap-2">
                                                <div>
                                                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                        Commission Type
                                                    </label>
                                                    <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700/50 rounded-md p-0.5 w-fit">
                                                        {(
                                                            [
                                                                'percent',
                                                                'amount',
                                                            ] as const
                                                        ).map((ct) => (
                                                            <button
                                                                key={ct}
                                                                onClick={() =>
                                                                    setPropCommType(
                                                                        ct
                                                                    )
                                                                }
                                                                className={`px-2.5 py-1 rounded text-xs font-medium transition-all cursor-pointer ${propCommType === ct ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400'}`}
                                                            >
                                                                {ct ===
                                                                'percent'
                                                                    ? 'Percentage(%)'
                                                                    : 'Amount'}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                        {propCommType ===
                                                        'percent'
                                                            ? 'Commission %'
                                                            : 'Commission Amount'}{' '}
                                                        <span className="text-red-500">
                                                            *
                                                        </span>
                                                    </label>
                                                    {propCommType ===
                                                    'percent' ? (
                                                        <input
                                                            type="number"
                                                            value={
                                                                propCommPercent
                                                            }
                                                            onChange={(e) => {
                                                                setPropCommPercent(
                                                                    e.target
                                                                        .value
                                                                )
                                                                if (
                                                                    propFormErrors.commission
                                                                )
                                                                    setPropFormErrors(
                                                                        (p) => {
                                                                            const {
                                                                                commission,
                                                                                ...r
                                                                            } =
                                                                                p
                                                                            return r
                                                                        }
                                                                    )
                                                            }}
                                                            placeholder="0.00"
                                                            className={`no-spinner w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden ${propFormErrors.commission ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'}`}
                                                        />
                                                    ) : (
                                                        <input
                                                            type="number"
                                                            value={
                                                                propCommAmount
                                                            }
                                                            onChange={(e) => {
                                                                setPropCommAmount(
                                                                    e.target
                                                                        .value
                                                                )
                                                                if (
                                                                    propFormErrors.commission
                                                                )
                                                                    setPropFormErrors(
                                                                        (p) => {
                                                                            const {
                                                                                commission,
                                                                                ...r
                                                                            } =
                                                                                p
                                                                            return r
                                                                        }
                                                                    )
                                                            }}
                                                            placeholder="0.00"
                                                            className={`no-spinner w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden ${propFormErrors.commission ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'}`}
                                                        />
                                                    )}
                                                    {propFormErrors.commission && (
                                                        <p className="text-red-500 text-xs mt-0.5">
                                                            {
                                                                propFormErrors.commission
                                                            }
                                                        </p>
                                                    )}
                                                </div>
                                                <div
                                                    ref={ppwContainerRef}
                                                    className="relative"
                                                >
                                                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                        Premium Payment Warranty
                                                        (PPW) Date{' '}
                                                        <span className="text-red-500">
                                                            *
                                                        </span>
                                                    </label>
                                                    <div
                                                        onClick={() => {
                                                            if (
                                                                !isPPWOpen &&
                                                                propPPWDate
                                                            ) {
                                                                const d =
                                                                    new Date(
                                                                        propPPWDate +
                                                                            'T00:00:00'
                                                                    )
                                                                setPPWCalYear(
                                                                    d.getFullYear()
                                                                )
                                                                setPPWCalMonth(
                                                                    d.getMonth()
                                                                )
                                                            }
                                                            setIsPPWOpen(
                                                                !isPPWOpen
                                                            )
                                                            if (
                                                                propFormErrors.ppwDate
                                                            )
                                                                setPropFormErrors(
                                                                    (p) => {
                                                                        const {
                                                                            ppwDate,
                                                                            ...r
                                                                        } = p
                                                                        return r
                                                                    }
                                                                )
                                                        }}
                                                        className={`w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg text-xs flex items-center justify-between cursor-pointer hover:border-primary-400 dark:hover:border-primary-500 transition-colors ${propFormErrors.ppwDate ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'}`}
                                                    >
                                                        <span
                                                            className={
                                                                propPPWDate
                                                                    ? 'text-slate-900 dark:text-white'
                                                                    : 'text-slate-400 dark:text-slate-500'
                                                            }
                                                        >
                                                            {propPPWDate
                                                                ? formatDisplayDate(
                                                                      propPPWDate
                                                                  )
                                                                : 'DD-MMM-YYYY'}
                                                        </span>
                                                        <CalendarDays className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                                    </div>
                                                    {isPPWOpen && (
                                                        <div className="absolute right-0 top-full mt-1 z-50 w-64 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden">
                                                            <div className="p-3">
                                                                <div className="flex items-center justify-between mb-3">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            const d =
                                                                                new Date(
                                                                                    ppwCalYear,
                                                                                    ppwCalMonth -
                                                                                        1
                                                                                )
                                                                            setPPWCalYear(
                                                                                d.getFullYear()
                                                                            )
                                                                            setPPWCalMonth(
                                                                                d.getMonth()
                                                                            )
                                                                        }}
                                                                        className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors"
                                                                    >
                                                                        <ChevronLeft className="w-4 h-4" />
                                                                    </button>
                                                                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                                                                        {
                                                                            PPW_MONTHS[
                                                                                ppwCalMonth
                                                                            ]
                                                                        }{' '}
                                                                        {
                                                                            ppwCalYear
                                                                        }
                                                                    </span>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            const d =
                                                                                new Date(
                                                                                    ppwCalYear,
                                                                                    ppwCalMonth +
                                                                                        1
                                                                                )
                                                                            setPPWCalYear(
                                                                                d.getFullYear()
                                                                            )
                                                                            setPPWCalMonth(
                                                                                d.getMonth()
                                                                            )
                                                                        }}
                                                                        className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors"
                                                                    >
                                                                        <ChevronRight className="w-4 h-4" />
                                                                    </button>
                                                                </div>
                                                                <div className="grid grid-cols-7 gap-0.5 mb-1">
                                                                    {PPW_WEEKDAYS.map(
                                                                        (d) => (
                                                                            <div
                                                                                key={
                                                                                    d
                                                                                }
                                                                                className="h-7 flex items-center justify-center text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase"
                                                                            >
                                                                                {
                                                                                    d
                                                                                }
                                                                            </div>
                                                                        )
                                                                    )}
                                                                </div>
                                                                <div className="grid grid-cols-7 gap-0.5">
                                                                    {getPPWCalDays(
                                                                        ppwCalYear,
                                                                        ppwCalMonth
                                                                    ).map(
                                                                        (
                                                                            date,
                                                                            idx
                                                                        ) => {
                                                                            if (
                                                                                !date
                                                                            )
                                                                                return (
                                                                                    <div
                                                                                        key={`e-${idx}`}
                                                                                        className="h-8"
                                                                                    />
                                                                                )
                                                                            const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
                                                                            const isSelected =
                                                                                propPPWDate ===
                                                                                iso
                                                                            const isToday =
                                                                                new Date().toDateString() ===
                                                                                date.toDateString()
                                                                            return (
                                                                                <button
                                                                                    key={
                                                                                        iso
                                                                                    }
                                                                                    type="button"
                                                                                    onClick={() => {
                                                                                        setPropPPWDate(
                                                                                            iso
                                                                                        )
                                                                                        setIsPPWOpen(
                                                                                            false
                                                                                        )
                                                                                    }}
                                                                                    className={`h-8 text-xs font-medium rounded-lg transition-all ${isSelected ? 'bg-primary-500 dark:bg-primary-600 text-white' : isToday ? 'ring-2 ring-inset ring-primary-400 dark:ring-primary-500 text-primary-600 dark:text-primary-400 font-bold' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50'}`}
                                                                                >
                                                                                    {date.getDate()}
                                                                                </button>
                                                                            )
                                                                        }
                                                                    )}
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center justify-between px-3 py-2 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setPropPPWDate(
                                                                            ''
                                                                        )
                                                                        setIsPPWOpen(
                                                                            false
                                                                        )
                                                                    }}
                                                                    className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                                                >
                                                                    Clear
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const t =
                                                                            new Date()
                                                                        const iso = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
                                                                        setPropPPWDate(
                                                                            iso
                                                                        )
                                                                        setIsPPWOpen(
                                                                            false
                                                                        )
                                                                    }}
                                                                    className="text-xs font-medium text-primary-600 dark:text-primary-400 px-2 py-1 rounded hover:bg-primary-50 dark:hover:bg-slate-700 transition-colors"
                                                                >
                                                                    Today
                                                                </button>
                                                            </div>
                                                        </div>
                                                    )}
                                                    {propFormErrors.ppwDate && (
                                                        <p className="text-red-500 text-xs mt-0.5">
                                                            {
                                                                propFormErrors.ppwDate
                                                            }
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            {/* Bottom action buttons */}
                                            <div className="flex items-center justify-end gap-1.5 pt-2 mt-2 border-t border-slate-100 dark:border-slate-700">
                                                {editingPropReinsurerId && (
                                                    <Button
                                                        variant="outline"
                                                        size="xs"
                                                        onClick={resetPropForm}
                                                    >
                                                        {t(
                                                            'common.cancel',
                                                            'Cancel'
                                                        )}
                                                    </Button>
                                                )}
                                                <Button
                                                    variant="primary"
                                                    size="xs"
                                                    onClick={
                                                        handleAddPropReinsurer
                                                    }
                                                    icon={
                                                        editingPropReinsurerId ? undefined : (
                                                            <Plus />
                                                        )
                                                    }
                                                >
                                                    {editingPropReinsurerId
                                                        ? t(
                                                              'common.save',
                                                              'Save'
                                                          )
                                                        : t(
                                                              'common.addNew',
                                                              'Add New'
                                                          )}
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Facultative Calculation Table */}
                                <div className="mt-3 mb-2">
                                    <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                        {t(
                                            'reinsurance.pages.facultative.facultativeCalculation',
                                            'FACULTATIVE CALCULATION'
                                        )}
                                    </h3>
                                </div>
                                <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                                    <div className="overflow-x-auto">
                                        <table className="w-full">
                                            <colgroup>
                                                <col className="w-[16%]" />{' '}
                                                {/* Reinsurer */}
                                                <col className="w-[12%]" />{' '}
                                                {/* Broker */}
                                                <col className="w-[9%]" />{' '}
                                                {/* Settlement */}
                                                <col className="w-[7%]" />{' '}
                                                {/* Share */}
                                                <col className="w-[11%]" />{' '}
                                                {/* SI */}
                                                <col className="w-[11%]" />{' '}
                                                {/* OGR Prem */}
                                                <col className="w-[11%]" />{' '}
                                                {/* Net Prem */}
                                                <col className="w-[10%]" />{' '}
                                                {/* Commission */}
                                                <col className="w-[11%]" />{' '}
                                                {/* PPW Date */}
                                                <col className="w-[5%]" />{' '}
                                                {/* Actions */}
                                            </colgroup>
                                            <thead>
                                                <tr className="bg-primary-50/50 dark:bg-primary-900/20">
                                                    {[
                                                        'Reinsurer',
                                                        'Broker',
                                                        'Settlement',
                                                        'Share',
                                                        'SI',
                                                        'OGR Prem',
                                                        'Net Prem',
                                                        'Commission',
                                                        'PPW Date',
                                                        '',
                                                    ].map((h) => (
                                                        <th
                                                            key={h}
                                                            className="text-left px-2 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase whitespace-nowrap"
                                                        >
                                                            {h}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-xs">
                                                {propReinsurers.length === 0 ? (
                                                    <tr>
                                                        <td
                                                            colSpan={10}
                                                            className="px-3 py-4 text-center text-xs text-slate-400 dark:text-slate-500"
                                                        >
                                                            No entries yet. Use
                                                            "Add New" to add a
                                                            placement.
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    <>
                                                        {propReinsurers.map(
                                                            (r) => (
                                                                <tr
                                                                    key={r.id}
                                                                    className="hover:bg-slate-50 dark:hover:bg-slate-700/30"
                                                                >
                                                                    <td className="px-2 py-2 max-w-[180px]">
                                                                        <div className="flex items-center gap-1.5">
                                                                            <span
                                                                                title={
                                                                                    r.reinsurerName ||
                                                                                    '—'
                                                                                }
                                                                                className="text-slate-900 dark:text-white truncate block max-w-[120px]"
                                                                            >
                                                                                {r.reinsurerName ||
                                                                                    '—'}
                                                                            </span>
                                                                            <span
                                                                                className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium shrink-0 ${r.role === 'leader' ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-600'}`}
                                                                            >
                                                                                {r.role ===
                                                                                'leader'
                                                                                    ? 'Leader'
                                                                                    : 'Follower'}
                                                                            </span>
                                                                        </div>
                                                                    </td>
                                                                    <td className="px-2 py-2 text-slate-600 dark:text-slate-400">
                                                                        {r.brokerName ||
                                                                            'No Broker'}
                                                                    </td>
                                                                    <td className="px-2 py-2 text-slate-600 dark:text-slate-400 capitalize whitespace-nowrap">
                                                                        {
                                                                            r.settlementWith
                                                                        }
                                                                    </td>
                                                                    <td className="px-2 py-2 text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                                                        {
                                                                            r.share
                                                                        }
                                                                        %
                                                                    </td>
                                                                    <td className="px-2 py-2 text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                                                        {r.si}
                                                                    </td>
                                                                    <td className="px-2 py-2 text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                                                        {r.ogr}
                                                                    </td>
                                                                    <td className="px-2 py-2 text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                                                        {
                                                                            r.netPremium
                                                                        }
                                                                    </td>
                                                                    <td className="px-2 py-2 text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                                                        {r.commissionType ===
                                                                        'percent'
                                                                            ? `${r.commissionPercent}%`
                                                                            : r.commissionAmount}
                                                                    </td>
                                                                    <td className="px-2 py-2 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                                                        {r.ppwDate
                                                                            ? formatDisplayDate(
                                                                                  r.ppwDate
                                                                              )
                                                                            : '—'}
                                                                    </td>
                                                                    <td className="px-2 py-2">
                                                                        <div className="flex items-center gap-1">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    handleEditPropReinsurer(
                                                                                        r.id
                                                                                    )
                                                                                }
                                                                                className="p-1.5 rounded-md text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                                                                                title="Edit"
                                                                            >
                                                                                <Edit className="w-4 h-4" />
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    handleDeletePropReinsurer(
                                                                                        r.id
                                                                                    )
                                                                                }
                                                                                className="p-1.5 rounded-md text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                                                                                title="Delete"
                                                                            >
                                                                                <Trash2 className="w-4 h-4" />
                                                                            </button>
                                                                        </div>
                                                                    </td>
                                                                </tr>
                                                            )
                                                        )}
                                                        <tr className="bg-slate-50 dark:bg-slate-800 font-semibold">
                                                            <td className="px-2 py-2 text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                                                Total
                                                            </td>
                                                            <td></td>
                                                            <td></td>

                                                            <td className="px-2 py-2 text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                                                {propReinsurers.reduce(
                                                                    (sum, r) =>
                                                                        sum +
                                                                        Number(
                                                                            r.share ||
                                                                                0
                                                                        ),
                                                                    0
                                                                )}
                                                                %
                                                            </td>

                                                            <td className="px-2 py-2 text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                                                {propReinsurers.reduce(
                                                                    (sum, r) =>
                                                                        sum +
                                                                        Number(
                                                                            r.si ||
                                                                                0
                                                                        ),
                                                                    0
                                                                )}
                                                            </td>

                                                            <td className="px-2 py-2 text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                                                {propReinsurers.reduce(
                                                                    (sum, r) =>
                                                                        sum +
                                                                        Number(
                                                                            r.ogr ||
                                                                                0
                                                                        ),
                                                                    0
                                                                )}
                                                            </td>

                                                            <td className="px-2 py-2 text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                                                {propReinsurers.reduce(
                                                                    (sum, r) =>
                                                                        sum +
                                                                        Number(
                                                                            r.netPremium ||
                                                                                0
                                                                        ),
                                                                    0
                                                                )}
                                                            </td>

                                                            <td className="px-2 py-2 text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                                                {propReinsurers.reduce(
                                                                    (
                                                                        sum,
                                                                        r
                                                                    ) => {
                                                                        return (
                                                                            sum +
                                                                            (r.commissionType ===
                                                                            'percent'
                                                                                ? Number(
                                                                                      r.commissionPercent ||
                                                                                          0
                                                                                  )
                                                                                : Number(
                                                                                      r.commissionAmount ||
                                                                                          0
                                                                                  ))
                                                                        )
                                                                    },
                                                                    0
                                                                )}
                                                            </td>

                                                            <td></td>
                                                            <td></td>
                                                        </tr>
                                                    </>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ==================== NON-PROPORTIONATE SECTION ==================== */}
                        {(treatyType === 'non_proportionate' ||
                            treatyType === 'mixed') && (
                            <div className="mb-4">
                                <div className="flex items-center gap-2 mb-4 flex-wrap">
                                    <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                        {t(
                                            'reinsurance.pages.facultative.nonProportionateDistribution',
                                            'Non - Proportionate Facultative Distribution'
                                        )}
                                    </h2>
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800">
                                        SI:{' '}
                                        {nonProportionateSA
                                            ? Number(nonProportionateSA)
                                            : '—'}
                                    </span>
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                        OGR Prem:{' '}
                                        {npSectionOGR > 0 ? npSectionOGR : '—'}
                                    </span>
                                </div>

                                {/* Add Layer Form */}
                                <div className="flex items-end gap-2 mb-3 p-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 flex-wrap">
                                    <div>
                                        <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                            Deductible
                                        </label>
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            value={npDeductible}
                                            onChange={(e) => {
                                                setNpDeductible(e.target.value)
                                                if (npLayerError)
                                                    setNpLayerError('')
                                            }}
                                            placeholder="0"
                                            className="w-55 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                            Limit
                                        </label>
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            value={npLimit}
                                            onChange={(e) => {
                                                setNpLimit(e.target.value)
                                                if (npLayerError)
                                                    setNpLayerError('')
                                            }}
                                            placeholder="0"
                                            className="w-55 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden"
                                        />
                                    </div>
                                    <Button
                                        variant="primary"
                                        size="xs"
                                        onClick={handleAddNpLayer}
                                        className="ml-auto shrink-0"
                                    >
                                        Add Layer
                                    </Button>
                                    {npLayerError && (
                                        <div className="w-full">
                                            <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                                                {npLayerError}
                                            </p>
                                        </div>
                                    )}
                                </div>

                                {/* Layer List Header */}
                                <h3 className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                                    Layers
                                </h3>

                                {/* Layer List */}
                                {npLayers.length > 0 ? (
                                    <div className="space-y-1.5">
                                        {npLayers.map((layer) => (
                                            <div
                                                key={layer.id}
                                                className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden"
                                            >
                                                {/* Layer Row Header */}
                                                <div className="flex items-center justify-between px-3 py-2 bg-slate-50 dark:bg-slate-800">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs font-semibold text-slate-900 dark:text-white">
                                                            Layer{' '}
                                                            {layer.layerNumber}
                                                        </span>
                                                        {npEditingLayerId ===
                                                        layer.id ? (
                                                            <div className="flex items-center gap-1">
                                                                <input
                                                                    type="text"
                                                                    inputMode="numeric"
                                                                    value={
                                                                        npEditLimit
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        setNpEditLimit(
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    placeholder="Limit"
                                                                    className="w-24 px-2 py-0.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden"
                                                                />
                                                                <span className="text-[10px] text-slate-400">
                                                                    XS
                                                                </span>
                                                                <input
                                                                    type="text"
                                                                    inputMode="numeric"
                                                                    value={
                                                                        npEditDeductible
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        setNpEditDeductible(
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    placeholder="Attachment"
                                                                    className="w-24 px-2 py-0.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden"
                                                                />
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleSaveNpLayerEdit(
                                                                            layer.id
                                                                        )
                                                                    }
                                                                    className="p-1.5 rounded-md text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 transition-colors"
                                                                    title="Save"
                                                                >
                                                                    <Check className="w-4 h-4" />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setNpEditingLayerId(
                                                                            null
                                                                        )
                                                                    }
                                                                    className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                                                    title="Cancel"
                                                                >
                                                                    <X className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <>
                                                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800">
                                                                    {formatSI(
                                                                        layer.limit
                                                                    )}{' '}
                                                                    XS{' '}
                                                                    {formatSI(
                                                                        layer.deductible
                                                                    )}
                                                                </span>
                                                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                                                                    SI:{' '}
                                                                    {formatSI(
                                                                        layer.limit
                                                                    )}
                                                                </span>
                                                                {facCase?.totalogrpremium !=
                                                                    null &&
                                                                parseFloat(
                                                                    nonProportionateSA
                                                                ) > 0 ? (
                                                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                                                        OGR:{' '}
                                                                        {formatSI(
                                                                            layer.limit *
                                                                                (facCase.totalogrpremium /
                                                                                    parseFloat(
                                                                                        nonProportionateSA
                                                                                    ))
                                                                        )}
                                                                    </span>
                                                                ) : null}
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleStartNpLayerEdit(
                                                                            layer
                                                                        )
                                                                    }
                                                                    className="p-1.5 rounded-md text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                                                                    title="Edit Layer"
                                                                >
                                                                    <Pencil className="w-4 h-4" />
                                                                </button>
                                                            </>
                                                        )}
                                                        <Button
                                                            variant="primary"
                                                            size="xs"
                                                            icon={<Plus />}
                                                            onClick={() =>
                                                                setNpTreatyFormLayerId(
                                                                    npTreatyFormLayerId ===
                                                                        layer.id
                                                                        ? null
                                                                        : layer.id
                                                                )
                                                            }
                                                        >
                                                            ADD TREATY
                                                        </Button>
                                                    </div>
                                                    <div className="flex items-center gap-0.5">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleDeleteNpLayer(
                                                                    layer.id
                                                                )
                                                            }
                                                            className="p-1.5 rounded-md text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                                                            title="Delete Layer"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleToggleNpLayer(
                                                                    layer.id
                                                                )
                                                            }
                                                            className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                                            title={
                                                                layer.isExpanded
                                                                    ? 'Collapse'
                                                                    : 'Expand'
                                                            }
                                                        >
                                                            {layer.isExpanded ? (
                                                                <ChevronUp className="w-4 h-4" />
                                                            ) : (
                                                                <ChevronDown className="w-4 h-4" />
                                                            )}
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* Layer Content */}
                                                {layer.isExpanded && (
                                                    <div className="px-3 py-2 bg-white dark:bg-slate-900 space-y-2">
                                                        {/* Treaty Form */}
                                                        {npTreatyFormLayerId ===
                                                            layer.id && (
                                                            <div className="border border-slate-200 dark:border-slate-700 rounded-md p-2 bg-slate-50 dark:bg-slate-800/50">
                                                                <div className="flex flex-wrap items-end gap-2 mb-2">
                                                                    <div className="w-36">
                                                                        <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                                            Treaty
                                                                            Type
                                                                            *
                                                                        </label>
                                                                        <Select
                                                                            options={
                                                                                treatyTypeOptions
                                                                            }
                                                                            value={
                                                                                npTreatyType
                                                                            }
                                                                            onChange={(
                                                                                v
                                                                            ) => {
                                                                                setNpTreatyType(
                                                                                    v as string
                                                                                )
                                                                                if (
                                                                                    v !==
                                                                                    'SURPLUS'
                                                                                ) {
                                                                                    setNpSurplusLineSize(
                                                                                        ''
                                                                                    )
                                                                                    setNpNoOfLines(
                                                                                        ''
                                                                                    )
                                                                                    setNpSurplusTotalCapacity(
                                                                                        ''
                                                                                    )
                                                                                }
                                                                                if (
                                                                                    v !==
                                                                                    'NETRETENTION'
                                                                                ) {
                                                                                    setNpRetentionAmount(
                                                                                        ''
                                                                                    )
                                                                                }
                                                                                if (
                                                                                    !TREATY_TYPES_REQUIRING_CESSION.includes(
                                                                                        v as string
                                                                                    )
                                                                                ) {
                                                                                    setNpCessionPercentage(
                                                                                        ''
                                                                                    )
                                                                                    setNpMaxCessionLimit(
                                                                                        ''
                                                                                    )
                                                                                }
                                                                            }}
                                                                            placeholder="Select"
                                                                            size="sm"
                                                                        />
                                                                        {treatyFormErrors.treatyType && (
                                                                            <p className="text-red-500 text-[10px] mt-0.5">
                                                                                {
                                                                                    treatyFormErrors.treatyType
                                                                                }
                                                                            </p>
                                                                        )}
                                                                    </div>
                                                                    {TREATY_TYPES_REQUIRING_CESSION.includes(
                                                                        npTreatyType
                                                                    ) && (
                                                                        <>
                                                                            <div className="w-24">
                                                                                <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                                                    Cession
                                                                                    %{' '}
                                                                                    <span className="text-red-500">
                                                                                        *
                                                                                    </span>
                                                                                </label>
                                                                                <input
                                                                                    type="text"
                                                                                    inputMode="numeric"
                                                                                    value={
                                                                                        npCessionPercentage
                                                                                    }
                                                                                    onChange={(
                                                                                        e
                                                                                    ) => {
                                                                                        setNpCessionPercentage(
                                                                                            e
                                                                                                .target
                                                                                                .value
                                                                                        )
                                                                                        if (
                                                                                            treatyFormErrors.cessionPercentage
                                                                                        )
                                                                                            setTreatyFormErrors(
                                                                                                (
                                                                                                    p
                                                                                                ) => {
                                                                                                    const {
                                                                                                        cessionPercentage,
                                                                                                        ...r
                                                                                                    } =
                                                                                                        p
                                                                                                    return r
                                                                                                }
                                                                                            )
                                                                                    }}
                                                                                    placeholder="0.00"
                                                                                    className={`w-full px-2 py-1.5 bg-white dark:bg-slate-800 border rounded-md text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden ${treatyFormErrors.cessionPercentage ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'}`}
                                                                                />
                                                                                {treatyFormErrors.cessionPercentage && (
                                                                                    <p className="text-red-500 text-[10px] mt-0.5">
                                                                                        {
                                                                                            treatyFormErrors.cessionPercentage
                                                                                        }
                                                                                    </p>
                                                                                )}
                                                                            </div>
                                                                            <div className="w-28">
                                                                                <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                                                    Max
                                                                                    Cession
                                                                                    Limit
                                                                                </label>
                                                                                <input
                                                                                    type="text"
                                                                                    inputMode="numeric"
                                                                                    value={
                                                                                        npMaxCessionLimit
                                                                                    }
                                                                                    onChange={(
                                                                                        e
                                                                                    ) => {
                                                                                        setNpMaxCessionLimit(
                                                                                            e
                                                                                                .target
                                                                                                .value
                                                                                        )
                                                                                        if (
                                                                                            treatyFormErrors.maxCessionLimit
                                                                                        )
                                                                                            setTreatyFormErrors(
                                                                                                (
                                                                                                    p
                                                                                                ) => {
                                                                                                    const {
                                                                                                        maxCessionLimit,
                                                                                                        ...r
                                                                                                    } =
                                                                                                        p
                                                                                                    return r
                                                                                                }
                                                                                            )
                                                                                    }}
                                                                                    placeholder="0"
                                                                                    className={`w-full px-2 py-1.5 bg-white dark:bg-slate-800 border rounded-md text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden ${treatyFormErrors.maxCessionLimit ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'}`}
                                                                                />
                                                                                {treatyFormErrors.maxCessionLimit && (
                                                                                    <p className="text-red-500 text-[10px] mt-0.5">
                                                                                        {
                                                                                            treatyFormErrors.maxCessionLimit
                                                                                        }
                                                                                    </p>
                                                                                )}
                                                                            </div>
                                                                        </>
                                                                    )}
                                                                    {npTreatyType ===
                                                                        'NETRETENTION' && (
                                                                        <div className="w-28">
                                                                            <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                                                Retention
                                                                                Amount
                                                                            </label>
                                                                            <input
                                                                                type="text"
                                                                                inputMode="numeric"
                                                                                value={
                                                                                    npRetentionAmount
                                                                                }
                                                                                onChange={(
                                                                                    e
                                                                                ) =>
                                                                                    setNpRetentionAmount(
                                                                                        e
                                                                                            .target
                                                                                            .value
                                                                                    )
                                                                                }
                                                                                placeholder="0"
                                                                                className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden"
                                                                            />
                                                                        </div>
                                                                    )}
                                                                    {npTreatyType ===
                                                                        'SURPLUS' && (
                                                                        <>
                                                                            <div className="w-24">
                                                                                <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                                                    Line
                                                                                    Size
                                                                                </label>
                                                                                <input
                                                                                    type="text"
                                                                                    inputMode="numeric"
                                                                                    value={
                                                                                        npSurplusLineSize
                                                                                    }
                                                                                    onChange={(
                                                                                        e
                                                                                    ) =>
                                                                                        setNpSurplusLineSize(
                                                                                            e
                                                                                                .target
                                                                                                .value
                                                                                        )
                                                                                    }
                                                                                    placeholder="0"
                                                                                    className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden"
                                                                                />
                                                                            </div>
                                                                            <div className="w-20">
                                                                                <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                                                    No.
                                                                                    of
                                                                                    Lines
                                                                                </label>
                                                                                <input
                                                                                    type="text"
                                                                                    inputMode="numeric"
                                                                                    value={
                                                                                        npNoOfLines
                                                                                    }
                                                                                    onChange={(
                                                                                        e
                                                                                    ) =>
                                                                                        setNpNoOfLines(
                                                                                            e
                                                                                                .target
                                                                                                .value
                                                                                        )
                                                                                    }
                                                                                    placeholder="0"
                                                                                    className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden"
                                                                                />
                                                                            </div>
                                                                            <div className="w-32">
                                                                                <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                                                    Total
                                                                                    Capacity
                                                                                </label>
                                                                                <input
                                                                                    type="text"
                                                                                    inputMode="numeric"
                                                                                    value={
                                                                                        npSurplusTotalCapacity
                                                                                    }
                                                                                    onChange={(
                                                                                        e
                                                                                    ) =>
                                                                                        setNpSurplusTotalCapacity(
                                                                                            e
                                                                                                .target
                                                                                                .value
                                                                                        )
                                                                                    }
                                                                                    placeholder="0"
                                                                                    className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden"
                                                                                />
                                                                            </div>
                                                                        </>
                                                                    )}
                                                                    <div className="flex gap-1 pb-0.5 ml-auto">
                                                                        <IconButton
                                                                            icon={
                                                                                <Check
                                                                                    strokeWidth={
                                                                                        2.5
                                                                                    }
                                                                                />
                                                                            }
                                                                            variant="ghost"
                                                                            size="sm"
                                                                            onClick={() =>
                                                                                handleAddNpTreaty(
                                                                                    layer.id
                                                                                )
                                                                            }
                                                                            title="Add"
                                                                            className="rounded-full! border border-green-500 text-green-600 dark:text-green-400 hover:bg-green-50! dark:hover:bg-green-900/20!"
                                                                        />
                                                                        <IconButton
                                                                            icon={
                                                                                <X
                                                                                    strokeWidth={
                                                                                        2.5
                                                                                    }
                                                                                />
                                                                            }
                                                                            variant="ghost"
                                                                            size="sm"
                                                                            onClick={
                                                                                resetNpTreatyForm
                                                                            }
                                                                            title="Cancel"
                                                                            className="rounded-full! border border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:bg-slate-50! dark:hover:bg-slate-700/50!"
                                                                        />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Treaties Table */}
                                                        {layer.treaties.length >
                                                        0 ? (
                                                            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                                                                <table className="w-full text-xs">
                                                                    <thead>
                                                                        <tr className="bg-primary-50/50 dark:bg-primary-900/20">
                                                                            <th className="px-2 py-1.5 text-center text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-8">
                                                                                #
                                                                            </th>
                                                                            <th className="px-2 py-1.5 text-left text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                                                                Treaty
                                                                                Type
                                                                            </th>
                                                                            <th className="px-2 py-1.5 text-left text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                                                                Cession
                                                                                %
                                                                            </th>
                                                                            <th className="px-2 py-1.5 text-left text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                                                                Max
                                                                                Cession
                                                                            </th>
                                                                            <th className="px-2 py-1.5 text-left text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                                                                Retention
                                                                            </th>
                                                                            <th className="px-2 py-1.5 text-left text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                                                                Line
                                                                                Size
                                                                            </th>
                                                                            <th className="px-2 py-1.5 text-left text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                                                                Lines
                                                                            </th>
                                                                            <th className="px-2 py-1.5 text-left text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                                                                Total
                                                                                Capacity
                                                                            </th>
                                                                            <th className="px-2 py-1.5"></th>
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                                                        {layer.treaties.map(
                                                                            (
                                                                                treaty,
                                                                                tIdx
                                                                            ) => {
                                                                                const isEditingTreaty =
                                                                                    npEditingTreaty?.treatyId ===
                                                                                        treaty.id &&
                                                                                    npEditingTreaty?.layerId ===
                                                                                        layer.id
                                                                                const isReiExpanded =
                                                                                    npReiExpandedTreatyId ===
                                                                                    treaty.id
                                                                                return (
                                                                                    <React.Fragment
                                                                                        key={
                                                                                            treaty.id
                                                                                        }
                                                                                    >
                                                                                        {isEditingTreaty ? (
                                                                                            <tr className="bg-primary-50/30 dark:bg-primary-900/10">
                                                                                                <td
                                                                                                    colSpan={
                                                                                                        9
                                                                                                    }
                                                                                                    className="px-2 py-2"
                                                                                                >
                                                                                                    <div className="flex flex-wrap items-end gap-2">
                                                                                                        <div className="w-36">
                                                                                                            <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                                                                                Treaty
                                                                                                                Type
                                                                                                                *
                                                                                                            </label>
                                                                                                            <Select
                                                                                                                options={
                                                                                                                    treatyTypeOptions
                                                                                                                }
                                                                                                                value={
                                                                                                                    npTreatyType
                                                                                                                }
                                                                                                                onChange={(
                                                                                                                    v
                                                                                                                ) => {
                                                                                                                    setNpTreatyType(
                                                                                                                        v as string
                                                                                                                    )
                                                                                                                    if (
                                                                                                                        v !==
                                                                                                                        'SURPLUS'
                                                                                                                    ) {
                                                                                                                        setNpSurplusLineSize(
                                                                                                                            ''
                                                                                                                        )
                                                                                                                        setNpNoOfLines(
                                                                                                                            ''
                                                                                                                        )
                                                                                                                        setNpSurplusTotalCapacity(
                                                                                                                            ''
                                                                                                                        )
                                                                                                                    }
                                                                                                                    if (
                                                                                                                        v !==
                                                                                                                        'NETRETENTION'
                                                                                                                    ) {
                                                                                                                        setNpRetentionAmount(
                                                                                                                            ''
                                                                                                                        )
                                                                                                                    }
                                                                                                                    if (
                                                                                                                        !TREATY_TYPES_REQUIRING_CESSION.includes(
                                                                                                                            v as string
                                                                                                                        )
                                                                                                                    ) {
                                                                                                                        setNpCessionPercentage(
                                                                                                                            ''
                                                                                                                        )
                                                                                                                        setNpMaxCessionLimit(
                                                                                                                            ''
                                                                                                                        )
                                                                                                                    }
                                                                                                                }}
                                                                                                                placeholder="Select"
                                                                                                                size="sm"
                                                                                                            />
                                                                                                        </div>
                                                                                                        {TREATY_TYPES_REQUIRING_CESSION.includes(
                                                                                                            npTreatyType
                                                                                                        ) && (
                                                                                                            <>
                                                                                                                <div className="w-24">
                                                                                                                    <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                                                                                        Cession
                                                                                                                        %
                                                                                                                    </label>
                                                                                                                    <input
                                                                                                                        type="text"
                                                                                                                        inputMode="numeric"
                                                                                                                        value={
                                                                                                                            npCessionPercentage
                                                                                                                        }
                                                                                                                        onChange={(
                                                                                                                            e
                                                                                                                        ) =>
                                                                                                                            setNpCessionPercentage(
                                                                                                                                e
                                                                                                                                    .target
                                                                                                                                    .value
                                                                                                                            )
                                                                                                                        }
                                                                                                                        placeholder="0.00"
                                                                                                                        className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden"
                                                                                                                    />
                                                                                                                </div>
                                                                                                                <div className="w-28">
                                                                                                                    <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                                                                                        Max
                                                                                                                        Cession
                                                                                                                        Limit
                                                                                                                    </label>
                                                                                                                    <input
                                                                                                                        type="text"
                                                                                                                        inputMode="numeric"
                                                                                                                        value={
                                                                                                                            npMaxCessionLimit
                                                                                                                        }
                                                                                                                        onChange={(
                                                                                                                            e
                                                                                                                        ) =>
                                                                                                                            setNpMaxCessionLimit(
                                                                                                                                e
                                                                                                                                    .target
                                                                                                                                    .value
                                                                                                                            )
                                                                                                                        }
                                                                                                                        placeholder="0"
                                                                                                                        className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden"
                                                                                                                    />
                                                                                                                </div>
                                                                                                            </>
                                                                                                        )}
                                                                                                        {npTreatyType ===
                                                                                                            'NETRETENTION' && (
                                                                                                            <div className="w-28">
                                                                                                                <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                                                                                    Retention
                                                                                                                    Amount
                                                                                                                </label>
                                                                                                                <input
                                                                                                                    type="text"
                                                                                                                    inputMode="numeric"
                                                                                                                    value={
                                                                                                                        npRetentionAmount
                                                                                                                    }
                                                                                                                    onChange={(
                                                                                                                        e
                                                                                                                    ) =>
                                                                                                                        setNpRetentionAmount(
                                                                                                                            e
                                                                                                                                .target
                                                                                                                                .value
                                                                                                                        )
                                                                                                                    }
                                                                                                                    placeholder="0"
                                                                                                                    className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden"
                                                                                                                />
                                                                                                            </div>
                                                                                                        )}
                                                                                                        {npTreatyType ===
                                                                                                            'SURPLUS' && (
                                                                                                            <>
                                                                                                                <div className="w-24">
                                                                                                                    <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                                                                                        Line
                                                                                                                        Size
                                                                                                                    </label>
                                                                                                                    <input
                                                                                                                        type="text"
                                                                                                                        inputMode="numeric"
                                                                                                                        value={
                                                                                                                            npSurplusLineSize
                                                                                                                        }
                                                                                                                        onChange={(
                                                                                                                            e
                                                                                                                        ) =>
                                                                                                                            setNpSurplusLineSize(
                                                                                                                                e
                                                                                                                                    .target
                                                                                                                                    .value
                                                                                                                            )
                                                                                                                        }
                                                                                                                        placeholder="0"
                                                                                                                        className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden"
                                                                                                                    />
                                                                                                                </div>
                                                                                                                <div className="w-20">
                                                                                                                    <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                                                                                        No.
                                                                                                                        of
                                                                                                                        Lines
                                                                                                                    </label>
                                                                                                                    <input
                                                                                                                        type="text"
                                                                                                                        inputMode="numeric"
                                                                                                                        value={
                                                                                                                            npNoOfLines
                                                                                                                        }
                                                                                                                        onChange={(
                                                                                                                            e
                                                                                                                        ) =>
                                                                                                                            setNpNoOfLines(
                                                                                                                                e
                                                                                                                                    .target
                                                                                                                                    .value
                                                                                                                            )
                                                                                                                        }
                                                                                                                        placeholder="0"
                                                                                                                        className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden"
                                                                                                                    />
                                                                                                                </div>
                                                                                                                <div className="w-32">
                                                                                                                    <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                                                                                        Total
                                                                                                                        Capacity
                                                                                                                    </label>
                                                                                                                    <input
                                                                                                                        type="text"
                                                                                                                        inputMode="numeric"
                                                                                                                        value={
                                                                                                                            npSurplusTotalCapacity
                                                                                                                        }
                                                                                                                        onChange={(
                                                                                                                            e
                                                                                                                        ) =>
                                                                                                                            setNpSurplusTotalCapacity(
                                                                                                                                e
                                                                                                                                    .target
                                                                                                                                    .value
                                                                                                                            )
                                                                                                                        }
                                                                                                                        placeholder="0"
                                                                                                                        className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden"
                                                                                                                    />
                                                                                                                </div>
                                                                                                            </>
                                                                                                        )}
                                                                                                        <div className="flex gap-1 pb-0.5 ml-auto">
                                                                                                            <IconButton
                                                                                                                icon={
                                                                                                                    <Check
                                                                                                                        strokeWidth={
                                                                                                                            2.5
                                                                                                                        }
                                                                                                                    />
                                                                                                                }
                                                                                                                variant="ghost"
                                                                                                                size="sm"
                                                                                                                onClick={
                                                                                                                    handleSaveNpTreatyEdit
                                                                                                                }
                                                                                                                title="Save"
                                                                                                                className="rounded-full! border border-green-500 text-green-600 dark:text-green-400 hover:bg-green-50! dark:hover:bg-green-900/20!"
                                                                                                            />
                                                                                                            <IconButton
                                                                                                                icon={
                                                                                                                    <X
                                                                                                                        strokeWidth={
                                                                                                                            2.5
                                                                                                                        }
                                                                                                                    />
                                                                                                                }
                                                                                                                variant="ghost"
                                                                                                                size="sm"
                                                                                                                onClick={() =>
                                                                                                                    setNpEditingTreaty(
                                                                                                                        null
                                                                                                                    )
                                                                                                                }
                                                                                                                title="Cancel"
                                                                                                                className="rounded-full! border border-slate-300 dark:border-slate-600 text-slate-500 hover:bg-slate-50! dark:hover:bg-slate-700/50!"
                                                                                                            />
                                                                                                        </div>
                                                                                                    </div>
                                                                                                </td>
                                                                                            </tr>
                                                                                        ) : (
                                                                                            <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                                                                                <td className="px-2 py-1.5 text-center">
                                                                                                    <div className="flex flex-col items-center gap-0">
                                                                                                        <button
                                                                                                            onClick={() =>
                                                                                                                handleMoveNpTreaty(
                                                                                                                    layer.id,
                                                                                                                    treaty.id,
                                                                                                                    'up'
                                                                                                                )
                                                                                                            }
                                                                                                            disabled={
                                                                                                                tIdx ===
                                                                                                                0
                                                                                                            }
                                                                                                            className="p-0.5 rounded text-slate-300 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                                                                                        >
                                                                                                            <ChevronUp className="w-3 h-3" />
                                                                                                        </button>
                                                                                                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums leading-none">
                                                                                                            {tIdx +
                                                                                                                1}
                                                                                                        </span>
                                                                                                        <button
                                                                                                            onClick={() =>
                                                                                                                handleMoveNpTreaty(
                                                                                                                    layer.id,
                                                                                                                    treaty.id,
                                                                                                                    'down'
                                                                                                                )
                                                                                                            }
                                                                                                            disabled={
                                                                                                                tIdx ===
                                                                                                                layer
                                                                                                                    .treaties
                                                                                                                    .length -
                                                                                                                    1
                                                                                                            }
                                                                                                            className="p-0.5 rounded text-slate-300 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                                                                                        >
                                                                                                            <ChevronDown className="w-3 h-3" />
                                                                                                        </button>
                                                                                                    </div>
                                                                                                </td>
                                                                                                <td className="px-2 py-1.5">
                                                                                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800">
                                                                                                        {treatyTypeOptions.find(
                                                                                                            (
                                                                                                                o
                                                                                                            ) =>
                                                                                                                o.value ===
                                                                                                                treaty.treatyType
                                                                                                        )
                                                                                                            ?.label ??
                                                                                                            treaty.treatyType}
                                                                                                    </span>
                                                                                                </td>
                                                                                                <td className="px-2 py-1.5 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                                                                                                    {treaty.cessionPercentage
                                                                                                        ? `${treaty.cessionPercentage}%`
                                                                                                        : '—'}
                                                                                                </td>
                                                                                                <td className="px-2 py-1.5 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                                                                                                    {treaty.maxCessionLimit
                                                                                                        ? formatSI(
                                                                                                              Number(
                                                                                                                  treaty.maxCessionLimit
                                                                                                              )
                                                                                                          )
                                                                                                        : '—'}
                                                                                                </td>
                                                                                                <td className="px-2 py-1.5 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                                                                                                    {treaty.retentionAmount
                                                                                                        ? formatSI(
                                                                                                              Number(
                                                                                                                  treaty.retentionAmount
                                                                                                              )
                                                                                                          )
                                                                                                        : '—'}
                                                                                                </td>
                                                                                                <td className="px-2 py-1.5 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                                                                                                    {treaty.surplusLineSize ||
                                                                                                        '—'}
                                                                                                </td>
                                                                                                <td className="px-2 py-1.5 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                                                                                                    {treaty.noOfLines ||
                                                                                                        '—'}
                                                                                                </td>
                                                                                                <td className="px-2 py-1.5 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                                                                                                    {treaty.surplusTotalCapacity
                                                                                                        ? formatSI(
                                                                                                              Number(
                                                                                                                  treaty.surplusTotalCapacity
                                                                                                              )
                                                                                                          )
                                                                                                        : '—'}
                                                                                                </td>
                                                                                                <td className="px-2 py-1.5">
                                                                                                    <div className="flex items-center gap-0.5">
                                                                                                        <IconButton
                                                                                                            icon={
                                                                                                                <Pencil />
                                                                                                            }
                                                                                                            variant="ghost"
                                                                                                            size="sm"
                                                                                                            onClick={() =>
                                                                                                                handleStartNpTreatyEdit(
                                                                                                                    layer.id,
                                                                                                                    treaty
                                                                                                                )
                                                                                                            }
                                                                                                            title="Edit"
                                                                                                            className="text-slate-400 hover:text-primary-600! dark:hover:text-primary-400!"
                                                                                                        />
                                                                                                        <button
                                                                                                            onClick={() =>
                                                                                                                setNpReiExpandedTreatyId(
                                                                                                                    isReiExpanded
                                                                                                                        ? null
                                                                                                                        : treaty.id
                                                                                                                )
                                                                                                            }
                                                                                                            title="Reinsurers"
                                                                                                            className={`p-1 rounded transition-colors ${isReiExpanded ? 'text-primary-600 dark:text-primary-400' : 'text-slate-400 hover:text-primary-600 dark:hover:text-primary-400'}`}
                                                                                                        >
                                                                                                            <Users className="w-3 h-3" />
                                                                                                        </button>
                                                                                                        <IconButton
                                                                                                            icon={
                                                                                                                <Trash2 />
                                                                                                            }
                                                                                                            variant="ghost"
                                                                                                            size="sm"
                                                                                                            onClick={() =>
                                                                                                                handleDeleteNpTreaty(
                                                                                                                    layer.id,
                                                                                                                    treaty.id
                                                                                                                )
                                                                                                            }
                                                                                                            className="text-slate-400 hover:text-red-600! dark:hover:text-red-400! hover:bg-red-50! dark:hover:bg-red-900/20!"
                                                                                                        />
                                                                                                    </div>
                                                                                                </td>
                                                                                            </tr>
                                                                                        )}
                                                                                        {isReiExpanded &&
                                                                                            !isEditingTreaty && (
                                                                                                <tr>
                                                                                                    <td
                                                                                                        colSpan={
                                                                                                            9
                                                                                                        }
                                                                                                        className="px-3 py-2 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800"
                                                                                                    >
                                                                                                        {npReiFormTreatyId?.treatyId ===
                                                                                                            treaty.id ||
                                                                                                        (npEditingReinsurerEntryId !=
                                                                                                            null &&
                                                                                                            treaty.reinsurers.some(
                                                                                                                (
                                                                                                                    r
                                                                                                                ) =>
                                                                                                                    r.id ===
                                                                                                                    npEditingReinsurerEntryId
                                                                                                            )) ? (
                                                                                                            <div className="border border-slate-200 dark:border-slate-700 rounded-md p-2 bg-white dark:bg-slate-900 mb-2">
                                                                                                                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700/50 rounded-md p-0.5 w-fit mb-2">
                                                                                                                    {(
                                                                                                                        [
                                                                                                                            'leader',
                                                                                                                            'follower',
                                                                                                                        ] as const
                                                                                                                    ).map(
                                                                                                                        (
                                                                                                                            role
                                                                                                                        ) => (
                                                                                                                            <button
                                                                                                                                key={
                                                                                                                                    role
                                                                                                                                }
                                                                                                                                onClick={() =>
                                                                                                                                    setNpReiRole(
                                                                                                                                        role
                                                                                                                                    )
                                                                                                                                }
                                                                                                                                className={`px-3 py-1 rounded text-xs font-medium transition-all capitalize ${npReiRole === role ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400'}`}
                                                                                                                            >
                                                                                                                                {
                                                                                                                                    role
                                                                                                                                }
                                                                                                                            </button>
                                                                                                                        )
                                                                                                                    )}
                                                                                                                </div>
                                                                                                                <div className="grid grid-cols-3 gap-2 mb-2">
                                                                                                                    <div>
                                                                                                                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                                                                                            Reinsurer{' '}
                                                                                                                            <span className="text-red-500">
                                                                                                                                *
                                                                                                                            </span>
                                                                                                                        </label>
                                                                                                                        <Select
                                                                                                                            value={
                                                                                                                                npReiReinsurer
                                                                                                                            }
                                                                                                                            onChange={(
                                                                                                                                v
                                                                                                                            ) => {
                                                                                                                                setNpReiReinsurer(
                                                                                                                                    v as string
                                                                                                                                )
                                                                                                                                if (
                                                                                                                                    npReiFormErrors.reinsurer
                                                                                                                                )
                                                                                                                                    setNpReiFormErrors(
                                                                                                                                        (
                                                                                                                                            p
                                                                                                                                        ) => {
                                                                                                                                            const {
                                                                                                                                                reinsurer,
                                                                                                                                                ...r
                                                                                                                                            } =
                                                                                                                                                p
                                                                                                                                            return r
                                                                                                                                        }
                                                                                                                                    )
                                                                                                                            }}
                                                                                                                            options={
                                                                                                                                reinsurerOptions
                                                                                                                            }
                                                                                                                            placeholder="Select"
                                                                                                                            searchable
                                                                                                                            size="sm"
                                                                                                                            minWidth={
                                                                                                                                120
                                                                                                                            }
                                                                                                                        />
                                                                                                                        {npReiFormErrors.reinsurer && (
                                                                                                                            <p className="text-red-500 text-xs mt-0.5">
                                                                                                                                {
                                                                                                                                    npReiFormErrors.reinsurer
                                                                                                                                }
                                                                                                                            </p>
                                                                                                                        )}
                                                                                                                    </div>
                                                                                                                    <div>
                                                                                                                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                                                                                            Broker
                                                                                                                        </label>
                                                                                                                        <Select
                                                                                                                            value={
                                                                                                                                npReiBroker as string
                                                                                                                            }
                                                                                                                            onChange={(
                                                                                                                                v
                                                                                                                            ) =>
                                                                                                                                setNpReiBroker(
                                                                                                                                    v as string
                                                                                                                                )
                                                                                                                            }
                                                                                                                            options={
                                                                                                                                brokerOptions
                                                                                                                            }
                                                                                                                            placeholder="Select"
                                                                                                                            searchable
                                                                                                                            size="sm"
                                                                                                                            minWidth={
                                                                                                                                120
                                                                                                                            }
                                                                                                                        />
                                                                                                                    </div>
                                                                                                                    <div>
                                                                                                                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                                                                                            Settlement
                                                                                                                            With
                                                                                                                        </label>
                                                                                                                        <Select
                                                                                                                            value={
                                                                                                                                npReiSettlement
                                                                                                                            }
                                                                                                                            onChange={(
                                                                                                                                v
                                                                                                                            ) =>
                                                                                                                                setNpReiSettlement(
                                                                                                                                    v as
                                                                                                                                        | 'reinsurer'
                                                                                                                                        | 'broker'
                                                                                                                                )
                                                                                                                            }
                                                                                                                            options={
                                                                                                                                settlementWithOptions
                                                                                                                            }
                                                                                                                            placeholder="Select"
                                                                                                                            size="sm"
                                                                                                                            minWidth={
                                                                                                                                120
                                                                                                                            }
                                                                                                                            disabled={
                                                                                                                                !npReiBroker
                                                                                                                            }
                                                                                                                        />
                                                                                                                    </div>
                                                                                                                </div>
                                                                                                                <div className="grid grid-cols-4 gap-2 mb-2">
                                                                                                                    <div>
                                                                                                                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                                                                                            Share
                                                                                                                            (%){' '}
                                                                                                                            <span className="text-red-500">
                                                                                                                                *
                                                                                                                            </span>
                                                                                                                        </label>
                                                                                                                        <input
                                                                                                                            type="number"
                                                                                                                            value={
                                                                                                                                npReiShare
                                                                                                                            }
                                                                                                                            min={
                                                                                                                                0
                                                                                                                            }
                                                                                                                            max={
                                                                                                                                100
                                                                                                                            }
                                                                                                                            onChange={(
                                                                                                                                e
                                                                                                                            ) => {
                                                                                                                                setNpReiShare(
                                                                                                                                    e
                                                                                                                                        .target
                                                                                                                                        .value
                                                                                                                                )
                                                                                                                                if (
                                                                                                                                    npReiFormErrors.share
                                                                                                                                )
                                                                                                                                    setNpReiFormErrors(
                                                                                                                                        (
                                                                                                                                            p
                                                                                                                                        ) => {
                                                                                                                                            const {
                                                                                                                                                share,
                                                                                                                                                ...r
                                                                                                                                            } =
                                                                                                                                                p
                                                                                                                                            return r
                                                                                                                                        }
                                                                                                                                    )
                                                                                                                            }}
                                                                                                                            placeholder="0–100"
                                                                                                                            className={`w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden ${npReiFormErrors.share ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'}`}
                                                                                                                        />
                                                                                                                        {npReiFormErrors.share && (
                                                                                                                            <p className="text-red-500 text-xs mt-0.5">
                                                                                                                                {
                                                                                                                                    npReiFormErrors.share
                                                                                                                                }
                                                                                                                            </p>
                                                                                                                        )}
                                                                                                                    </div>
                                                                                                                    <div>
                                                                                                                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                                                                                            SI
                                                                                                                        </label>
                                                                                                                        <input
                                                                                                                            type="text"
                                                                                                                            readOnly
                                                                                                                            disabled
                                                                                                                            value={
                                                                                                                                npReiShare &&
                                                                                                                                treaty.cessionPercentage &&
                                                                                                                                layer.limit
                                                                                                                                    ? (
                                                                                                                                          (parseFloat(
                                                                                                                                              treaty.cessionPercentage
                                                                                                                                          ) /
                                                                                                                                              100) *
                                                                                                                                          (parseFloat(
                                                                                                                                              npReiShare
                                                                                                                                          ) /
                                                                                                                                              100) *
                                                                                                                                          layer.limit
                                                                                                                                      ).toLocaleString(
                                                                                                                                          'en-IN'
                                                                                                                                      )
                                                                                                                                    : ''
                                                                                                                            }
                                                                                                                            placeholder="Auto"
                                                                                                                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-500 dark:text-slate-400 cursor-not-allowed"
                                                                                                                        />
                                                                                                                    </div>
                                                                                                                    <div>
                                                                                                                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                                                                                            OGR
                                                                                                                            Premium
                                                                                                                        </label>
                                                                                                                        <input
                                                                                                                            type="text"
                                                                                                                            readOnly
                                                                                                                            disabled
                                                                                                                            value={
                                                                                                                                npReiShare &&
                                                                                                                                treaty.cessionPercentage &&
                                                                                                                                npSectionOGR >
                                                                                                                                    0 &&
                                                                                                                                parseFloat(
                                                                                                                                    nonProportionateSA
                                                                                                                                )
                                                                                                                                    ? (
                                                                                                                                          (parseFloat(
                                                                                                                                              treaty.cessionPercentage
                                                                                                                                          ) /
                                                                                                                                              100) *
                                                                                                                                          (parseFloat(
                                                                                                                                              npReiShare
                                                                                                                                          ) /
                                                                                                                                              100) *
                                                                                                                                          layer.limit *
                                                                                                                                          (npSectionOGR /
                                                                                                                                              parseFloat(
                                                                                                                                                  nonProportionateSA
                                                                                                                                              ))
                                                                                                                                      ).toLocaleString(
                                                                                                                                          'en-IN'
                                                                                                                                      )
                                                                                                                                    : ''
                                                                                                                            }
                                                                                                                            placeholder="Auto"
                                                                                                                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-500 dark:text-slate-400 cursor-not-allowed"
                                                                                                                        />
                                                                                                                    </div>
                                                                                                                    <div>
                                                                                                                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                                                                                            Net
                                                                                                                            Premium{' '}
                                                                                                                            <span className="text-red-500">
                                                                                                                                *
                                                                                                                            </span>
                                                                                                                        </label>
                                                                                                                        <input
                                                                                                                            type="number"
                                                                                                                            value={
                                                                                                                                npReiNetPremium
                                                                                                                            }
                                                                                                                            onChange={(
                                                                                                                                e
                                                                                                                            ) => {
                                                                                                                                setNpReiNetPremium(
                                                                                                                                    e
                                                                                                                                        .target
                                                                                                                                        .value
                                                                                                                                )
                                                                                                                                if (
                                                                                                                                    npReiFormErrors.netPremium
                                                                                                                                )
                                                                                                                                    setNpReiFormErrors(
                                                                                                                                        (
                                                                                                                                            p
                                                                                                                                        ) => {
                                                                                                                                            const {
                                                                                                                                                netPremium,
                                                                                                                                                ...r
                                                                                                                                            } =
                                                                                                                                                p
                                                                                                                                            return r
                                                                                                                                        }
                                                                                                                                    )
                                                                                                                            }}
                                                                                                                            placeholder="0.00"
                                                                                                                            className={`w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-primary-500 outline-hidden ${npReiFormErrors.netPremium ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'}`}
                                                                                                                        />
                                                                                                                        {npReiFormErrors.netPremium && (
                                                                                                                            <p className="text-red-500 text-xs mt-0.5">
                                                                                                                                {
                                                                                                                                    npReiFormErrors.netPremium
                                                                                                                                }
                                                                                                                            </p>
                                                                                                                        )}
                                                                                                                    </div>
                                                                                                                </div>
                                                                                                                <div className="grid grid-cols-3 gap-2">
                                                                                                                    <div>
                                                                                                                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                                                                                            Commission
                                                                                                                            Type
                                                                                                                        </label>
                                                                                                                        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700/50 rounded-md p-0.5 w-fit">
                                                                                                                            {(
                                                                                                                                [
                                                                                                                                    'percent',
                                                                                                                                    'amount',
                                                                                                                                ] as const
                                                                                                                            ).map(
                                                                                                                                (
                                                                                                                                    ct
                                                                                                                                ) => (
                                                                                                                                    <button
                                                                                                                                        key={
                                                                                                                                            ct
                                                                                                                                        }
                                                                                                                                        onClick={() =>
                                                                                                                                            setNpReiCommType(
                                                                                                                                                ct
                                                                                                                                            )
                                                                                                                                        }
                                                                                                                                        className={`px-2.5 py-1 rounded text-xs font-medium transition-all ${npReiCommType === ct ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400'}`}
                                                                                                                                    >
                                                                                                                                        {ct ===
                                                                                                                                        'percent'
                                                                                                                                            ? 'Percentage(%)'
                                                                                                                                            : 'Amount'}
                                                                                                                                    </button>
                                                                                                                                )
                                                                                                                            )}
                                                                                                                        </div>
                                                                                                                    </div>
                                                                                                                    <div>
                                                                                                                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                                                                                            {npReiCommType ===
                                                                                                                            'percent'
                                                                                                                                ? 'Commission %'
                                                                                                                                : 'Commission Amount'}{' '}
                                                                                                                            <span className="text-red-500">
                                                                                                                                *
                                                                                                                            </span>
                                                                                                                        </label>
                                                                                                                        {npReiCommType ===
                                                                                                                        'percent' ? (
                                                                                                                            <input
                                                                                                                                type="number"
                                                                                                                                value={
                                                                                                                                    npReiCommPercent
                                                                                                                                }
                                                                                                                                onChange={(
                                                                                                                                    e
                                                                                                                                ) => {
                                                                                                                                    setNpReiCommPercent(
                                                                                                                                        e
                                                                                                                                            .target
                                                                                                                                            .value
                                                                                                                                    )
                                                                                                                                    if (
                                                                                                                                        npReiFormErrors.commission
                                                                                                                                    )
                                                                                                                                        setNpReiFormErrors(
                                                                                                                                            (
                                                                                                                                                p
                                                                                                                                            ) => {
                                                                                                                                                const {
                                                                                                                                                    commission,
                                                                                                                                                    ...r
                                                                                                                                                } =
                                                                                                                                                    p
                                                                                                                                                return r
                                                                                                                                            }
                                                                                                                                        )
                                                                                                                                }}
                                                                                                                                placeholder="0.00"
                                                                                                                                className={`no-spinner w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg text-xs focus:ring-1 focus:ring-primary-500 outline-hidden ${npReiFormErrors.commission ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'}`}
                                                                                                                            />
                                                                                                                        ) : (
                                                                                                                            <input
                                                                                                                                type="number"
                                                                                                                                value={
                                                                                                                                    npReiCommAmount
                                                                                                                                }
                                                                                                                                onChange={(
                                                                                                                                    e
                                                                                                                                ) => {
                                                                                                                                    setNpReiCommAmount(
                                                                                                                                        e
                                                                                                                                            .target
                                                                                                                                            .value
                                                                                                                                    )
                                                                                                                                    if (
                                                                                                                                        npReiFormErrors.commission
                                                                                                                                    )
                                                                                                                                        setNpReiFormErrors(
                                                                                                                                            (
                                                                                                                                                p
                                                                                                                                            ) => {
                                                                                                                                                const {
                                                                                                                                                    commission,
                                                                                                                                                    ...r
                                                                                                                                                } =
                                                                                                                                                    p
                                                                                                                                                return r
                                                                                                                                            }
                                                                                                                                        )
                                                                                                                                }}
                                                                                                                                placeholder="0.00"
                                                                                                                                className={`no-spinner w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg text-xs focus:ring-1 focus:ring-primary-500 outline-hidden ${npReiFormErrors.commission ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'}`}
                                                                                                                            />
                                                                                                                        )}
                                                                                                                        {npReiFormErrors.commission && (
                                                                                                                            <p className="text-red-500 text-xs mt-0.5">
                                                                                                                                {
                                                                                                                                    npReiFormErrors.commission
                                                                                                                                }
                                                                                                                            </p>
                                                                                                                        )}
                                                                                                                    </div>
                                                                                                                    <div
                                                                                                                        ref={
                                                                                                                            npReiPPWContainerRef
                                                                                                                        }
                                                                                                                        className="relative"
                                                                                                                    >
                                                                                                                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                                                                                                            PPW
                                                                                                                            Date{' '}
                                                                                                                            <span className="text-red-500">
                                                                                                                                *
                                                                                                                            </span>
                                                                                                                        </label>
                                                                                                                        <div
                                                                                                                            onClick={() => {
                                                                                                                                if (
                                                                                                                                    !isNpReiPPWOpen &&
                                                                                                                                    npReiPPWDate
                                                                                                                                ) {
                                                                                                                                    const d =
                                                                                                                                        new Date(
                                                                                                                                            npReiPPWDate +
                                                                                                                                                'T00:00:00'
                                                                                                                                        )
                                                                                                                                    setNpReiPPWCalYear(
                                                                                                                                        d.getFullYear()
                                                                                                                                    )
                                                                                                                                    setNpReiPPWCalMonth(
                                                                                                                                        d.getMonth()
                                                                                                                                    )
                                                                                                                                }
                                                                                                                                setIsNpReiPPWOpen(
                                                                                                                                    !isNpReiPPWOpen
                                                                                                                                )
                                                                                                                                if (
                                                                                                                                    npReiFormErrors.ppwDate
                                                                                                                                )
                                                                                                                                    setNpReiFormErrors(
                                                                                                                                        (
                                                                                                                                            p
                                                                                                                                        ) => {
                                                                                                                                            const {
                                                                                                                                                ppwDate,
                                                                                                                                                ...r
                                                                                                                                            } =
                                                                                                                                                p
                                                                                                                                            return r
                                                                                                                                        }
                                                                                                                                    )
                                                                                                                            }}
                                                                                                                            className={`w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg text-xs flex items-center justify-between cursor-pointer hover:border-primary-400 transition-colors ${npReiFormErrors.ppwDate ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'}`}
                                                                                                                        >
                                                                                                                            <span
                                                                                                                                className={
                                                                                                                                    npReiPPWDate
                                                                                                                                        ? 'text-slate-900 dark:text-white'
                                                                                                                                        : 'text-slate-400 dark:text-slate-500'
                                                                                                                                }
                                                                                                                            >
                                                                                                                                {npReiPPWDate
                                                                                                                                    ? formatDisplayDate(
                                                                                                                                          npReiPPWDate
                                                                                                                                      )
                                                                                                                                    : 'DD-MMM-YYYY'}
                                                                                                                            </span>
                                                                                                                            <CalendarDays className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                                                                                                        </div>
                                                                                                                        {isNpReiPPWOpen && (
                                                                                                                            <div className="absolute right-0 top-full mt-1 z-50 w-64 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden">
                                                                                                                                <div className="p-3">
                                                                                                                                    <div className="flex items-center justify-between mb-3">
                                                                                                                                        <button
                                                                                                                                            type="button"
                                                                                                                                            onClick={() => {
                                                                                                                                                const d =
                                                                                                                                                    new Date(
                                                                                                                                                        npReiPPWCalYear,
                                                                                                                                                        npReiPPWCalMonth -
                                                                                                                                                            1
                                                                                                                                                    )
                                                                                                                                                setNpReiPPWCalYear(
                                                                                                                                                    d.getFullYear()
                                                                                                                                                )
                                                                                                                                                setNpReiPPWCalMonth(
                                                                                                                                                    d.getMonth()
                                                                                                                                                )
                                                                                                                                            }}
                                                                                                                                            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
                                                                                                                                        >
                                                                                                                                            <ChevronLeft className="w-4 h-4" />
                                                                                                                                        </button>
                                                                                                                                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                                                                                                                                            {
                                                                                                                                                PPW_MONTHS[
                                                                                                                                                    npReiPPWCalMonth
                                                                                                                                                ]
                                                                                                                                            }{' '}
                                                                                                                                            {
                                                                                                                                                npReiPPWCalYear
                                                                                                                                            }
                                                                                                                                        </span>
                                                                                                                                        <button
                                                                                                                                            type="button"
                                                                                                                                            onClick={() => {
                                                                                                                                                const d =
                                                                                                                                                    new Date(
                                                                                                                                                        npReiPPWCalYear,
                                                                                                                                                        npReiPPWCalMonth +
                                                                                                                                                            1
                                                                                                                                                    )
                                                                                                                                                setNpReiPPWCalYear(
                                                                                                                                                    d.getFullYear()
                                                                                                                                                )
                                                                                                                                                setNpReiPPWCalMonth(
                                                                                                                                                    d.getMonth()
                                                                                                                                                )
                                                                                                                                            }}
                                                                                                                                            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
                                                                                                                                        >
                                                                                                                                            <ChevronRight className="w-4 h-4" />
                                                                                                                                        </button>
                                                                                                                                    </div>
                                                                                                                                    <div className="grid grid-cols-7 gap-0.5 mb-1">
                                                                                                                                        {PPW_WEEKDAYS.map(
                                                                                                                                            (
                                                                                                                                                d
                                                                                                                                            ) => (
                                                                                                                                                <div
                                                                                                                                                    key={
                                                                                                                                                        d
                                                                                                                                                    }
                                                                                                                                                    className="h-7 flex items-center justify-center text-[10px] font-semibold text-slate-400 uppercase"
                                                                                                                                                >
                                                                                                                                                    {
                                                                                                                                                        d
                                                                                                                                                    }
                                                                                                                                                </div>
                                                                                                                                            )
                                                                                                                                        )}
                                                                                                                                    </div>
                                                                                                                                    <div className="grid grid-cols-7 gap-0.5">
                                                                                                                                        {getPPWCalDays(
                                                                                                                                            npReiPPWCalYear,
                                                                                                                                            npReiPPWCalMonth
                                                                                                                                        ).map(
                                                                                                                                            (
                                                                                                                                                date,
                                                                                                                                                idx
                                                                                                                                            ) => {
                                                                                                                                                if (
                                                                                                                                                    !date
                                                                                                                                                )
                                                                                                                                                    return (
                                                                                                                                                        <div
                                                                                                                                                            key={`e-${idx}`}
                                                                                                                                                            className="h-8"
                                                                                                                                                        />
                                                                                                                                                    )
                                                                                                                                                const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
                                                                                                                                                const isSel =
                                                                                                                                                    npReiPPWDate ===
                                                                                                                                                    iso
                                                                                                                                                const isToday =
                                                                                                                                                    new Date().toDateString() ===
                                                                                                                                                    date.toDateString()
                                                                                                                                                return (
                                                                                                                                                    <button
                                                                                                                                                        key={
                                                                                                                                                            iso
                                                                                                                                                        }
                                                                                                                                                        type="button"
                                                                                                                                                        onClick={() => {
                                                                                                                                                            setNpReiPPWDate(
                                                                                                                                                                iso
                                                                                                                                                            )
                                                                                                                                                            setIsNpReiPPWOpen(
                                                                                                                                                                false
                                                                                                                                                            )
                                                                                                                                                        }}
                                                                                                                                                        className={`h-8 text-xs font-medium rounded-lg transition-all ${isSel ? 'bg-primary-500 text-white' : isToday ? 'ring-2 ring-inset ring-primary-400 text-primary-600 font-bold' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50'}`}
                                                                                                                                                    >
                                                                                                                                                        {date.getDate()}
                                                                                                                                                    </button>
                                                                                                                                                )
                                                                                                                                            }
                                                                                                                                        )}
                                                                                                                                    </div>
                                                                                                                                </div>
                                                                                                                                <div className="flex items-center justify-between px-3 py-2 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
                                                                                                                                    <button
                                                                                                                                        type="button"
                                                                                                                                        onClick={() => {
                                                                                                                                            setNpReiPPWDate(
                                                                                                                                                ''
                                                                                                                                            )
                                                                                                                                            setIsNpReiPPWOpen(
                                                                                                                                                false
                                                                                                                                            )
                                                                                                                                        }}
                                                                                                                                        className="text-xs text-slate-500 hover:text-slate-700 px-2 py-1 rounded hover:bg-slate-100 transition-colors"
                                                                                                                                    >
                                                                                                                                        Clear
                                                                                                                                    </button>
                                                                                                                                    <button
                                                                                                                                        type="button"
                                                                                                                                        onClick={() => {
                                                                                                                                            const t =
                                                                                                                                                new Date()
                                                                                                                                            const iso = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
                                                                                                                                            setNpReiPPWDate(
                                                                                                                                                iso
                                                                                                                                            )
                                                                                                                                            setIsNpReiPPWOpen(
                                                                                                                                                false
                                                                                                                                            )
                                                                                                                                        }}
                                                                                                                                        className="text-xs font-medium text-primary-600 px-2 py-1 rounded hover:bg-primary-50 transition-colors"
                                                                                                                                    >
                                                                                                                                        Today
                                                                                                                                    </button>
                                                                                                                                </div>
                                                                                                                            </div>
                                                                                                                        )}
                                                                                                                        {npReiFormErrors.ppwDate && (
                                                                                                                            <p className="text-red-500 text-xs mt-0.5">
                                                                                                                                {
                                                                                                                                    npReiFormErrors.ppwDate
                                                                                                                                }
                                                                                                                            </p>
                                                                                                                        )}
                                                                                                                    </div>
                                                                                                                </div>
                                                                                                                <div className="flex items-center justify-end gap-1 mt-2">
                                                                                                                    <IconButton
                                                                                                                        icon={
                                                                                                                            <Check
                                                                                                                                strokeWidth={
                                                                                                                                    2.5
                                                                                                                                }
                                                                                                                            />
                                                                                                                        }
                                                                                                                        variant="ghost"
                                                                                                                        size="sm"
                                                                                                                        onClick={() =>
                                                                                                                            handleAddNpReinsurer(
                                                                                                                                layer.id,
                                                                                                                                treaty.id
                                                                                                                            )
                                                                                                                        }
                                                                                                                        title={
                                                                                                                            npEditingReinsurerEntryId
                                                                                                                                ? 'Save'
                                                                                                                                : 'Add'
                                                                                                                        }
                                                                                                                        className="rounded-full! border border-green-500 text-green-600 dark:text-green-400 hover:bg-green-50! dark:hover:bg-green-900/20!"
                                                                                                                    />
                                                                                                                    <IconButton
                                                                                                                        icon={
                                                                                                                            <X
                                                                                                                                strokeWidth={
                                                                                                                                    2.5
                                                                                                                                }
                                                                                                                            />
                                                                                                                        }
                                                                                                                        variant="ghost"
                                                                                                                        size="sm"
                                                                                                                        onClick={
                                                                                                                            resetNpReiForm
                                                                                                                        }
                                                                                                                        title="Cancel"
                                                                                                                        className="rounded-full! border border-slate-300 dark:border-slate-600 text-slate-500 hover:bg-slate-50! dark:hover:bg-slate-700/50!"
                                                                                                                    />
                                                                                                                </div>
                                                                                                            </div>
                                                                                                        ) : (
                                                                                                            <Button
                                                                                                                variant="ghost"
                                                                                                                size="xs"
                                                                                                                icon={
                                                                                                                    <Plus />
                                                                                                                }
                                                                                                                onClick={() =>
                                                                                                                    setNpReiFormTreatyId(
                                                                                                                        {
                                                                                                                            layerId:
                                                                                                                                layer.id,
                                                                                                                            treatyId:
                                                                                                                                treaty.id,
                                                                                                                        }
                                                                                                                    )
                                                                                                                }
                                                                                                                className="text-primary-600 dark:text-primary-400 mb-2"
                                                                                                            >
                                                                                                                Add
                                                                                                                Reinsurer
                                                                                                            </Button>
                                                                                                        )}
                                                                                                        {treaty
                                                                                                            .reinsurers
                                                                                                            .length >
                                                                                                            0 && (
                                                                                                            <div className="overflow-x-auto rounded border border-slate-200 dark:border-slate-700">
                                                                                                                <table className="w-full text-xs">
                                                                                                                    <thead>
                                                                                                                        <tr className="bg-slate-100 dark:bg-slate-800">
                                                                                                                            <th className="px-2 py-1 text-left text-[10px] font-semibold text-slate-500 uppercase">
                                                                                                                                Reinsurer
                                                                                                                            </th>
                                                                                                                            <th className="px-2 py-1 text-left text-[10px] font-semibold text-slate-500 uppercase">
                                                                                                                                Role
                                                                                                                            </th>
                                                                                                                            <th className="px-2 py-1 text-left text-[10px] font-semibold text-slate-500 uppercase">
                                                                                                                                Share
                                                                                                                                %
                                                                                                                            </th>
                                                                                                                            <th className="px-2 py-1 text-left text-[10px] font-semibold text-slate-500 uppercase">
                                                                                                                                SI
                                                                                                                            </th>
                                                                                                                            <th className="px-2 py-1 text-left text-[10px] font-semibold text-slate-500 uppercase">
                                                                                                                                Net
                                                                                                                                Premium
                                                                                                                            </th>
                                                                                                                            <th className="px-2 py-1 text-left text-[10px] font-semibold text-slate-500 uppercase">
                                                                                                                                Commission
                                                                                                                            </th>
                                                                                                                            <th className="px-2 py-1 text-left text-[10px] font-semibold text-slate-500 uppercase">
                                                                                                                                Broker
                                                                                                                            </th>
                                                                                                                            <th className="px-2 py-1 text-left text-[10px] font-semibold text-slate-500 uppercase">
                                                                                                                                PPW
                                                                                                                            </th>
                                                                                                                            <th className="px-2 py-1"></th>
                                                                                                                        </tr>
                                                                                                                    </thead>
                                                                                                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                                                                                                        {treaty.reinsurers.map(
                                                                                                                            (
                                                                                                                                r
                                                                                                                            ) => (
                                                                                                                                <tr
                                                                                                                                    key={
                                                                                                                                        r.id
                                                                                                                                    }
                                                                                                                                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                                                                                                                >
                                                                                                                                    <td className="px-2 py-1 text-xs text-slate-900 dark:text-white font-medium">
                                                                                                                                        {r.reinsurerName ||
                                                                                                                                            r.reinsurer}
                                                                                                                                    </td>
                                                                                                                                    <td className="px-2 py-1">
                                                                                                                                        <span
                                                                                                                                            className={`text-[10px] font-medium px-1.5 py-0.5 rounded capitalize ${r.role === 'leader' ? 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}
                                                                                                                                        >
                                                                                                                                            {
                                                                                                                                                r.role
                                                                                                                                            }
                                                                                                                                        </span>
                                                                                                                                    </td>
                                                                                                                                    <td className="px-2 py-1 text-xs tabular-nums text-slate-600 dark:text-slate-400">
                                                                                                                                        {
                                                                                                                                            r.share
                                                                                                                                        }

                                                                                                                                        %
                                                                                                                                    </td>
                                                                                                                                    <td className="px-2 py-1 text-xs tabular-nums text-slate-600 dark:text-slate-400">
                                                                                                                                        {formatSI(
                                                                                                                                            r.si
                                                                                                                                        )}
                                                                                                                                    </td>
                                                                                                                                    <td className="px-2 py-1 text-xs tabular-nums text-slate-600 dark:text-slate-400">
                                                                                                                                        {formatSI(
                                                                                                                                            r.netPremium
                                                                                                                                        )}
                                                                                                                                    </td>
                                                                                                                                    <td className="px-2 py-1 text-xs tabular-nums text-slate-600 dark:text-slate-400">
                                                                                                                                        {r.commissionType ===
                                                                                                                                        'percent'
                                                                                                                                            ? `${r.commissionPercent}%`
                                                                                                                                            : formatSI(
                                                                                                                                                  r.commissionAmount
                                                                                                                                              )}
                                                                                                                                    </td>
                                                                                                                                    <td className="px-2 py-1 text-xs text-slate-600 dark:text-slate-400">
                                                                                                                                        {r.brokerName ||
                                                                                                                                            '—'}
                                                                                                                                    </td>
                                                                                                                                    <td className="px-2 py-1 text-xs text-slate-600 dark:text-slate-400">
                                                                                                                                        {r.ppwDate
                                                                                                                                            ? formatDisplayDate(
                                                                                                                                                  r.ppwDate
                                                                                                                                              )
                                                                                                                                            : '—'}
                                                                                                                                    </td>
                                                                                                                                    <td className="px-2 py-1">
                                                                                                                                        <div className="flex items-center gap-0.5">
                                                                                                                                            <IconButton
                                                                                                                                                icon={
                                                                                                                                                    <Pencil />
                                                                                                                                                }
                                                                                                                                                variant="ghost"
                                                                                                                                                size="sm"
                                                                                                                                                onClick={() =>
                                                                                                                                                    handleStartNpReiEdit(
                                                                                                                                                        layer.id,
                                                                                                                                                        treaty.id,
                                                                                                                                                        r
                                                                                                                                                    )
                                                                                                                                                }
                                                                                                                                                className="text-slate-400 hover:text-primary-600! dark:hover:text-primary-400!"
                                                                                                                                            />
                                                                                                                                            <IconButton
                                                                                                                                                icon={
                                                                                                                                                    <Trash2 />
                                                                                                                                                }
                                                                                                                                                variant="ghost"
                                                                                                                                                size="sm"
                                                                                                                                                onClick={() =>
                                                                                                                                                    handleDeleteNpReinsurer(
                                                                                                                                                        layer.id,
                                                                                                                                                        treaty.id,
                                                                                                                                                        r.id
                                                                                                                                                    )
                                                                                                                                                }
                                                                                                                                                className="text-slate-400 hover:text-red-600!"
                                                                                                                                            />
                                                                                                                                        </div>
                                                                                                                                    </td>
                                                                                                                                </tr>
                                                                                                                            )
                                                                                                                        )}
                                                                                                                    </tbody>
                                                                                                                </table>
                                                                                                            </div>
                                                                                                        )}
                                                                                                        {treaty
                                                                                                            .reinsurers
                                                                                                            .length ===
                                                                                                            0 &&
                                                                                                            npReiFormTreatyId?.treatyId !==
                                                                                                                treaty.id && (
                                                                                                                <div className="text-center py-1.5 text-[10px] text-slate-400 dark:text-slate-500">
                                                                                                                    No
                                                                                                                    reinsurers
                                                                                                                    yet.
                                                                                                                </div>
                                                                                                            )}
                                                                                                    </td>
                                                                                                </tr>
                                                                                            )}
                                                                                    </React.Fragment>
                                                                                )
                                                                            }
                                                                        )}
                                                                    </tbody>
                                                                </table>
                                                            </div>
                                                        ) : (
                                                            npTreatyFormLayerId !==
                                                                layer.id && (
                                                                <div className="text-center py-2 text-[10px] text-slate-400 dark:text-slate-500">
                                                                    No treaties
                                                                    yet. Click
                                                                    ADD TREATY.
                                                                </div>
                                                            )
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-4 text-xs text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800 rounded-lg border border-dashed border-slate-200 dark:border-slate-700">
                                        No layers added yet.
                                    </div>
                                )}

                                {/* ── NP Facultative Calculation Summary ── */}
                                {npLayers.some((l) =>
                                    l.treaties.some(
                                        (t) => t.reinsurers.length > 0
                                    )
                                ) && (
                                    <div className="mt-4">
                                        <div className="flex items-center gap-2 mb-2">
                                            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                                {t(
                                                    'reinsurance.pages.facultative.facultativeCalculation',
                                                    'FACULTATIVE CALCULATION'
                                                )}
                                            </h3>
                                        </div>
                                        <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                                            <div className="overflow-x-auto">
                                                <table className="w-full">
                                                    <thead>
                                                        <tr className="bg-primary-50/50 dark:bg-primary-900/20">
                                                            {[
                                                                'Layer',
                                                                'Treaty',
                                                                'Reinsurer',
                                                                'Broker',
                                                                'Settlement',
                                                                'Share',
                                                                'SI',
                                                                'OGR Prem',
                                                                'Net Prem',
                                                                'Commission',
                                                                'PPW Date',
                                                            ].map((h) => (
                                                                <th
                                                                    key={h}
                                                                    className="text-left px-2 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase whitespace-nowrap"
                                                                >
                                                                    {h}
                                                                </th>
                                                            ))}
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-xs">
                                                        {npLayers.flatMap(
                                                            (layer) =>
                                                                layer.treaties.flatMap(
                                                                    (treaty) =>
                                                                        treaty.reinsurers.map(
                                                                            (
                                                                                r
                                                                            ) => (
                                                                                <tr
                                                                                    key={`${layer.id}-${treaty.id}-${r.id}`}
                                                                                    className="hover:bg-slate-50 dark:hover:bg-slate-700/30"
                                                                                >
                                                                                    <td className="px-2 py-2 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                                                                        Layer{' '}
                                                                                        {
                                                                                            layer.layerNumber
                                                                                        }
                                                                                        <span className="text-[10px] text-slate-400 ml-1">
                                                                                            (
                                                                                            {formatSI(
                                                                                                layer.deductible
                                                                                            )}{' '}
                                                                                            XS{' '}
                                                                                            {formatSI(
                                                                                                layer.limit
                                                                                            )}

                                                                                            )
                                                                                        </span>
                                                                                    </td>
                                                                                    <td className="px-2 py-2 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                                                                        {treatyTypeOptions.find(
                                                                                            (
                                                                                                o
                                                                                            ) =>
                                                                                                o.value ===
                                                                                                treaty.treatyType
                                                                                        )
                                                                                            ?.label ??
                                                                                            treaty.treatyType}
                                                                                    </td>
                                                                                    <td className="px-2 py-2">
                                                                                        <div className="flex items-center gap-1.5">
                                                                                            <span className="text-slate-900 dark:text-white">
                                                                                                {r.reinsurerName ||
                                                                                                    '—'}
                                                                                            </span>
                                                                                            <span
                                                                                                className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium shrink-0 ${r.role === 'leader' ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-600'}`}
                                                                                            >
                                                                                                {r.role ===
                                                                                                'leader'
                                                                                                    ? 'Leader'
                                                                                                    : 'Follower'}
                                                                                            </span>
                                                                                        </div>
                                                                                    </td>
                                                                                    <td className="px-2 py-2 text-slate-600 dark:text-slate-400">
                                                                                        {r.brokerName ||
                                                                                            'No Broker'}
                                                                                    </td>
                                                                                    <td className="px-2 py-2 text-slate-600 dark:text-slate-400 capitalize whitespace-nowrap">
                                                                                        {
                                                                                            r.settlementWith
                                                                                        }
                                                                                    </td>
                                                                                    <td className="px-2 py-2 text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                                                                        {
                                                                                            r.share
                                                                                        }

                                                                                        %
                                                                                    </td>
                                                                                    <td className="px-2 py-2 text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                                                                        {formatSI(
                                                                                            r.si
                                                                                        )}
                                                                                    </td>
                                                                                    <td className="px-2 py-2 text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                                                                        {formatSI(
                                                                                            r.ogr
                                                                                        )}
                                                                                    </td>
                                                                                    <td className="px-2 py-2 text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                                                                        {formatSI(
                                                                                            r.netPremium
                                                                                        )}
                                                                                    </td>
                                                                                    <td className="px-2 py-2 text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                                                                        {r.commissionType ===
                                                                                        'percent'
                                                                                            ? `${r.commissionPercent}%`
                                                                                            : formatSI(
                                                                                                  r.commissionAmount
                                                                                              )}
                                                                                    </td>
                                                                                    <td className="px-2 py-2 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                                                                        {r.ppwDate
                                                                                            ? formatDisplayDate(
                                                                                                  r.ppwDate
                                                                                              )
                                                                                            : '—'}
                                                                                    </td>
                                                                                </tr>
                                                                            )
                                                                        )
                                                                )
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}{' '}
                {/* end !showReview */}
                {/* Footer */}
                <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-700">
                    {showReview ? (
                        <>
                            {!isViewOnly && (
                                <>
                                    <Button
                                        variant="outline"
                                        icon={<ChevronLeft />}
                                        onClick={() => setShowReview(false)}
                                        disabled={isSubmitting}
                                    >
                                        {t('common.backToEdit', 'Back to Edit')}
                                    </Button>
                                    <Button
                                        variant="success"
                                        icon={<Save />}
                                        onClick={handleConfirmPlace}
                                        disabled={isSubmitting}
                                        loading={isSubmitting}
                                    >
                                        {t(
                                            'reinsurance.pages.facultative.confirmPlace',
                                            'Confirm & Place'
                                        )}
                                    </Button>
                                </>
                            )}
                        </>
                    ) : (
                        <>
                            <Button
                                variant="outline"
                                icon={<Save />}
                                onClick={handleSaveAsDraft}
                                disabled={isSubmitting}
                            >
                                {t(
                                    'reinsurance.pages.facultative.saveAsDraft',
                                    'Save as Draft and Exit'
                                )}
                            </Button>
                            <Button
                                variant="primary"
                                icon={<ArrowRight />}
                                onClick={async () => {
                                    try {
                                        setIsSubmitting(true)
                                        await facultativeArrangementService.processFacPlacement(
                                            buildFacPayload('DRAFT')
                                        )
                                    } catch {
                                        // error handled by apiClient interceptor
                                        return
                                    } finally {
                                        setIsSubmitting(false)
                                    }
                                    setShowReview(true)
                                }}
                                disabled={isSubmitting}
                                loading={isSubmitting}
                            >
                                {t(
                                    'reinsurance.pages.facultative.saveAndProceed',
                                    'Save and Go ahead!'
                                )}
                            </Button>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}

export default FacultativeCreate
