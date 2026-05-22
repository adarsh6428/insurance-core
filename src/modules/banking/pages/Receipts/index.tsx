/**
 * Receipts Page - Premium Receipt Listing
 * Uses React Query caching for optimal performance
 * Full dark mode, i18n, and responsive support
 */
import {
    Receipt as ReceiptIcon,
    Download,
    RefreshCw,
    Plus,
    Upload,
    GitBranch,
    Calendar,
    CreditCard,
    Eye,
    Banknote,
    FileText,
    Building2,
    Wallet,
} from 'lucide-react'
import React, { useCallback, useEffect, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'

import { StatusBadge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { ExportDropdown } from '@/components/ui/ExportDropdown'
import { ListingHeader } from '@/components/ui/ListingHeader'
import type {
    FilterField,
    ListingAction,
    TabOption,
} from '@/components/ui/ListingHeader'
import { Pagination } from '@/components/ui/Pagination'
import {
    Table,
    MobileListCard,
    type MobileCardRenderProps,
    type Column,
} from '@/components/ui/Table'
import { IdCell, DateCell, AmountCell } from '@/components/ui/TableCells'
import { Tooltip } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { useListingFilters } from '@/hooks'
import { useListingExport } from '@/hooks/useListingExport'
import { formatCurrency } from '@/constants/currency'
import { useReceiptsList } from '@/hooks/queries'
import {
    RefreshingOverlay,
    ListingLoadingState,
} from '@/modules/banking/components'
import { useGensourceFilter } from '@/modules/banking/hooks'
import { overridable } from '@/lib/overridable'
import { useHasModuleAccess } from '@/store/templateAccessStore'
import type { BulkUploadTypeCode } from '@/types/bulkUpload.types'
import type {
    Receipt,
    ReceiptStatus,
    PaymentInstrument,
} from '@/types/receipt.types'
import { getInstrumentReference } from '@modules/banking/services/receiptService'

import { BulkUploadReceiptModal } from './components/BulkUploadReceiptModal'
import { ReceiptMappingModal } from './components/ReceiptMappingModal'

import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { PERMISSIONS } from '@/constants/permissions'

// Note: INSTRUMENT_OPTIONS and PAYER_TYPE_OPTIONS are now loaded dynamically from master keywords

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

// Props for overridable Receipts component
export interface ReceiptsProps {
    /** Additional action buttons to show in the listing header */
    extraActions?: ListingAction[]
}

// Filter interface for type safety
interface ReceiptFilters extends Record<string, string> {
    search: string // Server-side receipt ID search
    instrument: string
    instrumentNo: string
    payerType: string
    payerId: string
    customerId: string
    status: string
    dateFrom: string
    dateTo: string
    policyId: string
    proposalId: string
    endorsementId: string
    purpose: string
    cashDepositAccountNo: string
    bankGuaranteeNo: string
    creditLineAccountNo: string
    receiptMappingStatus: string
    minBalance: string
    houseBankCode: string
    houseBankName: string
    houseBankAccountNumber: string
    intermediaryId: string
    branchCode: string
    gensource: string
    reconProcessStatus: string
    reconHandOffStatus: string
}

export const ReceiptsBase: React.FC<ReceiptsProps> = ({
    extraActions = [],
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const hasModuleAccess = useHasModuleAccess()

    // Load master keywords for filters and status display
    const { getOptions, data: masterData } = useMasterKeywordOptions([
        'RECEIPTINSTRUMENT',
        'PAYERTYPE',
        'RECEIPTSTATUS',
        'RECEIPTPURPOSE',
        'RECONPROCESSSTATUS',
        'RECONHANDOFFSTATUS',
    ])

    // Helper to get status option from master data
    const getStatusOption = useCallback(
        (status: string) => {
            const options = masterData?.RECEIPTSTATUS || []
            return options.find((opt) => opt.value === status)
        },
        [masterData]
    )

    // Use consolidated listing filters hook
    const {
        filters,
        setFilter,
        setFilters,
        searchTerm: quickSearch,
        setSearchTerm: setQuickSearch,
        activeTab,
        setActiveTab,
        currentPage,
        setCurrentPage,
        pageSize,
        resetAll,
    } = useListingFilters<ReceiptFilters>({
        initialFilters: {
            search: '', // Server-side receipt ID filter (in sidebar)
            status: '',
            instrument: '',
            instrumentNo: '',
            payerType: '',
            payerId: '',
            customerId: '',
            dateFrom: '',
            dateTo: '',
            policyId: '',
            proposalId: '',
            endorsementId: '',
            purpose: '',
            cashDepositAccountNo: '',
            bankGuaranteeNo: '',
            creditLineAccountNo: '',
            receiptMappingStatus: '',
            minBalance: '',
            houseBankCode: '',
            houseBankName: '',
            houseBankAccountNumber: '',
            intermediaryId: '',
            branchCode: '',
            gensource: '',
            reconProcessStatus: '',
            reconHandOffStatus: '',
        },
        initialTab: 'all',
        pageSize: 25,
    })

    // Client-side quick search pagination
    const [clientPage, setClientPage] = React.useState(1)
    const clientPageSize = 25

    // Reset client page when quick search changes
    useEffect(() => {
        setClientPage(1)
    }, [quickSearch])

    // Add receipt dropdown state
    const [showAddMenu, setShowAddMenu] = React.useState(false)
    const addMenuRef = useRef<HTMLDivElement>(null)

    // Mapping modal state
    const [mappingReceipt, setMappingReceipt] = React.useState<Receipt | null>(
        null
    )

    // Bulk upload modal state
    const [showBulkUploadModal, setShowBulkUploadModal] = React.useState(false)
    const [bulkUploadType, setBulkUploadType] =
        React.useState<BulkUploadTypeCode>('savereceipt')

    const { parsedGensource, renderCustomFilters } = useGensourceFilter(
        filters.gensource
    )

    // Use cached query hook (server-side filtering)
    // Quick search does NOT change API params — it filters current page client-side
    const {
        receipts: fetchedReceipts,
        isLoading,
        isFetching,
        invalidate,
    } = useReceiptsList({
        page: currentPage,
        pageSize,
        status: (filters.status as ReceiptStatus | undefined) || undefined,
        instrument:
            (filters.instrument as PaymentInstrument | undefined) || undefined,
        instrumentNo: filters.instrumentNo || undefined,
        payerType:
            (filters.payerType as 'CUST' | 'AGNT' | undefined) || undefined,
        payerId: filters.payerId || undefined,
        customerId: filters.customerId || undefined,
        fromDate: filters.dateFrom || undefined,
        toDate: filters.dateTo || undefined,
        policyId: filters.policyId || undefined,
        proposalId: filters.proposalId || undefined,
        endorsementId: filters.endorsementId || undefined,
        cashDepositAccountNo: filters.cashDepositAccountNo || undefined,
        bankGuaranteeNo: filters.bankGuaranteeNo || undefined,
        creditLineAccountNo: filters.creditLineAccountNo || undefined,
        purpose:
            (filters.purpose as
                | import('@/types/financialInstruments.types').ReceiptPurpose
                | undefined) || undefined,
        receiptMappingStatus: filters.receiptMappingStatus || undefined,
        minBalance: filters.minBalance
            ? parseFloat(filters.minBalance)
            : undefined,
        houseBankCode: filters.houseBankCode || undefined,
        houseBankName: filters.houseBankName || undefined,
        houseBankAccountNumber: filters.houseBankAccountNumber || undefined,
        intermediaryId: filters.intermediaryId || undefined,
        branchCode: filters.branchCode || undefined,
        search: filters.search || undefined, // Server-side receipt ID filter (in sidebar)
        gensource: parsedGensource,
        reconProcessStatus: filters.reconProcessStatus || undefined,
        reconHandOffStatus: filters.reconHandOffStatus || undefined,
    })

    // Client-side filtering when quick search is active
    const filteredReceipts = useMemo(() => {
        if (!quickSearch.trim()) return fetchedReceipts

        const searchLower = quickSearch.toLowerCase().trim()
        return fetchedReceipts.filter((receipt) => {
            const instrument = receipt.instrument || 'CASH'
            const statusOpt = getStatusOption(receipt.receiptstatus || 'DRAFT')
            const searchableFields = [
                receipt.receiptid,
                receipt.payerdetails?.payername,
                receipt.payerdetails?.payerid,
                instrument,
                t(`finance.paymentInstruments.${instrument}`),
                receipt.instrumentdetails?.instrumentno,
                receipt.receiptstatus,
                statusOpt?.label,
                receipt.receivedamount?.toString(),
                receipt.balanceamount?.toString(),
            ]
            return searchableFields.some(
                (field) =>
                    field &&
                    field.toString().toLowerCase().includes(searchLower)
            )
        })
    }, [fetchedReceipts, quickSearch, t, getStatusOption])

    // When quick search active, show filtered results from current page; otherwise show as-is
    const paginatedReceipts = useMemo(() => {
        if (!quickSearch) return fetchedReceipts
        return filteredReceipts
    }, [
        quickSearch,
        fetchedReceipts,
        filteredReceipts,
        clientPage,
        clientPageSize,
    ])

    // Final receipts to display
    const receipts = quickSearch ? paginatedReceipts : fetchedReceipts

    // Close add menu on outside click
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                addMenuRef.current &&
                !addMenuRef.current.contains(event.target as Node)
            ) {
                setShowAddMenu(false)
            }
        }
        if (showAddMenu) {
            document.addEventListener('mousedown', handleClickOutside)
        }
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [showAddMenu])

    // Filter handlers
    const handleFilterChange = useCallback(
        (id: string, value: string) => {
            setFilter(id as keyof ReceiptFilters, value)
        },
        [setFilter]
    )

    const resetFilters = useCallback(() => {
        resetAll()
    }, [resetAll])

    const handleTabChange = useCallback(
        (tab: string) => {
            setActiveTab(tab)
            // Apply status filter based on tab
            if (tab === 'all') {
                setFilters({ status: '' } as Partial<ReceiptFilters>)
            } else {
                setFilters({
                    status: tab.toUpperCase(),
                } as Partial<ReceiptFilters>)
            }
        },
        [setActiveTab, setFilters]
    )

    // Secure navigation hook
    const { navigateSecure } = useSecureNavigate()

    // Handle view receipt
    const handleViewReceipt = useCallback(
        (receipt: Receipt) => {
            navigateSecure('/banking/receipts', receipt.receiptid)
        },
        [navigateSecure]
    )

    // Handle refresh - invalidates cache and fetches latest data
    const handleRefresh = useCallback(async () => {
        await invalidate()
    }, [invalidate])

    // Status tabs - dynamic from master keywords
    const statusTabs = useMemo<TabOption[]>(() => {
        const statusOptions = getOptions('RECEIPTSTATUS')
        return [
            { id: 'all', label: t('common.all', 'All') },
            ...statusOptions.map((opt) => ({
                id: opt.value.toLowerCase(),
                label: opt.label,
            })),
        ]
    }, [t, getOptions])

    // Filter fields configuration (server-side filters) with groups
    const filterFields = useMemo<FilterField[]>(() => {
        const allFields: FilterField[] = [
            // Basic filters (no group)
            {
                id: 'search',
                label: t('receipts.receiptId', 'Receipt ID'),
                type: 'text',
                placeholder: t('receipts.enterReceiptId', 'Enter Receipt ID'),
            },
            {
                id: 'instrument',
                label: t('receipts.instrument', 'Instrument'),
                type: 'select',
                placeholder: t('common.allInstruments', 'All Instruments'),
                options: getOptions('RECEIPTINSTRUMENT'),
            },
            {
                id: 'instrumentNo',
                label: t('receipts.instrumentNo', 'Instrument No'),
                type: 'text',
                placeholder: t(
                    'receipts.enterInstrumentNo',
                    'Enter Instrument No'
                ),
            },
            {
                id: 'purpose',
                label: t('receipts.purpose', 'Purpose'),
                type: 'select',
                placeholder: t('common.allPurposes', 'All Purposes'),
                options: getOptions('RECEIPTPURPOSE'),
            },
            {
                id: 'reconProcessStatus',
                label: t('receipts.reconProcessStatus', 'Recon Process Status'),
                type: 'select',
                placeholder: t('receipts.allReconStatuses', 'All Statuses'),
                options: getOptions('RECONPROCESSSTATUS'),
            },
            {
                id: 'reconHandOffStatus',
                label: t('receipts.reconHandOffStatus', 'Recon HandOff Status'),
                type: 'select',
                placeholder: t('receipts.allHandOffStatuses', 'All Statuses'),
                options: getOptions('RECONHANDOFFSTATUS'),
            },
            {
                id: 'date',
                label: t('common.dateRange', 'Date Range'),
                type: 'dateRange',
                fromLabel: t('receipts.fromDate', 'From Date'),
                toLabel: t('receipts.toDate', 'To Date'),
            },
            {
                id: 'minBalance',
                label: t('receipts.minBalance', 'Min Balance'),
                type: 'number',
                placeholder: t(
                    'receipts.enterMinBalance',
                    'Enter minimum balance'
                ),
            },
            // Payer/Customer filters (grouped)
            {
                id: 'payerType',
                label: t('receipts.payerType', 'Payer Type'),
                type: 'select',
                placeholder: t('common.allPayers', 'All Payers'),
                options: getOptions('PAYERTYPE'),
                group: t('receipts.payerFilters', 'Payer / Customer'),
            },
            {
                id: 'payerId',
                label: t('receipts.payerId', 'Payer ID'),
                type: 'text',
                placeholder: t('receipts.enterPayerId', 'Enter Payer ID'),
                group: t('receipts.payerFilters', 'Payer / Customer'),
            },
            {
                id: 'customerId',
                label: t('receipts.customerId', 'Customer ID'),
                type: 'text',
                placeholder: t('receipts.enterCustomerId', 'Enter Customer ID'),
                group: t('receipts.payerFilters', 'Payer / Customer'),
            },
            // Reference ID filters (grouped)
            {
                id: 'policyId',
                label: t('receipts.policyId', 'Policy'),
                type: 'text',
                placeholder: t('receipts.enterPolicyId', 'Enter Policy ID'),
                group: t('receipts.referenceFilters', 'Reference IDs'),
            },
            {
                id: 'proposalId',
                label: t('receipts.proposalId', 'Proposal'),
                type: 'text',
                placeholder: t('receipts.enterProposalId', 'Enter Proposal ID'),
                group: t('receipts.referenceFilters', 'Reference IDs'),
            },
            {
                id: 'endorsementId',
                label: t('receipts.endorsementId', 'Endorsement'),
                type: 'text',
                placeholder: t(
                    'receipts.enterEndorsementId',
                    'Enter Endorsement ID'
                ),
                group: t('receipts.referenceFilters', 'Reference IDs'),
            },
            // Financial account filters (grouped)
            {
                id: 'cashDepositAccountNo',
                label: t('receipts.cashDeposit', 'Cash Deposit'),
                type: 'text',
                placeholder: t('receipts.enterCashDeposit', 'Enter Account No'),
                group: t('receipts.accountFilters', 'Financial Accounts'),
            },
            {
                id: 'bankGuaranteeNo',
                label: t('receipts.bankGuarantee', 'Bank Guarantee'),
                type: 'text',
                placeholder: t(
                    'receipts.enterBankGuarantee',
                    'Enter Bank Guarantee No'
                ),
                group: t('receipts.accountFilters', 'Financial Accounts'),
            },
            {
                id: 'creditLineAccountNo',
                label: t('receipts.creditLine', 'Credit Line'),
                type: 'text',
                placeholder: t('receipts.enterCreditLine', 'Enter Account No'),
                group: t('receipts.accountFilters', 'Financial Accounts'),
            },
            // House bank filters (grouped)
            {
                id: 'houseBankCode',
                label: t('receipts.houseBankCode', 'House Bank Code'),
                type: 'text',
                placeholder: t(
                    'receipts.enterHouseBankCode',
                    'Enter House Bank Code'
                ),
                group: t('receipts.houseBankFilters', 'House Bank'),
            },
            {
                id: 'houseBankName',
                label: t('receipts.houseBankName', 'House Bank Name'),
                type: 'text',
                placeholder: t(
                    'receipts.enterHouseBankName',
                    'Enter House Bank Name'
                ),
                group: t('receipts.houseBankFilters', 'House Bank'),
            },
            {
                id: 'houseBankAccountNumber',
                label: t('receipts.houseBankAccountNumber', 'Account Number'),
                type: 'text',
                placeholder: t(
                    'receipts.enterHouseBankAccountNumber',
                    'Enter Account Number'
                ),
                group: t('receipts.houseBankFilters', 'House Bank'),
            },
            // Source filters (grouped)
            {
                id: 'intermediaryId',
                label: t('receipts.intermediaryId', 'Intermediary ID'),
                type: 'text',
                placeholder: t(
                    'receipts.enterIntermediaryId',
                    'Enter Intermediary ID'
                ),
                group: t('receipts.sourceFilters', 'Source'),
            },
            {
                id: 'branchCode',
                label: t('receipts.branchCode', 'Branch Code'),
                type: 'text',
                placeholder: t('receipts.enterBranchCode', 'Enter Branch Code'),
                group: t('receipts.sourceFilters', 'Source'),
            },
        ]
        return allFields.filter((f) => {
            if (f.id === 'customerId')
                return hasModuleAccess(
                    PERMISSIONS.BANKING.RECEIPT_FILTERS.CUSTOMER
                )
            return true
        })
    }, [t, getOptions, hasModuleAccess])

    // Table columns
    const columns: Column<Receipt>[] = useMemo(
        () => [
            {
                key: 'receiptid',
                header: t('receipts.receiptId', 'Receipt ID'),
                sortable: true,
                render: (item) => (
                    <IdCell
                        id={item.receiptid}
                        onClick={() => handleViewReceipt(item)}
                    />
                ),
            },
            {
                key: 'instrument',
                header: t('receipts.instrument', 'Instrument'),
                render: (item) => {
                    const instrument = item.instrument || 'CASH'
                    // Icon mapping for different instrument types
                    const getInstrumentIcon = () => {
                        switch (instrument) {
                            case 'CASH':
                            case 'CHDP':
                                return <Banknote className="w-4 h-4" />
                            case 'CHEQ':
                            case 'DD':
                                return <FileText className="w-4 h-4" />
                            case 'NEFT':
                            case 'EFTP':
                                return <Building2 className="w-4 h-4" />
                            case 'PYGT':
                                return <CreditCard className="w-4 h-4" />
                            case 'BKGT':
                            case 'CRLN':
                                return <Wallet className="w-4 h-4" />
                            default:
                                return <Wallet className="w-4 h-4" />
                        }
                    }

                    const instrumentRef = getInstrumentReference(
                        instrument,
                        item.instrumentdetails
                    )

                    return (
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0">
                                {getInstrumentIcon()}
                            </div>
                            <div className="flex flex-col min-w-0">
                                <span className="font-medium text-sm text-slate-700 dark:text-slate-200">
                                    {t(
                                        `finance.paymentInstruments.${instrument}`
                                    )}
                                </span>
                                {instrumentRef && (
                                    <span
                                        className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[30ch] block"
                                        title={instrumentRef}
                                    >
                                        {instrumentRef}
                                    </span>
                                )}
                            </div>
                        </div>
                    )
                },
            },
            {
                key: 'payer',
                header: t('receipts.payerDetails', 'Payer Details'),
                export: {
                    key: 'payerdetails.payername',
                    header: t('receipts.payerName', 'Payer Name'),
                },
                render: (item) => (
                    <div className="flex flex-col">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                            {item.payerdetails?.payername || '-'}
                        </span>
                        <span
                            className="text-xs text-primary-600 dark:text-primary-400 cursor-pointer hover:underline"
                            onClick={(e) => {
                                e.stopPropagation() /* TODO: Navigate to Payer */
                            }}
                        >
                            {item.payerdetails?.payerid}
                        </span>
                    </div>
                ),
            },
            {
                key: 'date',
                header: t('receipts.paymentDate', 'Payment Date'),
                sortable: true,
                sortKey: 'effectivedate',
                export: { key: 'effectivedate' },
                render: (item) => (
                    <DateCell date={item.effectivedate} format="relative" />
                ),
            },
            {
                key: 'amounts',
                header: t('receipts.receivedBalance', 'Received / Balance'),
                export: {
                    key: 'receivedamount',
                    header: t('receipts.received', 'Received'),
                },
                render: (item) => (
                    <div className="flex flex-col gap-0.5">
                        <AmountCell amount={item.receivedamount} bold />
                        <AmountCell
                            amount={item.balanceamount}
                            variant="balance"
                        />
                    </div>
                ),
            },
            {
                key: 'status',
                header: t('receipts.status', 'Status'),
                export: { key: 'status' },
                render: (item) => {
                    const statusOpt = getStatusOption(
                        item.receiptstatus || 'DRAFT'
                    )
                    return (
                        <StatusBadge
                            status={item.receiptstatus || 'DRAFT'}
                            label={statusOpt?.label}
                            variant={statusOpt?.variant as any}
                            backgroundColor={statusOpt?.backgroundColor}
                            textColor={statusOpt?.color}
                            showDot={false}
                            pulse={false}
                        />
                    )
                },
            },
            {
                key: 'actions',
                header: '',
                render: (item) => (
                    <div className="flex items-center justify-end gap-1.5 w-full min-w-[100px]">
                        {item.balanceamount !== undefined &&
                            item.balanceamount > 0 && (
                                <Tooltip content={t('receipts.map', 'Map')}>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            setMappingReceipt(item)
                                        }}
                                        className="flex items-center justify-center p-2 text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-slate-700 hover:bg-primary-100 dark:hover:bg-slate-600 rounded-lg transition-colors border border-primary-200 dark:border-slate-600"
                                        aria-label={t('receipts.map', 'Map')}
                                    >
                                        <GitBranch className="w-4 h-4" />
                                    </button>
                                </Tooltip>
                            )}
                        <Tooltip content={t('common.view', 'View')}>
                            <button
                                onClick={() => handleViewReceipt(item)}
                                className="p-1.5 text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                aria-label={t('common.view', 'View')}
                            >
                                <Eye className="w-4 h-4" />
                            </button>
                        </Tooltip>
                    </div>
                ),
            },
        ],
        [t, handleViewReceipt, getStatusOption]
    )

    // Explicit export columns for streaming export (includes additional fields not shown in table)
    const exportColumns = useMemo(
        () => [
            { key: 'receiptid', header: t('receipts.receiptId', 'Receipt ID') },
            {
                key: 'instrument',
                header: t('receipts.instrumentType', 'Instrument Type'),
            },
            {
                key: 'instrumentdetails.instrumentno',
                header: t('receipts.instrumentNo', 'Instrument No'),
            },
            {
                key: 'instrumentdetails.cashdepositdetails.cashdepositaccountno',
                header: t(
                    'receipts.cashDepositAccountNo',
                    'Cash Deposit Account No'
                ),
            },
            {
                key: 'instrumentdetails.bankguaranteedetails.bankguaranteeno',
                header: t('receipts.bankGuaranteeNo', 'Bank Guarantee No'),
            },
            {
                key: 'instrumentdetails.creditlinedetails.creditlineaccountno',
                header: t(
                    'receipts.creditLineAccountNo',
                    'Credit Line Account No'
                ),
            },
            {
                key: 'payerdetails.payername',
                header: t('receipts.payerName', 'Payer Name'),
            },
            {
                key: 'payerdetails.payerid',
                header: t('receipts.payerId', 'Payer ID'),
            },
            {
                key: 'effectivedate',
                header: t('receipts.paymentDate', 'Payment Date'),
            },
            {
                key: 'receivedamount',
                header: t('receipts.received', 'Received'),
            },
            { key: 'balanceamount', header: t('receipts.balance', 'Balance') },
            { key: 'status', header: t('receipts.status', 'Status') },
            {
                key: 'sourcedetails.branchcode',
                header: t('receipts.branchCode', 'Branch Code'),
            },
        ],
        [t]
    )

    // Export - supports both client-side and backend streaming
    const {
        exportState,
        toggleDropdown,
        closeDropdown,
        handleExport,
        handleStreamExport,
    } = useListingExport({
        filename: 'receipts',
        columns,
        exportColumns,
        sheetName: 'Receipts',
        entity: 'receipts',
    })

    // Build filters for streaming export
    const streamExportFilters = useMemo(
        () => ({
            status: filters.status || undefined,
            instrument: filters.instrument || undefined,
            payerType: filters.payerType || undefined,
            fromDate: filters.dateFrom || undefined,
            toDate: filters.dateTo || undefined,
            policyId: filters.policyId || undefined,
            proposalId: filters.proposalId || undefined,
            endorsementId: filters.endorsementId || undefined,
            purpose: filters.purpose || undefined,
            cashDepositAccountNo: filters.cashDepositAccountNo || undefined,
            bankGuaranteeNo: filters.bankGuaranteeNo || undefined,
            creditLineAccountNo: filters.creditLineAccountNo || undefined,
            houseBankCode: filters.houseBankCode || undefined,
            intermediaryId: filters.intermediaryId || undefined,
            branchCode: filters.branchCode || undefined,
            gensource: parsedGensource,
            reconHandOffStatus: filters.reconHandOffStatus || undefined,
        }),
        [filters, parsedGensource]
    )

    // Action buttons
    const actions = useMemo<ListingAction[]>(
        () => [
            ...extraActions,
            {
                key: 'refresh',
                label: t('common.refresh', 'Refresh'),
                icon: (
                    <RefreshCw
                        className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`}
                    />
                ),
                onClick: handleRefresh,
                variant: 'outline',
                loading: isFetching,
            },
            {
                key: 'export',
                label: t('common.export', 'Export'),
                icon: <Download className="w-4 h-4" />,
                onClick: toggleDropdown,
                hideOnMobile: true,
                render: () => (
                    <ExportDropdown
                        isOpen={exportState.isOpen}
                        onToggle={toggleDropdown}
                        onClose={closeDropdown}
                        onExport={(format) => {
                            // Use streaming export for all filtered data from backend
                            // Falls back to client export if quick search is active (local filtering)
                            if (quickSearch) {
                                handleExport(format, filteredReceipts)
                            } else {
                                handleStreamExport(format, streamExportFilters)
                            }
                        }}
                        isExporting={exportState.isExporting}
                    />
                ),
            },
        ],
        [
            extraActions,
            t,
            isFetching,
            handleRefresh,
            exportState,
            toggleDropdown,
            closeDropdown,
            handleExport,
            handleStreamExport,
            filteredReceipts,
            quickSearch,
            streamExportFilters,
        ]
    )

    // Mobile card render function
    const renderMobileCard = useCallback(
        ({ item, onClick }: MobileCardRenderProps<Receipt>) => {
            const statusOpt = getStatusOption(item.receiptstatus || 'DRAFT')
            const effectiveDate = item.effectivedate
                ? new Date(item.effectivedate)
                : null
            const formattedDate = effectiveDate?.toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            })

            return (
                <MobileListCard
                    id={item.receiptid}
                    onIdClick={() => handleViewReceipt(item)}
                    title={item.payerdetails?.payername}
                    statusBadge={
                        <StatusBadge
                            status={item.receiptstatus || 'DRAFT'}
                            label={statusOpt?.label}
                            variant={statusOpt?.variant as any}
                            backgroundColor={statusOpt?.backgroundColor}
                            textColor={statusOpt?.color}
                            showDot={false}
                            pulse={false}
                        />
                    }
                    typeBadge={
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-2xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            <CreditCard className="w-3 h-3" />
                            {t(
                                `finance.paymentInstruments.${item.instrument || 'CASH'}`
                            )}
                        </span>
                    }
                    infoItems={[
                        {
                            label: t('receipts.date', 'Date'),
                            value: formattedDate || '-',
                            icon: <Calendar className="w-3 h-3" />,
                        },
                        {
                            label: t('receipts.payer', 'Payer'),
                            value: item.payerdetails?.payerid || '-',
                        },
                    ]}
                    amount={formatCurrency(item.receivedamount || 0)}
                    secondaryAmount={
                        item.balanceamount !== undefined &&
                        item.balanceamount > 0
                            ? formatCurrency(item.balanceamount)
                            : undefined
                    }
                    actions={
                        <div className="flex items-center gap-1">
                            {item.balanceamount !== undefined &&
                                item.balanceamount > 0 && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            setMappingReceipt(item)
                                        }}
                                        className="p-1.5 text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-slate-700 rounded-lg"
                                        aria-label={t('receipts.map', 'Map')}
                                    >
                                        <GitBranch className="w-4 h-4" />
                                    </button>
                                )}
                            <button
                                onClick={(e) => {
                                    e.stopPropagation()
                                    handleViewReceipt(item)
                                }}
                                className="p-1.5 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                                aria-label={t('common.view', 'View')}
                            >
                                <Eye className="w-4 h-4" />
                            </button>
                        </div>
                    }
                    onClick={onClick}
                />
            )
        },
        [t, getStatusOption, handleViewReceipt, setMappingReceipt]
    )

    // Loading state
    if (isLoading) {
        return (
            <div className="space-y-4">
                <ListingHeader
                    title={t('receipts.title', 'Receipts')}
                    subtitle={t(
                        'receipts.subtitle',
                        'Manage payment receipts and collections'
                    )}
                    icon={ReceiptIcon}
                    actions={actions}
                    searchValue={quickSearch}
                    onSearchChange={setQuickSearch}
                    searchPlaceholder={t(
                        'receipts.quickSearch',
                        'Quick filter...'
                    )}
                    filters={filterFields}
                    filterValues={filters}
                    onFilterChange={handleFilterChange}
                    onFilterClear={resetFilters}
                    filterMode="sidebar"
                    renderCustomFilters={renderCustomFilters}
                    tabGroups={[
                        {
                            key: 'status',
                            tabs: statusTabs,
                            activeTab,
                            onTabChange: handleTabChange,
                        },
                    ]}
                />
                <Card>
                    <ListingLoadingState />
                </Card>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Header with Search, Sort, Filters, Tabs */}
            <ListingHeader
                title={t('receipts.title', 'Receipts')}
                subtitle={t(
                    'receipts.subtitle',
                    'Manage payment receipts and collections'
                )}
                icon={ReceiptIcon}
                actions={[
                    ...actions,
                    {
                        key: 'add',
                        label: t('receipts.addReceipt', 'Add Receipt'),
                        icon: <Plus className="w-4 h-4" />,
                        onClick: () => setShowAddMenu(!showAddMenu),
                        variant: 'primary',
                    },
                ]}
                searchValue={quickSearch}
                onSearchChange={setQuickSearch}
                searchPlaceholder={t('receipts.quickSearch', 'Quick filter...')}
                filters={filterFields}
                filterValues={filters}
                onFilterChange={handleFilterChange}
                onFilterClear={resetFilters}
                filterMode="sidebar"
                renderCustomFilters={renderCustomFilters}
                tabGroups={[
                    {
                        key: 'status',
                        tabs: statusTabs,
                        activeTab,
                        onTabChange: handleTabChange,
                    },
                ]}
            />

            {/* Add Receipt Dropdown Menu */}
            {showAddMenu && (
                <div
                    ref={addMenuRef}
                    className="fixed right-8 top-24 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-1.5 z-50 animate-fade-in"
                >
                    <button
                        onClick={() => {
                            setShowAddMenu(false)
                            navigate('/banking/receipts/new')
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                    >
                        <ReceiptIcon className="w-4 h-4 text-primary-500 shrink-0" />
                        <span className="whitespace-nowrap">
                            {t('receipts.addSingle', 'Single Receipt')}
                        </span>
                    </button>
                    <button
                        onClick={() => {
                            setShowAddMenu(false)
                            setBulkUploadType('savereceipt')
                            setShowBulkUploadModal(true)
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                    >
                        <Upload className="w-4 h-4 text-secondary-500 shrink-0" />
                        <span className="whitespace-nowrap">
                            {t(
                                'receipts.bulkUploadReceipts',
                                'Bulk Upload Receipts'
                            )}
                        </span>
                    </button>
                    <button
                        onClick={() => {
                            setShowAddMenu(false)
                            setBulkUploadType('receiptmapping')
                            setShowBulkUploadModal(true)
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                    >
                        <GitBranch className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span className="whitespace-nowrap">
                            {t(
                                'receipts.bulkUploadMapping',
                                'Bulk Upload Mapping'
                            )}
                        </span>
                    </button>
                </div>
            )}

            {/* Receipts Table */}
            <Card padding="none" className="relative">
                <RefreshingOverlay show={isFetching && !isLoading} />

                <Table
                    columns={columns}
                    data={receipts.map((receipt) => ({
                        ...receipt,
                        _rowKey: receipt.receiptid,
                    }))}
                    keyField="_rowKey"
                    emptyMessage={
                        quickSearch
                            ? t(
                                  'common.quickSearchHint',
                                  'No matches on this page. Use the filter panel (⊞) to search across all records.'
                              )
                            : t('receipts.noReceipts', 'No receipts found')
                    }
                    hoverable
                    mobileCardRender={renderMobileCard}
                />

                {/* Pagination - uses client-side pagination when quick search is active */}
                {quickSearch ? (
                    // Client-side pagination for filtered results
                    <Pagination
                        currentPage={clientPage}
                        pageSize={clientPageSize}
                        totalCount={filteredReceipts.length}
                        currentPageItemCount={receipts.length}
                        onPageChange={setClientPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                ) : (
                    // Server-side pagination
                    <Pagination
                        currentPage={currentPage}
                        pageSize={pageSize}
                        currentPageItemCount={receipts.length}
                        onPageChange={setCurrentPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                )}
            </Card>

            {/* Mapping Modal */}
            {mappingReceipt && (
                <ReceiptMappingModal
                    isOpen={!!mappingReceipt}
                    onClose={() => setMappingReceipt(null)}
                    receipt={mappingReceipt}
                    onSuccess={() => {
                        setMappingReceipt(null)
                        handleRefresh()
                    }}
                />
            )}

            {/* Bulk Upload Modal */}
            <BulkUploadReceiptModal
                isOpen={showBulkUploadModal}
                onClose={() => setShowBulkUploadModal(false)}
                onSuccess={() => {
                    setShowBulkUploadModal(false)
                    handleRefresh()
                }}
                uploadTypeCode={bulkUploadType}
                title={
                    bulkUploadType === 'receiptmapping'
                        ? t(
                              'receipts.bulkUploadMappingTitle',
                              'Bulk Upload Receipt Mapping'
                          )
                        : t('bulkUpload.receiptTitle', 'Bulk Upload Receipts')
                }
                subtitle={
                    bulkUploadType === 'receiptmapping'
                        ? t(
                              'receipts.bulkUploadMappingSubtitle',
                              'Import receipt to policy mappings from Excel'
                          )
                        : t(
                              'bulkUpload.receiptSubtitle',
                              'Import multiple receipts from Excel'
                          )
                }
            />
        </div>
    )
}

/**
 * Main component - overridable by clients
 */
export const Receipts = overridable('Receipts', ReceiptsBase)

export default Receipts
