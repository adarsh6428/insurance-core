/**
 * useClaimDetail - Hook for loading full claim detail by ID and managing tab state
 */
import { useState, useCallback, useEffect } from 'react'
import { logger } from '@/utils/logger'
import { getClaimById, DUMMY_CLAIMS } from '@/services/claimService'
import type { ClaimItem } from '@/services/claimService'
import type { ClaimProcessingTab } from '@/types/claimProcessing.types'

// Extra mock claims for detail resolution
const EXTRA_MOCK: ClaimItem[] = [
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
        notes: [
            {
                noteid: 'NOTE-001',
                notetype: 'GENL',
                subject: 'Initial Assessment',
                description:
                    'Claim received. Documents verified. Awaiting survey report.',
                createdby: 'CLMH001',
                createdon: '2025-01-10T10:30:00Z',
            },
        ],
        auditdetails: {
            addeddate: '2025-01-10T08:00:00Z',
            addedby: 'SYSTEM',
        },
    },
]

const ALL_MOCK = [...DUMMY_CLAIMS, ...EXTRA_MOCK]

interface IUseClaimDetailReturn {
    claim: ClaimItem | null
    isLoading: boolean
    hasError: boolean
    activeTab: ClaimProcessingTab
    setActiveTab: (tab: ClaimProcessingTab) => void
    reloadClaim: () => Promise<void>
}

const useClaimDetail = (claimId: string): IUseClaimDetailReturn => {
    const [claim, setClaim] = useState<ClaimItem | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [hasError, setHasError] = useState(false)
    const [activeTab, setActiveTab] = useState<ClaimProcessingTab>('details')

    const loadClaim = useCallback(async () => {
        if (!claimId) return
        setIsLoading(true)
        setHasError(false)
        try {
            const result = await getClaimById(claimId)
            if (result) {
                setClaim(result)
            } else {
                // Fall back to mock data
                const mock = ALL_MOCK.find((c) => c.claimid === claimId)
                if (mock) {
                    setClaim(mock)
                } else {
                    setHasError(true)
                }
            }
        } catch (error) {
            logger.error('useClaimDetail', 'Failed to load claim', error)
            // Fall back to mock data
            const mock = ALL_MOCK.find((c) => c.claimid === claimId)
            if (mock) {
                setClaim(mock)
            } else {
                setHasError(true)
            }
        } finally {
            setIsLoading(false)
        }
    }, [claimId])

    useEffect(() => {
        loadClaim()
    }, [loadClaim])

    return {
        claim,
        isLoading,
        hasError,
        activeTab,
        setActiveTab,
        reloadClaim: loadClaim,
    }
}

export { useClaimDetail }
