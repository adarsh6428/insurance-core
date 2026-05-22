import { clsx } from 'clsx'
import {
    Activity,
    Search,
    Database,
    Settings2,
    ArrowUpRight,
} from 'lucide-react'
import { useState, useMemo, useEffect } from 'react'
import {
    useNavigate,
    useParams,
    useSearchParams,
    useLocation,
} from 'react-router-dom'
import {
    LoadingPlaceholder,
    Button,
    ListingHeader,
    Badge,
    Accordion,
    AccordionItem,
} from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'

import { useTransactionMasterData } from '../../hooks/LobSetup/useTransactionMaster'
import type { ProductMaster } from '../../types'
import type {
    TransactionMaster as TransactionMasterType,
    SubItemProps,
    TransactionRowPropsExtended,
    FinancialTypeSectionPropsExtended,
} from '../../types/LobSetup'

import { getTransactionMasterConfig } from './TransactionMaster.config'
import { AddNewTransaction } from './AddNewTransaction'

/**
 * Sub-item row inside an expanded transaction
 */
function SubItemRow({ label, actions }: SubItemProps) {
    const { t } = useTranslation()
    return (
        <div
            className={clsx(
                'group flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3',
                'px-1.5 py-2 rounded-lg',
                'border-l-2 border-l-transparent hover:border-l-primary-400',
                'bg-white dark:bg-slate-900',
                'border border-slate-200 dark:border-slate-800',
                'hover:bg-primary-50/60 dark:hover:bg-primary-900/20',
                'transition-colors duration-150'
            )}
        >
            {/* Icon + Label */}
            <div className="flex items-center gap-2 min-w-0 flex-1">
                <div
                    className={clsx(
                        'w-7 h-7 shrink-0 rounded-md flex items-center justify-center',
                        'bg-slate-50 dark:bg-slate-800',
                        'border border-slate-200 dark:border-slate-700',
                        'group-hover:bg-primary-100 dark:group-hover:bg-primary-900/60',
                        'group-hover:border-primary-200 dark:group-hover:border-primary-700',
                        'transition-colors duration-150'
                    )}
                >
                    <Activity className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 group-hover:text-primary-500 dark:group-hover:text-primary-400 transition-colors duration-150" />
                </div>
                <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                    {t(label)}
                </span>
            </div>

            {/* Action Chips */}
            <div className="flex flex-wrap items-center gap-1.5 pl-9 sm:pl-0 sm:shrink-0 lg:justify-end">
                {actions.map((action, idx) => (
                    <Badge
                        key={idx}
                        variant="primary"
                        onClick={action.onClick}
                        className="hover:scale-105 transition-transform duration-300 cursor-pointer"
                    >
                        <div className="flex items-center justify-center gap-1">
                            {t(action.label)}
                            <ArrowUpRight className="size-4" />
                        </div>
                    </Badge>
                ))}
            </div>
        </div>
    )
}

/**
 * Expandable transaction row using AccordionItem
 */
function TransactionRow({
    transaction,
    isOpen,
    onToggle,
    getSubItems,
}: TransactionRowPropsExtended) {
    const subItems = getSubItems(transaction)

    const header = (
        <div className="flex items-center gap-4">
            <div
                className={clsx(
                    'w-8 h-8 rounded-lg flex items-center justify-center border transition-all duration-500 shadow-xs',
                    isOpen
                        ? 'bg-primary-500 border-primary-400 text-white shadow-lg shadow-primary-500/20 scale-105'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-700 text-slate-400 group-hover:border-primary-100 dark:group-hover:border-primary-900 group-hover:text-primary-500'
                )}
            >
                <Settings2 className="w-4 h-4 transition-transform duration-500" />
            </div>
            <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                    {transaction?.transactionname ?? null}
                </h4>
                <code className="text-[10px] text-slate-400 font-bold uppercase bg-slate-100 dark:bg-slate-800 px-1.5 py-1 rounded-lg shadow-none">
                    {transaction?.transactioncode ?? null}
                </code>
            </div>
        </div>
    )

    return (
        <AccordionItem
            id={String(transaction.id)}
            header={header}
            isOpen={isOpen}
            onToggle={onToggle}
            className={clsx(
                'mx-3 my-1.5 rounded-lg border transition-all duration-200',
                isOpen
                    ? 'border-primary-100 dark:border-primary-900/30 bg-primary-50/30 dark:bg-primary-900/10'
                    : 'border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:border-slate-200 dark:hover:border-slate-700'
            )}
            headerClassName={clsx(
                'flex items-center justify-between px-3 py-2 cursor-pointer transition-colors group outline-hidden rounded-lg',
                isOpen
                    ? 'bg-primary-50/40 dark:bg-primary-900/15'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
            )}
            bodyClassName="p-2 border-t border-slate-100 dark:border-slate-800/50"
        >
            <div className="rounded-md border border-slate-100 dark:border-slate-700/50 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800/60 overflow-hidden">
                {subItems.map((item, idx) => (
                    <SubItemRow key={idx} {...item} />
                ))}
            </div>
        </AccordionItem>
    )
}

/**
 * All Transactions accordion — shows 6 sub-item category rows with action chips
 */
function AllTransactionsAccordion({
    getSubItemsForAll,
}: {
    getSubItemsForAll: () => SubItemProps[]
}) {
    const [isExpanded, setIsExpanded] = useState(false)

    const subItems = getSubItemsForAll()

    const header = (
        <div className="flex items-center gap-3 w-full">
            <Database
                className={clsx(
                    'w-4 h-4 shrink-0 transition-colors',
                    isExpanded ? 'text-primary-500' : 'text-slate-400'
                )}
            />
            <span
                className={clsx(
                    'text-sm font-semibold capitalize transition-colors',
                    isExpanded
                        ? 'text-primary-600 dark:text-primary-400'
                        : 'text-slate-700 dark:text-slate-300'
                )}
            >
                All
            </span>
        </div>
    )

    return (
        <AccordionItem
            id="all-transactions"
            header={header}
            isOpen={isExpanded}
            onToggle={() => setIsExpanded(!isExpanded)}
            className={clsx(
                'bg-white dark:bg-slate-900 border rounded-lg overflow-hidden transition-all duration-200',
                isExpanded
                    ? 'border-primary-200 dark:border-primary-800 shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            )}
            headerClassName="flex items-center justify-between px-4 py-2.5 cursor-pointer transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-800/20"
            bodyClassName="border-t border-slate-100 dark:border-slate-800 p-3"
        >
            <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 divide-y divide-slate-100 dark:divide-slate-800/60 overflow-hidden">
                {subItems.map((item, idx) => (
                    <SubItemRow key={idx} {...item} />
                ))}
            </div>
        </AccordionItem>
    )
}

/**
 * Policy accordion — shows only Enquiry & Document sub-items
 */
function PolicyAccordion({
    getSubItemsForPolicy,
}: {
    getSubItemsForPolicy: () => SubItemProps[]
}) {
    const [isExpanded, setIsExpanded] = useState(false)
    const policySubItems = getSubItemsForPolicy()

    const header = (
        <div className="flex items-center gap-3 w-full">
            <Database
                className={clsx(
                    'w-4 h-4 shrink-0 transition-colors',
                    isExpanded ? 'text-primary-500' : 'text-slate-400'
                )}
            />
            <span
                className={clsx(
                    'text-sm font-semibold capitalize transition-colors',
                    isExpanded
                        ? 'text-primary-600 dark:text-primary-400'
                        : 'text-slate-700 dark:text-slate-300'
                )}
            >
                Policy Issuance
            </span>
        </div>
    )

    return (
        <AccordionItem
            id="policy"
            header={header}
            isOpen={isExpanded}
            onToggle={() => setIsExpanded(!isExpanded)}
            className={clsx(
                'bg-white dark:bg-slate-900 border rounded-lg overflow-hidden transition-all duration-200',
                isExpanded
                    ? 'border-primary-200 dark:border-primary-800 shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            )}
            headerClassName="flex items-center justify-between px-4 py-2.5 cursor-pointer transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-800/20"
            bodyClassName="border-t border-slate-100 dark:border-slate-800 p-3"
        >
            <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 divide-y divide-slate-100 dark:divide-slate-800/60 overflow-hidden">
                {policySubItems.map((item, idx) => (
                    <SubItemRow key={idx} {...item} />
                ))}
            </div>
        </AccordionItem>
    )
}

/**
 * Grouping section per financial type
 */
function FinancialTypeSection({
    title,
    transactions,
    count,
    getSubItems,
}: FinancialTypeSectionPropsExtended) {
    const { t } = useTranslation()
    const [isExpanded, setIsExpanded] = useState(false)
    const txCount = count ?? transactions?.length ?? 0

    const header = (
        <div className="flex items-center gap-3 w-full">
            <Database
                className={clsx(
                    'w-4 h-4 shrink-0 transition-colors',
                    isExpanded ? 'text-primary-500' : 'text-slate-400'
                )}
            />
            <span
                className={clsx(
                    'text-sm font-semibold capitalize transition-colors',
                    isExpanded
                        ? 'text-primary-600 dark:text-primary-400'
                        : 'text-slate-700 dark:text-slate-300'
                )}
            >
                {title}
            </span>
            <div className="flex-1" />
            <Badge variant={isExpanded ? 'primary' : 'default'} size="xs">
                {txCount}
            </Badge>
        </div>
    )

    return (
        <AccordionItem
            id={title}
            header={header}
            isOpen={isExpanded}
            onToggle={() => setIsExpanded(!isExpanded)}
            className={clsx(
                'bg-white dark:bg-slate-900 border rounded-lg overflow-hidden transition-all duration-200',
                isExpanded
                    ? 'border-primary-200 dark:border-primary-800 shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            )}
            headerClassName="flex items-center justify-between px-4 py-2.5 cursor-pointer transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-800/20"
            bodyClassName="border-t border-slate-100 dark:border-slate-800 py-2 bg-slate-50/30 dark:bg-slate-950/20"
        >
            {transactions?.length > 0 ? (
                <Accordion multiple={true}>
                    {({ isOpen, toggle }) => (
                        <div className="flex flex-col">
                            {transactions.map(
                                (transaction: TransactionMasterType) => (
                                    <TransactionRow
                                        key={transaction.id}
                                        transaction={transaction}
                                        getSubItems={getSubItems}
                                        isOpen={isOpen(String(transaction.id))}
                                        onToggle={() =>
                                            toggle(String(transaction.id))
                                        }
                                    />
                                )
                            )}
                        </div>
                    )}
                </Accordion>
            ) : (
                <div className="px-4 py-8 text-center text-slate-400 dark:text-slate-500 text-sm">
                    {t(
                        'config.transactionMaster.noTransactionsFound',
                        'No transactions found in this category.'
                    )}
                </div>
            )}
        </AccordionItem>
    )
}

/**
 * Transaction Master Configuration Page
 */
export function TransactionMaster() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()
    const { id } = useParams()
    const [searchParams] = useSearchParams()
    const parentLobId = searchParams.get('lob')
    const [searchTerm, setSearchTerm] = useState('')

    // Check if we have product context from state
    const productContext = location.state?.product as ProductMaster | undefined

    // Determine LOB and Sub-LOB codes based on context
    const isAllLob = id === 'ALL'
    const activeLob = isAllLob
        ? null
        : productContext?.lobcode || parentLobId || id || null
    const activeSubLob = isAllLob
        ? null
        : productContext
          ? productContext.sublobcode
          : parentLobId
            ? id
            : null

    const {
        transactions = [],
        financialTypes = [],
        isLoading,
        error,
        refetch,
    } = useTransactionMasterData(activeLob, activeSubLob)

    const { selectedConfig, setSelectedConfig } = useAuthStore()

    const { getSubItems, getSubItemsForAll, getSubItemsForPolicy, getActions } =
        getTransactionMasterConfig({
            t,
            navigate,
            selectedConfig,
            setSelectedConfig,
        })

    const [isModalOpen, setIsModalOpen] = useState(false)

    // actions button to create new transaction
    const headerActions = getActions(() => setIsModalOpen(true))

    // useEffect to set the data correctly when user comes to transaction listing page
    useEffect(() => {
        setSelectedConfig({
            ...selectedConfig,
            transactioncode: null,
            transactionname: null,
            calcstep: null,
        })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const filteredTransactions = useMemo(() => {
        const base = transactions.filter((tx) => tx.financialtype !== 'NWBS')
        if (!searchTerm) return base
        const q = searchTerm.toLowerCase()
        return base.filter(
            (tx) =>
                tx.transactionname.toLowerCase().includes(q) ||
                tx.transactioncode?.toLowerCase().includes(q)
        )
    }, [transactions, searchTerm])

    const groupedTransactions = useMemo(() => {
        const groups: Record<string, TransactionMasterType[]> = {}
        if (Array.isArray(financialTypes)) {
            financialTypes
                .filter((type) => type.keywordvalue !== 'NWBS')
                .forEach((type) => {
                    groups[type.keywordvalue] = []
                })
        }
        if (Array.isArray(filteredTransactions)) {
            filteredTransactions.forEach((tx) => {
                const ft = tx.financialtype || 'UNKNOWN'
                if (!groups[ft]) groups[ft] = []
                groups[ft].push(tx)
            })
        }
        return groups
    }, [filteredTransactions, financialTypes])

    const getFinancialTypeDisplay = (keywordValue: string) => {
        const display =
            financialTypes.find((t) => t.keywordvalue === keywordValue)
                ?.keyworddisplay ?? keywordValue
        const lower = display.toLowerCase()
        if (lower.includes('non')) return 'Non-Financials'
        if (lower.includes('fin')) return 'Financials'
        return display
    }

    if (isLoading) {
        return (
            <div className="min-h-100 flex items-center justify-center">
                <LoadingPlaceholder
                    size="lg"
                    message={t(
                        'config.transactionMaster.loading',
                        'Loading transaction configurations...'
                    )}
                />
            </div>
        )
    }

    if (error) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center">
                <div className="w-20 h-20 rounded-3xl bg-rose-50 dark:bg-rose-900/10 flex items-center justify-center mb-6 border border-rose-100 dark:border-rose-900/20 shadow-xl shadow-rose-500/5">
                    <Activity className="w-10 h-10 text-rose-500" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">
                    {t('config.transactionMaster.syncError', 'Sync Error')}
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm max-w-sm mb-6">
                    {t(
                        'config.transactionMaster.syncErrorDesc',
                        'Failed to retrieve transaction data. Please check your connection.'
                    )}
                </p>
                <Button
                    variant="primary"
                    onClick={() => refetch()}
                    className="px-8 rounded-2xl"
                >
                    {t('config.transactionMaster.retrySync', 'Retry Sync')}
                </Button>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-2 selection:bg-primary-500/30">
            <div className="px-1 sm:px-1 lg:px-0 py-0 space-y-1">
                <ListingHeader
                    title={
                        productContext
                            ? `${productContext.productname?.toUpperCase()} - ${t('config.transactionMaster.titleSuffix', 'TRANSACTIONS')}`
                            : `${id?.toUpperCase().replace(/^PROD/, '')} ${t('config.transactionMaster.titleSuffix', 'TRANSACTIONS')}`
                    }
                    subtitle={
                        productContext
                            ? t(
                                  'config.transactionMaster.subtitleProduct',
                                  'Configuring transaction protocols for {{lobname}} / {{sublobname}} ({{productcode}})',
                                  {
                                      lobname: productContext.lobname,
                                      sublobname: productContext.sublobname,
                                      productcode:
                                          productContext.productcode?.replace(
                                              /^PROD/,
                                              ''
                                          ),
                                  }
                              )
                            : t(
                                  'config.transactionMaster.subtitle',
                                  'Manage and configure financial transaction protocols for the selected domain.'
                              )
                    }
                    icon={productContext ? Activity : Database}
                    actions={headerActions}
                    searchValue={searchTerm}
                    onSearchChange={setSearchTerm}
                    searchPlaceholder={t(
                        'config.transactionMaster.searchPlaceholder',
                        'Search transactions...'
                    )}
                />

                <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-6 duration-700">
                    {/* All Transactions — shows 6 sub-item categories */}
                    <AllTransactionsAccordion
                        getSubItemsForAll={getSubItemsForAll}
                    />
                    {/* Policy — shows Enquiry & Document sub-items */}
                    <PolicyAccordion
                        getSubItemsForPolicy={getSubItemsForPolicy}
                    />

                    {Object.entries(groupedTransactions).map(
                        ([financialType, txns]) =>
                            txns.length > 0 || !searchTerm ? (
                                <FinancialTypeSection
                                    key={financialType}
                                    title={getFinancialTypeDisplay(
                                        financialType
                                    )}
                                    transactions={txns}
                                    count={txns.length}
                                    getSubItems={getSubItems}
                                />
                            ) : null
                    )}

                    {filteredTransactions.length === 0 && searchTerm ? (
                        <div className="py-24 flex flex-col items-center justify-center bg-white/50 dark:bg-slate-900/50 rounded-[3rem] border-2 border-dashed border-slate-200 dark:border-slate-800">
                            <Search className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-6" />
                            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">
                                {t(
                                    'config.transactionMaster.noResultsFound',
                                    'No Results Found'
                                )}
                            </h3>
                            <p className="text-slate-500 dark:text-slate-400 text-center max-w-xs text-sm">
                                {t(
                                    'config.transactionMaster.noResultsDesc',
                                    'No records matching "{{query}}" found in the registry.',
                                    { query: searchTerm }
                                )}
                            </p>
                            <Button
                                variant="outline"
                                className="mt-8 rounded-2xl"
                                onClick={() => setSearchTerm('')}
                            >
                                {t(
                                    'config.transactionMaster.clearSearchFilter',
                                    'Clear Search Filter'
                                )}
                            </Button>
                        </div>
                    ) : null}
                </div>
                <div className="h-4" />
            </div>

            <AddNewTransaction
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                activeLob={activeLob}
                activeSubLob={activeSubLob}
                existingTransactions={transactions}
            />
        </div>
    )
}

export default TransactionMaster
