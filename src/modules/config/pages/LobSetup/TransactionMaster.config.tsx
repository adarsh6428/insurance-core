import { Plus } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import type {
    TransactionMaster as TransactionMasterType,
    SubItemProps,
    TransactionMasterConfigParams,
} from '../../types/LobSetup'

export const getTransactionMasterConfig = ({
    t,
    navigate,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    selectedConfig,
    setSelectedConfig,
}: TransactionMasterConfigParams) => {
    /**
     * Shared navigation handler for transaction actions
     */
    const handleNavigation = (
        target: string,
        transaction: TransactionMasterType | null,
        calcstep: string = 'TRANSACTION'
    ) => {
        // Read fresh config from store to avoid stale closure
        const currentConfig = useAuthStore.getState().selectedConfig
        setSelectedConfig({
            ...currentConfig,
            lob: transaction?.lob || currentConfig.lob,
            sublob: transaction?.sublob || currentConfig.sublob,
            transactioncode: transaction ? transaction.transactioncode : null,
            transactionname: transaction ? transaction.transactionname : null,
            calcstep,
        })
        navigate(target)
    }

    /**
     * Get sub-items list for a specific transaction
     */
    const getSubItems = (
        transaction: TransactionMasterType | null,
        calcstep: string = 'TRANSACTION'
    ): SubItemProps[] => [
        {
            label: t('config.transactionMaster.subItems.enquiry', 'Enquiry'),
            actions: [
                {
                    label: t(
                        'config.transactionMaster.subActions.eligibility',
                        'Eligibility'
                    ),
                    onClick: () =>
                        handleNavigation(
                            '/config/status-mapping',
                            transaction,
                            calcstep
                        ),
                },
                {
                    label: t(
                        'config.transactionMaster.subActions.input',
                        'Input'
                    ),
                    onClick: () =>
                        handleNavigation(
                            '/config/keywords',
                            transaction,
                            calcstep
                        ),
                },
                {
                    label: t(
                        'config.transactionMaster.subActions.rate',
                        'Rate'
                    ),
                    onClick: () =>
                        handleNavigation(
                            '/config/rate-tables',
                            transaction,
                            calcstep
                        ),
                },
                {
                    label: t(
                        'config.transactionMaster.subActions.calculation',
                        'Calculation'
                    ),
                    onClick: () =>
                        handleNavigation(
                            '/config/formulas',
                            transaction,
                            calcstep
                        ),
                },
                {
                    label: t(
                        'config.transactionMaster.subActions.validation',
                        'Validation'
                    ),
                    onClick: () =>
                        handleNavigation(
                            '/config/validation-rules',
                            transaction,
                            calcstep
                        ),
                },
            ],
        },
        {
            label: t('config.transactionMaster.subItems.proposal', 'Proposal'),
            actions: [
                {
                    label: t(
                        'config.transactionMaster.subActions.proposalForm',
                        'Proposal Form'
                    ),
                },
            ],
        },
        {
            label: t('config.transactionMaster.subItems.stpRule', 'STP Rule'),
            actions: [
                {
                    label: t(
                        'config.transactionMaster.subActions.stpRule',
                        'STP Rule'
                    ),
                },
            ],
        },
        {
            label: t('config.transactionMaster.subItems.workflow', 'Workflow'),
            actions: [
                {
                    label: t(
                        'config.transactionMaster.subActions.workflow',
                        'Workflow'
                    ),
                },
            ],
        },
        {
            label: t('config.transactionMaster.subItems.document', 'Document'),
            actions: [
                {
                    label: t(
                        'config.transactionMaster.subActions.setup',
                        'Setup'
                    ),
                },
            ],
        },
        {
            label: t(
                'config.transactionMaster.subItems.execution',
                'Execution'
            ),
            actions: [
                {
                    label: t(
                        'config.transactionMaster.subActions.execution',
                        'Execution'
                    ),
                    onClick: () =>
                        handleNavigation(
                            '/config/execution-setup',
                            transaction,
                            calcstep
                        ),
                },
            ],
        },
    ]

    const getActions = (onCreate: () => void) => [
        {
            key: 'create',
            label: t('common.create', 'Create'),
            icon: <Plus className="w-4 h-4" />,
            onClick: onCreate,
            variant: 'primary' as const,
        },
    ]

    /**
     * Get sub-items for "All Transactions" — no specific transaction, passes null
     */
    const getSubItemsForAll = (): SubItemProps[] => getSubItems(null)

    /**
     * Get sub-items for "Policy" — only Enquiry & Document with calcstep POLICY and transactioncode ISSU
     */
    const policyTransaction = {
        transactioncode: 'ISSU',
        transactionname: null,
    } as unknown as TransactionMasterType
    const getSubItemsForPolicy = (): SubItemProps[] => {
        const allItems = getSubItems(policyTransaction, 'POLICY')
        return allItems
            .filter((item) => {
                const label = (
                    typeof item.label === 'string' ? item.label : ''
                ).toLowerCase()
                return label.includes('enquiry') || label.includes('document')
            })
            .map((item) => {
                const label = (
                    typeof item.label === 'string' ? item.label : ''
                ).toLowerCase()
                if (label.includes('enquiry')) {
                    return {
                        ...item,
                        actions: item.actions.filter((action) => {
                            const actionLabel = (
                                typeof action.label === 'string'
                                    ? action.label
                                    : ''
                            ).toLowerCase()
                            return !actionLabel.includes('eligibility')
                        }),
                    }
                }
                return item
            })
    }

    return { getSubItems, getSubItemsForAll, getSubItemsForPolicy, getActions }
}
