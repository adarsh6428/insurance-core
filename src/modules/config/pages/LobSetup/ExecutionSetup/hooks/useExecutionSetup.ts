import { useState, useCallback, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import type {
    IStatusImpactRow,
    ILockApplicabilityRow,
    IBatchRuleItem,
    ICommunicationRuleItem,
} from '../types'

// ============ MOCK DATA ============
const MOCK_STATUS_IMPACT_ROWS: IStatusImpactRow[] = [
    {
        id: '1',
        table: '',
        statusType: '',
        toStatus: '',
        appliedOn: '',
        isNew: true,
    },
]

const MOCK_LOCK_ROWS: ILockApplicabilityRow[] = [
    { id: '1', type: 'Permanent', table: '', column: '', isNew: true },
    { id: '2', type: 'Temporary', table: '', column: '', isNew: true },
]

// ============ HOOK ============
export const useExecutionSetup = () => {
    // Toggle states
    const [accountingType, setAccountingType] = useState('financial')
    const [executionType, setExecutionType] = useState('batch-wise')
    const [communicationType, setCommunicationType] = useState('required')
    const [statusImpactType, setStatusImpactType] = useState('standard')
    const [lockApplicabilityType, setLockApplicabilityType] =
        useState('applicable')

    // Batch rules (saved from batch rules page via navigation state)
    const location = useLocation()
    const [batchRules, setBatchRules] = useState<IBatchRuleItem[]>(() => {
        const state = location.state as { batchRules?: IBatchRuleItem[] } | null
        return state?.batchRules ?? []
    })

    // Communication rules (saved from communication rules page via navigation state)
    const [communicationRules, setCommunicationRules] = useState<
        ICommunicationRuleItem[]
    >(() => {
        const state = location.state as {
            communicationRules?: ICommunicationRuleItem[]
        } | null
        return state?.communicationRules ?? []
    })

    // Update rules when navigating back from sub-pages
    useEffect(() => {
        const state = location.state as {
            batchRules?: IBatchRuleItem[]
            communicationRules?: ICommunicationRuleItem[]
        } | null
        if (state?.batchRules) {
            setBatchRules(state.batchRules)
        }
        if (state?.communicationRules) {
            setCommunicationRules(state.communicationRules)
        }
    }, [location.state])

    // Table data
    const [statusImpactRows, setStatusImpactRows] = useState<
        IStatusImpactRow[]
    >(MOCK_STATUS_IMPACT_ROWS)
    const [lockRows, setLockRows] =
        useState<ILockApplicabilityRow[]>(MOCK_LOCK_ROWS)

    // Other Impacts
    const [receiptCheck, setReceiptCheck] = useState('')
    const [payoutImpact, setPayoutImpact] = useState('')
    const [indirectTax, setIndirectTax] = useState('')
    const [commissionImpact, setCommissionImpact] = useState('')
    const [tdsApplicability, setTdsApplicability] = useState('')

    // ============ STATUS IMPACT ACTIONS ============
    const addStatusImpactRow = useCallback(() => {
        const newRow: IStatusImpactRow = {
            id: `new-${Date.now()}`,
            table: '',
            statusType: '',
            toStatus: '',
            appliedOn: '',
            isNew: true,
        }
        setStatusImpactRows((prev) => [...prev, newRow])
    }, [])

    const updateStatusImpactRow = useCallback(
        (id: string, field: keyof IStatusImpactRow, value: string) => {
            setStatusImpactRows((prev) =>
                prev.map((row) =>
                    row.id === id ? { ...row, [field]: value } : row
                )
            )
        },
        []
    )

    const removeStatusImpactRow = useCallback((id: string) => {
        setStatusImpactRows((prev) => prev.filter((row) => row.id !== id))
    }, [])

    // ============ LOCK APPLICABILITY ACTIONS ============
    const addLockRow = useCallback(() => {
        const newRow: ILockApplicabilityRow = {
            id: `new-${Date.now()}`,
            type: '',
            table: '',
            column: '',
            isNew: true,
        }
        setLockRows((prev) => [...prev, newRow])
    }, [])

    const updateLockRow = useCallback(
        (id: string, field: keyof ILockApplicabilityRow, value: string) => {
            setLockRows((prev) =>
                prev.map((row) =>
                    row.id === id ? { ...row, [field]: value } : row
                )
            )
        },
        []
    )

    const removeLockRow = useCallback((id: string) => {
        setLockRows((prev) => prev.filter((row) => row.id !== id))
    }, [])

    // ============ SAVE HANDLERS ============
    const handleSaveDraft = useCallback(() => {
        // TODO: Implement save draft API call
    }, [])

    const handleCompleteAndSave = useCallback(() => {
        // TODO: Implement complete & save API call
    }, [])

    return {
        // Toggle states
        accountingType,
        setAccountingType,
        executionType,
        setExecutionType,
        communicationType,
        setCommunicationType,
        statusImpactType,
        setStatusImpactType,
        lockApplicabilityType,
        setLockApplicabilityType,

        // Batch rules
        batchRules,
        setBatchRules,

        // Communication rules
        communicationRules,

        // Table data
        statusImpactRows,
        lockRows,

        // Status Impact actions
        addStatusImpactRow,
        updateStatusImpactRow,
        removeStatusImpactRow,

        // Lock actions
        addLockRow,
        updateLockRow,
        removeLockRow,

        // Other impacts
        receiptCheck,
        setReceiptCheck,
        payoutImpact,
        setPayoutImpact,
        indirectTax,
        setIndirectTax,
        commissionImpact,
        setCommissionImpact,
        tdsApplicability,
        setTdsApplicability,

        // Save
        handleSaveDraft,
        handleCompleteAndSave,
    }
}
