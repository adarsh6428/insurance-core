/**
 * Cash Deposits Page - Deposit Listing matching Applications style
 * Uses unified ListingHeader + Card + Table pattern with React Query caching
 */
import { StatusBadge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { ExportDropdown } from '@/components/ui/ExportDropdown'
import type {
    FilterField,
    ListingAction,
    TabOption,
} from '@/components/ui/ListingHeader'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { Pagination } from '@/components/ui/Pagination'
import type { Column, MobileCardRenderProps } from '@/components/ui/Table'
import { MobileListCard, Table } from '@/components/ui/Table'
import {
    AmountCell,
    DateCell,
    IdCell,
    ViewButton,
} from '@/components/ui/TableCells'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { useListingFilters } from '@/hooks'
import { useListingExport } from '@/hooks/useListingExport'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import {
    Briefcase,
    Building2,
    Calendar,
    Download,
    Eye,
    Plus,
    RefreshCw,
    Upload,
    User,
    Wallet,
} from 'lucide-react'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { PERMISSIONS } from '@/constants/permissions'
import { useCashDepositsList } from '@/hooks/queries'
import { useLobSubLobMaster } from '@/hooks/queries/useLobSubLobMaster'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { useProductsList } from '@/hooks/queries/useProductsList'
import {
    ListingLoadingState,
    RefreshingOverlay,
} from '@/modules/banking/components'
import { useHasModuleAccess } from '@/store/templateAccessStore'
import type {
    AccountType,
    CashDeposit,
    InstrumentStatus,
} from '@/types/financialInstruments.types'
import { BulkUploadReceiptModal } from '../Receipts/components/BulkUploadReceiptModal'
import { CashDepositCustomFilters } from './CashDepositCustomFilters'

// Note: TYPE_OPTIONS now loaded dynamically from master keywords

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

interface CashDepositFilters extends Record<string, string> {
    search: string
    type: string
    status: string
    accountHolderId: string
    accountHolderName: string
    intermediaryId: string
    pan: string
    dateFrom: string
    dateTo: string
    gensource: string
    lob: string
    sublob: string
    productId: string
    policyId: string
    limitRefs: string
    vanIfsc: string
    vanName: string
    vanBankName: string
    vanAccountNumber: string
}

export const CashDeposits: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { navigateSecure } = useSecureNavigate()
    const hasModuleAccess = useHasModuleAccess()

    // Load master keywords for filters and status tabs
    const { getOptions } = useMasterKeywordOptions([
        'CDACCOUNTTYPE',
        'FINANCIALACCOUNTSTATUS',
        'GENSOURCE',
        'FINANCIALACCOUNTSCOPEKEYS',
    ])

    // Load LOB/SubLOB master data
    const { data: lobSubLobData = [] } = useLobSubLobMaster()

    // Load products list
    const { data: productsList = [] } = useProductsList()

    // Use consolidated listing filters hook
    const {
        filters,
        setFilter,
        activeTab,
        setActiveTab,
        currentPage,
        setCurrentPage,
        pageSize,
        resetAll,
        searchTerm,
        setSearchTerm,
    } = useListingFilters<CashDepositFilters>({
        initialFilters: {
            search: '',
            type: '',
            status: '',
            accountHolderId: '',
            accountHolderName: '',
            intermediaryId: '',
            pan: '',
            dateFrom: '',
            dateTo: '',
            gensource: '',
            lob: '',
            sublob: '',
            productId: '',
            policyId: '',
            limitRefs: '',
            vanIfsc: '',
            vanName: '',
            vanBankName: '',
            vanAccountNumber: '',
        },
        initialTab: 'all',
    })

    const [clientPage, setClientPage] = useState(1)
    const clientPageSize = 25

    // Add deposit dropdown state
    const [showAddMenu, setShowAddMenu] = useState(false)
    const addMenuRef = useRef<HTMLDivElement>(null)

    // Bulk upload modal state
    const [showBulkUploadModal, setShowBulkUploadModal] = useState(false)

    // Reset client page when quick search changes
    useEffect(() => {
        setClientPage(1)
    }, [searchTerm])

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

    // Parse gensource JSON for API
    const parsedGensource = useMemo<Record<string, string> | undefined>(() => {
        if (!filters.gensource) return undefined
        try {
            const parsed = JSON.parse(filters.gensource)
            // Only include entries with non-empty values
            const filtered: Record<string, string> = {}
            for (const [k, v] of Object.entries(parsed)) {
                if (typeof v === 'string' && v.trim()) filtered[k] = v
            }
            return Object.keys(filtered).length > 0 ? filtered : undefined
        } catch {
            return undefined
        }
    }, [filters.gensource])

    // Parse limitRefs JSON for API (same pattern as gensource)
    const parsedLimitRefs = useMemo<Record<string, string> | undefined>(() => {
        if (!filters.limitRefs) return undefined
        try {
            const parsed = JSON.parse(filters.limitRefs)
            const filtered: Record<string, string> = {}
            for (const [k, v] of Object.entries(parsed)) {
                if (typeof v === 'string' && v.trim()) filtered[k] = v
            }
            return Object.keys(filtered).length > 0 ? filtered : undefined
        } catch {
            return undefined
        }
    }, [filters.limitRefs])

    // Use cached hook - fetch more data when quick search is active
    const {
        cashDeposits: fetchedDeposits,
        isLoading,
        isFetching,
        invalidate,
    } = useCashDepositsList({
        page: currentPage,
        pageSize,
        accountType: filters.type as AccountType | undefined,
        status: filters.status as InstrumentStatus | undefined,
        accountHolderId: filters.accountHolderId || undefined,
        accountHolderName: filters.accountHolderName || undefined,
        intermediaryId: filters.intermediaryId || undefined,
        pan: filters.pan || undefined,
        fromDate: filters.dateFrom || undefined,
        toDate: filters.dateTo || undefined,
        search: filters.search || undefined,
        gensource: parsedGensource,
        lob: filters.lob || undefined,
        sublob: filters.sublob || undefined,
        productId: filters.productId || undefined,
        policyId: filters.policyId || undefined,
        limitRefs: parsedLimitRefs,
        vanIfsc: filters.vanIfsc || undefined,
        vanName: filters.vanName || undefined,
        vanBankName: filters.vanBankName || undefined,
        vanAccountNumber: filters.vanAccountNumber || undefined,
    })

    // Client-side filtering when quick search is active
    const filteredDeposits = useMemo(() => {
        if (!searchTerm.trim()) return fetchedDeposits

        const searchLower = searchTerm.toLowerCase().trim()
        return fetchedDeposits.filter((deposit) => {
            const details = deposit.accountholderdetails
            const searchableFields = [
                deposit.cashdepositaccountno,
                details?.agentname,
                details?.agentid,
                details?.customername,
                details?.customerid,
                details?.financiername,
                details?.financierid,
                deposit.accounttype,
                deposit.status,
                deposit.limitamount?.toString(),
                deposit.balanceamount?.toString(),
            ]
            return searchableFields.some(
                (field) =>
                    field &&
                    field.toString().toLowerCase().includes(searchLower)
            )
        })
    }, [fetchedDeposits, searchTerm])

    // Final deposits to display — filtered when quick search active, otherwise as-is
    const cashDeposits = searchTerm ? filteredDeposits : fetchedDeposits

    const handleRefresh = useCallback(async () => {
        await invalidate()
    }, [invalidate])

    const handleFilterChange = useCallback(
        (id: string, value: string) => {
            setFilter(id as keyof CashDepositFilters, value)
        },
        [setFilter]
    )

    const resetFilters = useCallback(() => {
        resetAll()
    }, [resetAll])

    const handleTabChange = useCallback(
        (tab: string) => {
            setActiveTab(tab)
            if (tab === 'all') {
                setFilter('status', '')
            } else {
                setFilter('status', tab.toUpperCase())
            }
        },
        [setActiveTab, setFilter]
    )

    const getDepositId = useCallback(
        (deposit: CashDeposit) => deposit.cashdepositaccountno || '',
        []
    )

    // Get account holder name based on account type
    const getAccountHolderName = useCallback((deposit: CashDeposit): string => {
        const details = deposit.accountholderdetails
        if (!details) return '-'

        switch (deposit.accounttype) {
            case 'ACD':
                return details.agentname || '-'
            case 'CCD':
                return details.customername || '-'
            case 'FCD':
                return details.financiername || '-'
            default:
                return '-'
        }
    }, [])

    // Get account holder ID based on account type
    const getAccountHolderId = useCallback((deposit: CashDeposit): string => {
        const details = deposit.accountholderdetails
        if (!details) return ''

        switch (deposit.accounttype) {
            case 'ACD':
                return details.agentid || ''
            case 'CCD':
                return details.customerid || ''
            case 'FCD':
                return details.financierid || ''
            default:
                return ''
        }
    }, [])

    const handleViewDeposit = useCallback(
        (deposit: CashDeposit) => {
            const id = getDepositId(deposit)
            if (id)
                navigateSecure('/banking/cash-deposits', id, {
                    queryParams: { accounttype: deposit.accounttype },
                })
        },
        [navigateSecure, getDepositId]
    )

    // Status tabs - dynamic from master keywords
    const statusTabs = useMemo<TabOption[]>(() => {
        const statusOptions = getOptions('FINANCIALACCOUNTSTATUS')
        return [
            { id: 'all', label: t('common.all', 'All') },
            ...statusOptions.map((opt) => ({
                id: opt.value.toLowerCase(),
                label: opt.label,
            })),
        ]
    }, [t, getOptions])

    // Filter fields with groups
    const filterFields = useMemo<FilterField[]>(() => {
        const all: FilterField[] = [
            // Basic filters (no group)
            {
                id: 'search',
                label: t('cashDeposits.depositId', 'Cash Deposit ID'),
                type: 'text',
                placeholder: t(
                    'cashDeposits.enterDepositId',
                    'Enter Account No'
                ),
            },
            {
                id: 'type',
                label: t('cashDeposits.depositType', 'Cash Deposit Type'),
                type: 'select',
                placeholder: t('common.allTypes', 'All Types'),
                options: getOptions('CDACCOUNTTYPE'),
            },
            {
                id: 'status',
                label: t('common.status', 'Status'),
                type: 'select',
                placeholder: t('common.selectStatus', 'Select Status'),
                options: getOptions('FINANCIALACCOUNTSTATUS'),
            },
            {
                id: 'date',
                label: t('common.dateRange', 'Date Range'),
                type: 'dateRange',
                fromLabel: t('common.from', 'From'),
                toLabel: t('common.to', 'To'),
            },
            // Account holder filters (grouped)
            {
                id: 'accountHolderName',
                label: t(
                    'cashDeposits.accountHolderName',
                    'Account Holder Name'
                ),
                type: 'text',
                placeholder: t(
                    'cashDeposits.enterAccountHolderName',
                    'Enter Account Holder Name'
                ),
                group: t('cashDeposits.accountHolderFilters', 'Account Holder'),
            },
            {
                id: 'accountHolderId',
                label: t('cashDeposits.accountHolderId', 'Account Holder ID'),
                type: 'text',
                placeholder: t(
                    'cashDeposits.enterAccountHolderId',
                    'Enter Account Holder ID'
                ),
                group: t('cashDeposits.accountHolderFilters', 'Account Holder'),
            },
            {
                id: 'intermediaryId',
                label: t('cashDeposits.intermediaryId', 'Intermediary ID'),
                type: 'text',
                placeholder: t(
                    'cashDeposits.enterIntermediaryId',
                    'Enter Intermediary ID'
                ),
                group: t('cashDeposits.accountHolderFilters', 'Account Holder'),
            },
            // PAN filter
            {
                id: 'pan',
                label: t('cashDeposits.pan', 'PAN'),
                type: 'text',
                placeholder: t('cashDeposits.enterPan', 'Enter PAN'),
                group: t('cashDeposits.accountHolderFilters', 'Account Holder'),
            },
            // VAN filters (permission-gated)
            {
                id: 'vanIfsc',
                label: t('cashDeposits.vanIfsc', 'VAN IFSC'),
                type: 'text',
                placeholder: t('cashDeposits.enterVanIfsc', 'Enter VAN IFSC'),
                group: t('cashDeposits.accountHolderFilters', 'Account Holder'),
            },
            {
                id: 'vanName',
                label: t('cashDeposits.vanName', 'VAN Name'),
                type: 'text',
                placeholder: t('cashDeposits.enterVanName', 'Enter VAN Name'),
                group: t('cashDeposits.accountHolderFilters', 'Account Holder'),
            },
            {
                id: 'vanBankName',
                label: t('cashDeposits.vanBankName', 'VAN Bank Name'),
                type: 'text',
                placeholder: t(
                    'cashDeposits.enterVanBankName',
                    'Enter VAN Bank Name'
                ),
                group: t('cashDeposits.accountHolderFilters', 'Account Holder'),
            },
            {
                id: 'vanAccountNumber',
                label: t('cashDeposits.vanAccountNumber', 'VAN Account Number'),
                type: 'text',
                placeholder: t(
                    'cashDeposits.enterVanAccountNumber',
                    'Enter VAN Account Number'
                ),
                group: t('cashDeposits.accountHolderFilters', 'Account Holder'),
            },
        ]
        return all.filter((f) => {
            if (f.id === 'vanIfsc')
                return hasModuleAccess(
                    PERMISSIONS.BANKING.CASH_DEPOSIT_FILTERS.VAN_IFSC
                )
            if (f.id === 'vanName')
                return hasModuleAccess(
                    PERMISSIONS.BANKING.CASH_DEPOSIT_FILTERS.VAN_NAME
                )
            if (f.id === 'vanBankName')
                return hasModuleAccess(
                    PERMISSIONS.BANKING.CASH_DEPOSIT_FILTERS.VAN_BANK_NAME
                )
            if (f.id === 'vanAccountNumber')
                return hasModuleAccess(
                    PERMISSIONS.BANKING.CASH_DEPOSIT_FILTERS.VAN_ACCOUNT_NUMBER
                )
            return true
        })
    }, [t, getOptions, hasModuleAccess])

    // Table columns - matching Receipt pattern
    const columns: Column<CashDeposit>[] = useMemo(
        () => [
            {
                key: 'depositId',
                header: t('cashDeposits.depositId', 'Cash Deposit ID'),
                sortable: true,
                sortKey: 'cashdepositaccountno',
                export: { key: 'cashdepositaccountno' },
                render: (deposit) => (
                    <IdCell
                        id={getDepositId(deposit)}
                        onClick={() => handleViewDeposit(deposit)}
                    />
                ),
            },
            {
                key: 'type',
                header: t('cashDeposits.accountType', 'Account Type'),
                export: { key: 'accounttype' },
                render: (deposit) => {
                    if (!deposit.accounttype)
                        return <span className="text-slate-400">-</span>

                    // Icon mapping for account types
                    const getAccountTypeIcon = () => {
                        switch (deposit.accounttype) {
                            case 'ACD':
                                return <Briefcase className="w-4 h-4" />
                            case 'CCD':
                                return <User className="w-4 h-4" />
                            case 'FCD':
                                return <Building2 className="w-4 h-4" />
                            default:
                                return <Wallet className="w-4 h-4" />
                        }
                    }

                    const getAccountTypeLabel = () => {
                        switch (deposit.accounttype) {
                            case 'ACD':
                                return t('common.agent', 'Agent')
                            case 'CCD':
                                return t('common.customer', 'Customer')
                            case 'FCD':
                                return t('common.financier', 'Financier')
                            default:
                                return deposit.accounttype
                        }
                    }

                    return (
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0">
                                {getAccountTypeIcon()}
                            </div>
                            <span className="font-medium text-sm text-slate-700 dark:text-slate-200">
                                {getAccountTypeLabel()}
                            </span>
                        </div>
                    )
                },
            },
            {
                key: 'accountHolder',
                header: t('cashDeposits.accountHolder', 'Account Holder'),
                sortable: true,
                sortKey: '_accountHolderName',
                export: {
                    key: 'accountholderdetails.customername',
                    header: t(
                        'cashDeposits.accountHolderName',
                        'Account Holder Name'
                    ),
                },
                render: (deposit) => (
                    <div className="flex flex-col">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                            {getAccountHolderName(deposit)}
                        </span>
                        {getAccountHolderId(deposit) && (
                            <span className="text-xs text-primary-600 dark:text-primary-400">
                                {getAccountHolderId(deposit)}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'startDate',
                header: t('cashDeposits.startDate', 'Start Date'),
                sortable: true,
                sortKey: 'startdate',
                export: { key: 'startdate' },
                render: (deposit) => (
                    <DateCell date={deposit.startdate} format="medium" />
                ),
            },
            {
                key: 'balance',
                header: t('cashDeposits.balanceLimit', 'Balance / Limit'),
                export: {
                    key: 'balanceamount',
                    header: t('cashDeposits.balance', 'Balance'),
                },
                render: (deposit) => (
                    <div className="flex flex-col">
                        <AmountCell amount={deposit.balanceamount} bold />
                        {deposit.limitamount && (
                            <AmountCell
                                amount={deposit.limitamount}
                                variant="limit"
                            />
                        )}
                    </div>
                ),
            },
            {
                key: 'status',
                header: t('common.status'),
                export: { key: 'status' },
                render: (deposit) => <StatusBadge status={deposit.status} />,
            },
            {
                key: 'actions',
                header: '',
                export: { exclude: true },
                render: (deposit) => (
                    <ViewButton
                        onClick={() => handleViewDeposit(deposit)}
                        label={t('common.view', 'View')}
                    />
                ),
            },
        ],
        [
            t,
            handleViewDeposit,
            getDepositId,
            getAccountHolderName,
            getAccountHolderId,
        ]
    )

    // Explicit export columns for streaming export (includes additional fields not shown in table)
    const exportColumns = useMemo(
        () => [
            {
                key: 'cashdepositaccountno',
                header: t('cashDeposits.depositId', 'Cash Deposit ID'),
            },
            {
                key: 'accounttype',
                header: t('cashDeposits.accountType', 'Account Type'),
            },
            {
                key: 'accountholderdetails.agentid',
                header: t('cashDeposits.agentId', 'Agent ID'),
            },
            {
                key: 'accountholderdetails.agentname',
                header: t('cashDeposits.agentName', 'Agent Name'),
            },
            {
                key: 'accountholderdetails.customerid',
                header: t('cashDeposits.customerId', 'Customer ID'),
            },
            {
                key: 'accountholderdetails.customername',
                header: t('cashDeposits.customerName', 'Customer Name'),
            },
            {
                key: 'accountholderdetails.financierid',
                header: t('cashDeposits.financierId', 'Financier ID'),
            },
            {
                key: 'accountholderdetails.financiername',
                header: t('cashDeposits.financierName', 'Financier Name'),
            },
            {
                key: 'intermediarydetails.intermediaryid',
                header: t('cashDeposits.intermediaryId', 'Intermediary ID'),
            },
            {
                key: 'intermediarydetails.intermediaryname',
                header: t('cashDeposits.intermediaryName', 'Intermediary Name'),
            },
            {
                key: 'rmdetails[*].rmid',
                header: t('cashDeposits.rmId', 'RM ID'),
            },
            {
                key: 'rmdetails[*].rmname',
                header: t('cashDeposits.rmName', 'RM Name'),
            },
            { key: 'limitamount', header: t('cashDeposits.limit', 'Limit') },
            {
                key: 'balanceamount',
                header: t('cashDeposits.balance', 'Balance'),
            },
            {
                key: 'startdate',
                header: t('cashDeposits.startDate', 'Start Date'),
            },
            { key: 'enddate', header: t('cashDeposits.endDate', 'End Date') },
            { key: 'status', header: t('common.status', 'Status') },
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
        filename: 'cash-deposits',
        columns,
        exportColumns,
        sheetName: 'Cash Deposits',
        entity: 'cashdeposits',
    })

    // Build filters for streaming export
    const streamExportFilters = useMemo(
        () => ({
            status: filters.status || undefined,
            accountType: filters.type || undefined,
            fromDate: filters.dateFrom || undefined,
            toDate: filters.dateTo || undefined,
            accountHolderId: filters.accountHolderId || undefined,
            accountHolderName: filters.accountHolderName || undefined,
            intermediaryId: filters.intermediaryId || undefined,
            pan: filters.pan || undefined,
            search: filters.search || undefined,
            gensource: parsedGensource,
            lob: filters.lob || undefined,
            sublob: filters.sublob || undefined,
            productId: filters.productId || undefined,
            policyId: filters.policyId || undefined,
            limitRefs: parsedLimitRefs,
            vanIfsc: filters.vanIfsc || undefined,
            vanName: filters.vanName || undefined,
            vanBankName: filters.vanBankName || undefined,
            vanAccountNumber: filters.vanAccountNumber || undefined,
        }),
        [filters, parsedGensource, parsedLimitRefs]
    )

    // Action buttons
    const actions = useMemo<ListingAction[]>(
        () => [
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
                            if (searchTerm) {
                                handleExport(format, filteredDeposits)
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
            t,
            isFetching,
            handleRefresh,
            exportState,
            toggleDropdown,
            closeDropdown,
            handleExport,
            handleStreamExport,
            filteredDeposits,
            searchTerm,
            streamExportFilters,
        ]
    )

    // Mobile card render function
    const renderMobileCard = useCallback(
        ({ item, onClick }: MobileCardRenderProps<CashDeposit>) => {
            const startDate = item.startdate ? new Date(item.startdate) : null
            const formattedDate = startDate?.toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            })

            // Account type icon for mobile card
            const getAccountTypeIcon = () => {
                switch (item.accounttype) {
                    case 'ACD':
                        return <Briefcase className="w-3 h-3" />
                    case 'CCD':
                        return <User className="w-3 h-3" />
                    case 'FCD':
                        return <Building2 className="w-3 h-3" />
                    default:
                        return <Wallet className="w-3 h-3" />
                }
            }

            const getAccountTypeLabel = () => {
                switch (item.accounttype) {
                    case 'ACD':
                        return t('common.agent', 'Agent')
                    case 'CCD':
                        return t('common.customer', 'Customer')
                    case 'FCD':
                        return t('common.financier', 'Financier')
                    default:
                        return item.accounttype
                }
            }

            return (
                <MobileListCard
                    id={getDepositId(item)}
                    onIdClick={() => handleViewDeposit(item)}
                    title={getAccountHolderName(item)}
                    statusBadge={<StatusBadge status={item.status} />}
                    typeBadge={
                        item.accounttype ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-2xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                {getAccountTypeIcon()}
                                {getAccountTypeLabel()}
                            </span>
                        ) : undefined
                    }
                    infoItems={[
                        {
                            label: t('cashDeposits.startDate', 'Start Date'),
                            value: formattedDate || '-',
                            icon: <Calendar className="w-3 h-3" />,
                        },
                        ...(getAccountHolderId(item)
                            ? [
                                  {
                                      label: t(
                                          'cashDeposits.holderId',
                                          'Holder ID'
                                      ),
                                      value: getAccountHolderId(item),
                                  },
                              ]
                            : []),
                    ]}
                    amount={formatCurrency(item.balanceamount || 0)}
                    secondaryAmount={
                        item.limitamount !== undefined && item.limitamount > 0
                            ? formatCurrency(item.limitamount)
                            : undefined
                    }
                    actions={
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                handleViewDeposit(item)
                            }}
                            className="p-1.5 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                        >
                            <Eye className="w-4 h-4" />
                        </button>
                    }
                    onClick={onClick}
                />
            )
        },
        [
            t,
            handleViewDeposit,
            getDepositId,
            getAccountHolderName,
            getAccountHolderId,
        ]
    )

    // Source filter options from GENSOURCE keyword (exclude IPADDRESS)
    const sourceFilterOptions = useMemo(
        () => getOptions('GENSOURCE'),
        [getOptions]
    )

    // Limit reference scope options from FINANCIALACCOUNTSCOPEKEYS keyword
    const limitRefOptions = useMemo(
        () => getOptions('FINANCIALACCOUNTSCOPEKEYS'),
        [getOptions]
    )

    // Custom filter sections renderer for Source + References
    const renderCustomFilters = useCallback(
        (
            localValues: Record<string, string>,
            onLocalChange: (id: string, value: string) => void
        ) => (
            <CashDepositCustomFilters
                localValues={localValues}
                onLocalChange={onLocalChange}
                sourceOptions={sourceFilterOptions}
                lobSubLobData={lobSubLobData}
                products={productsList}
                limitRefOptions={limitRefOptions}
            />
        ),
        [sourceFilterOptions, lobSubLobData, productsList, limitRefOptions]
    )

    if (isLoading) {
        return (
            <div className="space-y-4">
                <ListingHeader
                    title={t('cashDeposits.title', 'Cash Deposits')}
                    subtitle={t(
                        'cashDeposits.subtitle',
                        'Manage customer, agent and financier cash deposits'
                    )}
                    icon={Wallet}
                    actions={actions}
                    searchValue={searchTerm}
                    onSearchChange={setSearchTerm}
                    searchPlaceholder={t(
                        'common.quickFilter',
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
            <ListingHeader
                title={t('cashDeposits.title', 'Cash Deposits')}
                subtitle={t(
                    'cashDeposits.subtitle',
                    'Manage customer, agent and financier cash deposits'
                )}
                icon={Wallet}
                actions={[
                    ...actions,
                    {
                        key: 'add',
                        label: t('cashDeposits.addDeposit', 'Add Cash Deposit'),
                        icon: <Plus className="w-4 h-4" />,
                        onClick: () => setShowAddMenu(!showAddMenu),
                        variant: 'primary',
                    },
                ]}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder={t('common.quickFilter', 'Quick filter...')}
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

            {/* Add Deposit Dropdown Menu */}
            {showAddMenu && (
                <div
                    ref={addMenuRef}
                    className="fixed right-8 top-24 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-1 z-50 animate-fade-in"
                >
                    <button
                        onClick={() => {
                            setShowAddMenu(false)
                            navigate('/banking/cash-deposits/new')
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                    >
                        <Wallet className="w-4 h-4 text-primary-500" />
                        {t('cashDeposits.addSingle', 'Single Cash Deposit')}
                    </button>
                    <button
                        onClick={() => {
                            setShowAddMenu(false)
                            setShowBulkUploadModal(true)
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                    >
                        <Upload className="w-4 h-4 text-secondary-500" />
                        {t('cashDeposits.bulkUpload', 'Bulk Upload')}
                    </button>
                </div>
            )}

            <Card padding="none" className="relative">
                <RefreshingOverlay show={isFetching && !isLoading} />

                <Table
                    columns={columns}
                    data={cashDeposits.map((d) => ({
                        ...d,
                        _rowKey: getDepositId(d),
                        _accountHolderName: getAccountHolderName(d),
                    }))}
                    keyField="_rowKey"
                    emptyMessage={
                        searchTerm
                            ? t(
                                  'common.quickSearchHint',
                                  'No matches on this page. Use the filter panel (⊞) to search across all records.'
                              )
                            : t(
                                  'cashDeposits.noDeposits',
                                  'No cash deposits found'
                              )
                    }
                    mobileCardRender={renderMobileCard}
                />

                {searchTerm ? (
                    <Pagination
                        currentPage={clientPage}
                        pageSize={clientPageSize}
                        totalCount={filteredDeposits.length}
                        currentPageItemCount={cashDeposits.length}
                        onPageChange={setClientPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                ) : (
                    <Pagination
                        currentPage={currentPage}
                        pageSize={pageSize}
                        currentPageItemCount={cashDeposits.length}
                        onPageChange={setCurrentPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                )}
            </Card>

            {/* Bulk Upload Modal */}
            <BulkUploadReceiptModal
                isOpen={showBulkUploadModal}
                onClose={() => setShowBulkUploadModal(false)}
                onSuccess={() => {
                    setShowBulkUploadModal(false)
                    handleRefresh()
                }}
                uploadTypeCode="savecashdeposit"
                title={t(
                    'cashDeposits.bulkUploadTitle',
                    'Bulk Upload Cash Deposits'
                )}
                subtitle={t(
                    'cashDeposits.bulkUploadSubtitle',
                    'Import multiple cash deposits from Excel'
                )}
            />
        </div>
    )
}

export default CashDeposits
