/**
 * useClaimsWorkspace - Hook for managing claims workspace listing, filters, and queue tabs
 */
import { useState, useCallback, useMemo } from 'react'
import { useAuthStore } from '@/store'
import { logger } from '@/utils/logger'
import {
    getAllClaims,
    getMyQueueClaims,
    getPoolClaims,
    DUMMY_CLAIMS,
} from '@/services/claimService'
import type {
    ClaimItem,
    ClaimStatus,
    ClaimSource,
    ClaimWorkflowDetails,
} from '@/services/claimService'
import type {
    ClaimQueueView,
    IClaimQueueFilters,
} from '@/types/claimProcessing.types'

// Additional mock claims to augment DUMMY_CLAIMS
const EXTRA_MOCK_CLAIMS: ClaimItem[] = [
    {
        claimid: 'CLM-2025-000003',
        claimnumber: 'CLM-2025-000003',
        claimsource: 'HLTH',
        status: 'UNDR',
        intimationdate: '2025-01-10T08:00:00Z',
        lossdate: '2025-01-09T12:00:00Z',
        lossdescription:
            'Hospitalization for cardiac procedure. Bypass surgery recommended.',
        losstype: 'Health',
        losslocation: 'Fortis Hospital, Gurugram',
        claimamount: 450000,
        reserveamount: 400000,
        lob: 'HLTH',
        sublob: 'GMC',
        policydetails: {
            policyid: 'POL-2024-300123',
            policynumber: 'HLTH/GMC/2024/300123',
            policyholder: 'Infosys BPO Ltd',
            lob: 'HLTH',
            sublob: 'GMC',
            productname: 'Group Mediclaim',
            suminsured: 500000,
            effectivedate: '2024-04-01',
            expirydate: '2025-03-31',
        },
        claimantdetails: {
            claimantid: 'CLMT-003',
            claimantname: 'Amit Verma',
            claimanttype: 'INSURED',
            contactnumber: '+91-9812345678',
            email: 'amit.verma@email.com',
        },
        workflowdetails: {
            wfrequestid: 1003,
            workflowstatus: 'UNDR',
            assignedto: 'CLMH001',
            assignedby: 'ADMIN001',
            assignedon: '2025-01-10T09:00:00Z',
            allowedactions: [
                { actioncode: 'APPROVE', actionname: 'Approve' },
                { actioncode: 'REJECT', actionname: 'Reject' },
                { actioncode: 'HOLD', actionname: 'Hold' },
            ],
        },
        reserves: [
            {
                reserveid: 'RES-001',
                reservetype: 'INIT',
                amount: 400000,
                remarks: 'Initial reserve based on estimated surgery cost',
                createdby: 'CLMH001',
                createdon: '2025-01-10T10:00:00Z',
                approvalstatus: 'APPR',
            },
        ],
        auditdetails: {
            addeddate: '2025-01-10T08:00:00Z',
            addedby: 'SYSTEM',
        },
    },
    {
        claimid: 'CLM-2025-000004',
        claimnumber: 'CLM-2025-000004',
        claimsource: 'MARN',
        status: 'SURV',
        intimationdate: '2025-01-12T14:30:00Z',
        lossdate: '2025-01-11T20:00:00Z',
        lossdescription:
            'Cargo damage during transit. Container fell from crane during unloading.',
        losstype: 'Cargo Damage',
        losslocation: 'JNPT Port, Mumbai',
        claimamount: 1200000,
        reserveamount: 1000000,
        lob: 'MARN',
        sublob: 'CARGO',
        policydetails: {
            policyid: 'POL-2024-400789',
            policynumber: 'MARN/CRG/2024/400789',
            policyholder: 'Global Trade Corp',
            lob: 'MARN',
            sublob: 'CARGO',
            productname: 'Marine Cargo Insurance',
            suminsured: 10000000,
            effectivedate: '2024-08-01',
            expirydate: '2025-07-31',
        },
        workflowdetails: {
            wfrequestid: 1004,
            workflowstatus: 'SURV',
            assignedto: 'CLMH002',
            allowedactions: [
                { actioncode: 'RESERVE', actionname: 'Update Reserve' },
            ],
        },
        auditdetails: {
            addeddate: '2025-01-12T14:30:00Z',
            addedby: 'SYSTEM',
        },
    },
    {
        claimid: 'CLM-2025-000005',
        claimnumber: 'CLM-2025-000005',
        claimsource: 'MOTR',
        status: 'APPR',
        intimationdate: '2025-01-05T11:00:00Z',
        lossdate: '2025-01-04T18:00:00Z',
        lossdescription: 'Theft of vehicle from parking lot. FIR filed.',
        losstype: 'Theft',
        losslocation: 'Connaught Place, New Delhi',
        claimamount: 600000,
        reserveamount: 550000,
        settledamount: 520000,
        lob: 'MOTR',
        sublob: 'PVT',
        policydetails: {
            policyid: 'POL-2024-100890',
            policynumber: 'MOTR/PVT/2024/100890',
            policyholder: 'Priya Gupta',
            lob: 'MOTR',
            sublob: 'PVT',
            productname: 'Comprehensive Motor Insurance',
            suminsured: 750000,
            effectivedate: '2024-09-01',
            expirydate: '2025-08-31',
        },
        workflowdetails: {
            wfrequestid: 1005,
            workflowstatus: 'APPR',
            assignedto: 'CLMH001',
            allowedactions: [
                { actioncode: 'SETTLE', actionname: 'Process Settlement' },
                { actioncode: 'CLOSE', actionname: 'Close Claim' },
            ],
        },
        auditdetails: {
            addeddate: '2025-01-05T11:00:00Z',
            addedby: 'SYSTEM',
        },
    },
    {
        claimid: 'CLM-2025-000006',
        claimnumber: 'CLM-2025-000006',
        claimsource: 'LIAB',
        status: 'INIT',
        intimationdate: '2025-01-15T16:00:00Z',
        lossdate: '2025-01-14T10:00:00Z',
        lossdescription:
            'Third party injury claim. Slip and fall at insured premises.',
        losstype: 'Third Party',
        losslocation: 'Phoenix Mall, Bangalore',
        claimamount: 200000,
        reserveamount: 150000,
        lob: 'LIAB',
        sublob: 'PL',
        policydetails: {
            policyid: 'POL-2024-500345',
            policynumber: 'LIAB/PL/2024/500345',
            policyholder: 'Phoenix Group Retail',
            lob: 'LIAB',
            sublob: 'PL',
            productname: 'Public Liability Insurance',
            suminsured: 5000000,
            effectivedate: '2024-01-01',
            expirydate: '2024-12-31',
        },
        workflowdetails: {
            wfrequestid: 1006,
            workflowstatus: 'INIT',
            allowedactions: [{ actioncode: 'ASSIGN', actionname: 'Assign' }],
        },
        auditdetails: {
            addeddate: '2025-01-15T16:00:00Z',
            addedby: 'SYSTEM',
        },
    },
]

const ALL_MOCK_CLAIMS = [...DUMMY_CLAIMS, ...EXTRA_MOCK_CLAIMS]

interface IUseClaimsWorkspaceReturn {
    claims: ClaimItem[]
    isLoading: boolean
    hasError: boolean
    activeView: ClaimQueueView
    filters: IClaimQueueFilters
    myQueueCount: number
    poolCount: number
    allCount: number
    setActiveView: (view: ClaimQueueView) => void
    setStatusFilter: (statuses: string[]) => void
    setSourceFilter: (sources: string[]) => void
    setDateRange: (from: string, to: string) => void
    setSearchTerm: (term: string) => void
    refreshClaims: () => Promise<void>
}

const useClaimsWorkspace = (): IUseClaimsWorkspaceReturn => {
    const user = useAuthStore((s) => s.user)
    const [isLoading, setIsLoading] = useState(false)
    const [hasError, setHasError] = useState(false)
    const [allClaims, setAllClaims] = useState<ClaimItem[]>(ALL_MOCK_CLAIMS)
    const [filters, setFilters] = useState<IClaimQueueFilters>({
        view: 'myQueue',
        status: [],
        claimType: [],
        fromDate: '',
        toDate: '',
        searchTerm: '',
    })

    const userId = user?.id || 'CLMH001'

    const setActiveView = useCallback((view: ClaimQueueView) => {
        setFilters((prev) => ({ ...prev, view }))
    }, [])

    const setStatusFilter = useCallback((statuses: string[]) => {
        setFilters((prev) => ({ ...prev, status: statuses }))
    }, [])

    const setSourceFilter = useCallback((sources: string[]) => {
        setFilters((prev) => ({ ...prev, claimType: sources }))
    }, [])

    const setDateRange = useCallback((from: string, to: string) => {
        setFilters((prev) => ({ ...prev, fromDate: from, toDate: to }))
    }, [])

    const setSearchTerm = useCallback((term: string) => {
        setFilters((prev) => ({ ...prev, searchTerm: term }))
    }, [])

    const refreshClaims = useCallback(async () => {
        setIsLoading(true)
        setHasError(false)
        try {
            let result: ClaimItem[] = []
            if (filters.view === 'myQueue') {
                result = await getMyQueueClaims('CLMH', userId)
            } else if (filters.view === 'pool') {
                result = await getPoolClaims('CLMH', userId)
            } else {
                result = await getAllClaims({
                    status: (filters.status || []) as ClaimStatus[],
                    claimsource: (filters.claimType || []) as ClaimSource[],
                    fromdate: filters.fromDate,
                    todate: filters.toDate,
                })
            }
            if (result.length > 0) {
                setAllClaims(result)
            }
        } catch (error) {
            logger.error('useClaimsWorkspace', 'Failed to load claims', error)
            setHasError(true)
        } finally {
            setIsLoading(false)
        }
    }, [
        filters.view,
        filters.status,
        filters.claimType,
        filters.fromDate,
        filters.toDate,
        userId,
    ])

    // Filter claims by view and search
    const claims = useMemo(() => {
        let filtered = [...allClaims]

        // Filter by view
        if (filters.view === 'myQueue') {
            filtered = filtered.filter((c) => {
                const wf = c.workflowdetails as ClaimWorkflowDetails
                return wf?.assignedto === userId
            })
        } else if (filters.view === 'pool') {
            filtered = filtered.filter((c) => {
                const wf = c.workflowdetails as ClaimWorkflowDetails
                return !wf?.assignedto
            })
        }

        // Filter by status
        if (filters.status && filters.status.length > 0) {
            filtered = filtered.filter((c) =>
                filters.status!.includes(c.status)
            )
        }

        // Filter by source
        if (filters.claimType && filters.claimType.length > 0) {
            filtered = filtered.filter((c) =>
                filters.claimType!.includes(c.claimsource)
            )
        }

        // Filter by search term
        if (filters.searchTerm) {
            const term = filters.searchTerm.toLowerCase()
            filtered = filtered.filter(
                (c) =>
                    c.claimid.toLowerCase().includes(term) ||
                    (c.claimnumber || '').toLowerCase().includes(term) ||
                    (c.policydetails?.policyholder || '')
                        .toLowerCase()
                        .includes(term) ||
                    (c.policydetails?.policynumber || '')
                        .toLowerCase()
                        .includes(term) ||
                    (c.lossdescription || '').toLowerCase().includes(term)
            )
        }

        return filtered
    }, [allClaims, filters, userId])

    // Queue counts
    const myQueueCount = useMemo(
        () =>
            allClaims.filter((c) => {
                const wf = c.workflowdetails as ClaimWorkflowDetails
                return wf?.assignedto === userId
            }).length,
        [allClaims, userId]
    )

    const poolCount = useMemo(
        () =>
            allClaims.filter((c) => {
                const wf = c.workflowdetails as ClaimWorkflowDetails
                return !wf?.assignedto
            }).length,
        [allClaims]
    )

    const allCount = allClaims.length

    return {
        claims,
        isLoading,
        hasError,
        activeView: filters.view,
        filters,
        myQueueCount,
        poolCount,
        allCount,
        setActiveView,
        setStatusFilter,
        setSourceFilter,
        setDateRange,
        setSearchTerm,
        refreshClaims,
    }
}

export { useClaimsWorkspace }
