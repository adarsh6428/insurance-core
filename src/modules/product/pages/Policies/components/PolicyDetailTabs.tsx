/**
 * PolicyDetailTabs - Tab navigation and content for policy detail
 * Owns all its data needs — parent only passes policy + policyId
 * Contains: Details, Customer, Coverages, Premium, Funds,
 *           Receipts, Payouts, Accounting, Endorsements, Claims, Documents
 *
 * Complex tab content extracted to:
 *   - PolicySection.tsx    (Section, SectionSearch, filterBySearch)
 *   - PolicyDetailsTab.tsx (DetailsContent + ModalDetailsTable)
 *   - PolicyCustomerTab.tsx (CustomerContent + AddressCard + BankCard)
 *   - PolicyDocumentsTab.tsx (DocumentsTabContent with sub-tabs)
 */
import React, { useState, useMemo, useCallback } from 'react'
import {
    FileText,
    User,
    Users,
    FolderOpen,
    History,
    Layers,
    CreditCard,
    Plus,
    AlertCircle,
    Receipt,
    ArrowUpRight,
    PieChart,
    TrendingUp,
    BookOpen,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { TabButton, ScrollableTabBar, DataEmptyState } from '@/components/ui'
import { Table } from '@/components/ui/Table'
import { AccountingEntriesTab } from '@/components/shared/AccountingEntriesTab'
import { isFundLinkedSubLob } from '@/constants/lobConstants'
import { PERMISSIONS } from '@/constants/permissions'
import { usePermission } from '@/hooks/usePermission'
import { useTranslation } from '@/context/LanguageContext'
import { useFormatDate } from '@/utils/formatters'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { useProductsList } from '@/hooks/queries'
import { useTransactionNames } from '@/hooks/queries/useTransactionNames'
import { getProductDisplay } from '@/services/productService'
import { type PolicyDetail, getCoverageCount } from '@/types/policy.types'
import {
    getCoverageColumns,
    getPremiumColumns,
    getEndorsementColumns,
    getClaimColumns,
    getReceiptColumns,
    getPayoutColumns,
    getFundColumns,
    getFundAllocationColumns,
} from './columns'
import { Section, SectionSearch, filterBySearch } from './PolicySection'
import { DetailsContent } from './PolicyDetailsTab'
import { CustomerContent } from './PolicyCustomerTab'
import { PolicyCoveragesTab } from './PolicyCoveragesTab'
import { DocumentsTabContent } from './PolicyDocumentsTab'
import { PolicyInsuredsTab } from './PolicyInsuredsTab'

// ============ TAB TYPES ============

type DetailTab =
    | 'details'
    | 'customer'
    | 'insureds'
    | 'coverages'
    | 'premium'
    | 'documents'
    | 'endorsements'
    | 'claims'
    | 'receipts'
    | 'payouts'
    | 'accounting'
    | 'funds'

// ============ MAIN COMPONENT ============

interface PolicyDetailTabsProps {
    policy: PolicyDetail
    policyId: string | number | null
}

export const PolicyDetailTabs: React.FC<PolicyDetailTabsProps> = ({
    policy,
    policyId,
}) => {
    const [activeTab, setActiveTab] = useState<DetailTab>('details')
    const [search, setSearch] = useState('')

    // Reset search when switching tabs
    const handleTabChange = useCallback((tab: DetailTab) => {
        setActiveTab(tab)
        setSearch('')
    }, [])

    const { t } = useTranslation()
    const formatDatePref = useFormatDate()
    const { data: productsList = [] } = useProductsList()
    const productName = useMemo(
        () =>
            getProductDisplay(productsList, policy.productid) ||
            policy.productname ||
            '',
        [policy.productname, policy.productid, productsList]
    )
    const canAddEndorsement = usePermission(
        PERMISSIONS.OPERATIONS.ENDORSEMENTS.ADD
    )
    const { navigateSecure } = useSecureNavigate()

    const { data: masterData } = useMasterKeywordOptions([
        'DUESTATUS',
        'ENDORSEMENTREQUESTSTATUS',
        'RECEIPTSTATUS',
        'PAYOUTAPPROVALSTATUS',
    ])

    const getDueStatusOption = useCallback(
        (status: string) =>
            (masterData?.DUESTATUS || []).find((opt) => opt.value === status),
        [masterData]
    )
    const getEndorsementStatusOption = useCallback(
        (status: string) =>
            (masterData?.ENDORSEMENTREQUESTSTATUS || []).find(
                (opt) => opt.value === status
            ),
        [masterData]
    )
    const getReceiptStatusOption = useCallback(
        (status: string) =>
            (masterData?.RECEIPTSTATUS || []).find(
                (opt) => opt.value === status
            ),
        [masterData]
    )
    const getPayoutStatusOption = useCallback(
        (status: string) =>
            (masterData?.PAYOUTAPPROVALSTATUS || []).find(
                (opt) => opt.value === status
            ),
        [masterData]
    )

    const endorsementCodes = useMemo(
        () =>
            (policy.endorsementdetails || [])
                .map((e) => e.transactioncode)
                .filter(Boolean) as string[],
        [policy.endorsementdetails]
    )
    const { getTransactionLabel, getFinancialType } =
        useTransactionNames(endorsementCodes)

    const handleNavigate = useCallback(
        (path: string, id: string) => navigateSecure(path, id),
        [navigateSecure]
    )

    // ============ MEMOIZED COLUMNS ============
    const coverageColumns = useMemo(() => getCoverageColumns(t), [t])
    const premiumColumns = useMemo(
        () => getPremiumColumns(t, formatDatePref, getDueStatusOption),
        [t, formatDatePref, getDueStatusOption]
    )
    const endorsementColumns = useMemo(
        () =>
            getEndorsementColumns(
                t,
                formatDatePref,
                handleNavigate,
                getTransactionLabel,
                getFinancialType,
                getEndorsementStatusOption
            ),
        [
            t,
            formatDatePref,
            handleNavigate,
            getTransactionLabel,
            getFinancialType,
            getEndorsementStatusOption,
        ]
    )
    const claimColumns = useMemo(
        () => getClaimColumns(t, formatDatePref),
        [t, formatDatePref]
    )
    const receiptColumns = useMemo(
        () =>
            getReceiptColumns(
                t,
                formatDatePref,
                handleNavigate,
                getReceiptStatusOption
            ),
        [t, formatDatePref, handleNavigate, getReceiptStatusOption]
    )
    const payoutColumns = useMemo(
        () =>
            getPayoutColumns(
                t,
                formatDatePref,
                handleNavigate,
                getPayoutStatusOption
            ),
        [t, formatDatePref, handleNavigate, getPayoutStatusOption]
    )
    const fundColumns = useMemo(() => getFundColumns(t), [t])
    const fundAllocationColumns = useMemo(
        () => getFundAllocationColumns(t, formatDatePref),
        [t, formatDatePref]
    )

    const showFundsTab =
        (policy.funds?.length ?? 0) > 0 ||
        (policy.fundallocations?.length ?? 0) > 0 ||
        isFundLinkedSubLob(policy.sublob)

    // Health LOB: show insureds tab when INSUREDDETAILS exists in modalpoint
    const insuredDetails = policy.modalpoint?.inputparam?.['INSUREDDETAILS'] as
        | unknown[]
        | undefined
    const showInsuredsTab =
        Array.isArray(insuredDetails) && insuredDetails.length > 0

    return (
        <Card padding="none" variant="default">
            {/* Tab Bar */}
            <div className="p-4 border-b border-slate-200/60 dark:border-slate-700/60">
                <ScrollableTabBar>
                    <TabButton
                        active={activeTab === 'details'}
                        onClick={() => handleTabChange('details')}
                        icon={<FileText className="w-4 h-4" />}
                        label={t('policies.tabs.details', 'Details')}
                    />
                    <TabButton
                        active={activeTab === 'customer'}
                        onClick={() => handleTabChange('customer')}
                        icon={<User className="w-4 h-4" />}
                        label={t('policies.tabs.customer', 'Customer')}
                    />
                    {showInsuredsTab && (
                        <TabButton
                            active={activeTab === 'insureds'}
                            onClick={() => handleTabChange('insureds')}
                            icon={<Users className="w-4 h-4" />}
                            label={t('policies.tabs.insureds', 'Insureds')}
                            badge={insuredDetails?.length}
                        />
                    )}
                    <TabButton
                        active={activeTab === 'coverages'}
                        onClick={() => handleTabChange('coverages')}
                        icon={<Layers className="w-4 h-4" />}
                        label={t('policies.tabs.coverages', 'Coverages')}
                        badge={getCoverageCount(policy) || undefined}
                    />
                    <TabButton
                        active={activeTab === 'premium'}
                        onClick={() => handleTabChange('premium')}
                        icon={<CreditCard className="w-4 h-4" />}
                        label={t('policies.tabs.premium', 'Premium')}
                    />
                    {showFundsTab && (
                        <TabButton
                            active={activeTab === 'funds'}
                            onClick={() => handleTabChange('funds')}
                            icon={<PieChart className="w-4 h-4" />}
                            label={t('policies.tabs.funds', 'Funds')}
                            badge={policy.funds?.length}
                        />
                    )}
                    <TabButton
                        active={activeTab === 'receipts'}
                        onClick={() => handleTabChange('receipts')}
                        icon={<Receipt className="w-4 h-4" />}
                        label={t('policies.tabs.receipts', 'Receipts')}
                        badge={policy.receipts?.length}
                    />
                    <TabButton
                        active={activeTab === 'payouts'}
                        onClick={() => handleTabChange('payouts')}
                        icon={<ArrowUpRight className="w-4 h-4" />}
                        label={t('policies.tabs.payouts', 'Payouts')}
                        badge={policy.payouts?.length}
                    />
                    <TabButton
                        active={activeTab === 'accounting'}
                        onClick={() => handleTabChange('accounting')}
                        icon={<BookOpen className="w-4 h-4" />}
                        label={t('policies.tabs.accounting', 'Accounting')}
                        badge={policy.accountsentryids?.length}
                    />
                    <TabButton
                        active={activeTab === 'endorsements'}
                        onClick={() => handleTabChange('endorsements')}
                        icon={<History className="w-4 h-4" />}
                        label={t('policies.tabs.endorsements', 'Endorsements')}
                        badge={policy.endorsementdetails?.length}
                    />
                    <TabButton
                        active={activeTab === 'claims'}
                        onClick={() => handleTabChange('claims')}
                        icon={<AlertCircle className="w-4 h-4" />}
                        label={t('policies.tabs.claims', 'Claims')}
                        badge={policy.claims?.length}
                    />
                    <TabButton
                        active={activeTab === 'documents'}
                        onClick={() => handleTabChange('documents')}
                        icon={<FolderOpen className="w-4 h-4" />}
                        label={t('policies.tabs.documents', 'Documents')}
                        badge={policy.documents?.length}
                    />
                </ScrollableTabBar>
            </div>

            {/* Tab Content */}
            <div className="p-4 sm:p-5 md:p-6">
                {activeTab === 'details' && (
                    <DetailsContent
                        policy={policy}
                        productName={productName}
                        t={t}
                        formatDatePref={formatDatePref}
                    />
                )}
                {activeTab === 'customer' && (
                    <CustomerContent
                        customer={policy.customerdetails}
                        customerId={policy.customerid}
                        t={t}
                    />
                )}
                {activeTab === 'insureds' && (
                    <PolicyInsuredsTab policy={policy} t={t} />
                )}
                {activeTab === 'coverages' && (
                    <PolicyCoveragesTab
                        policy={policy}
                        t={t}
                        coverageColumns={coverageColumns}
                        search={search}
                        onSearchChange={setSearch}
                    />
                )}
                {activeTab === 'premium' &&
                    (policy.premiumschedule?.length ? (
                        <Section
                            icon={CreditCard}
                            iconColor="text-emerald-600 dark:text-emerald-400"
                            iconBg="bg-emerald-50 dark:bg-slate-700"
                            title={t(
                                'policies.tabs.premium',
                                'Premium Schedule'
                            )}
                            subtitle={t(
                                'policies.premiumScheduleDesc',
                                'Upcoming and past premium dues'
                            )}
                            count={policy.premiumschedule.length}
                            action={
                                <SectionSearch
                                    value={search}
                                    onChange={setSearch}
                                />
                            }
                        >
                            <Table
                                columns={premiumColumns}
                                data={filterBySearch(
                                    policy.premiumschedule,
                                    search
                                )}
                                keyField="polpremiumid"
                            />
                        </Section>
                    ) : (
                        <DataEmptyState
                            icon={CreditCard}
                            title={t(
                                'policies.noPremiumTitle',
                                'No Premium Schedule'
                            )}
                            message={t(
                                'policies.noPremiumSchedule',
                                'No premium dues have been scheduled yet'
                            )}
                        />
                    ))}
                {activeTab === 'funds' && (
                    <FundsContent
                        policy={policy}
                        t={t}
                        fundColumns={fundColumns}
                        fundAllocationColumns={fundAllocationColumns}
                    />
                )}
                {activeTab === 'receipts' &&
                    (policy.receipts?.length ? (
                        <Section
                            icon={Receipt}
                            iconColor="text-emerald-600 dark:text-emerald-400"
                            iconBg="bg-emerald-50 dark:bg-slate-700"
                            title={t('policies.tabs.receipts', 'Receipts')}
                            subtitle={t(
                                'policies.receiptsDesc',
                                'Payment receipts'
                            )}
                            count={policy.receipts.length}
                            action={
                                <SectionSearch
                                    value={search}
                                    onChange={setSearch}
                                />
                            }
                        >
                            <Table
                                columns={receiptColumns}
                                data={filterBySearch(policy.receipts, search)}
                                keyField="receiptid"
                            />
                        </Section>
                    ) : (
                        <DataEmptyState
                            icon={Receipt}
                            title={t('policies.noReceiptsTitle', 'No Receipts')}
                            message={t(
                                'policies.noReceipts',
                                'No payment receipts have been recorded yet'
                            )}
                        />
                    ))}
                {activeTab === 'payouts' &&
                    (policy.payouts?.length ? (
                        <Section
                            icon={ArrowUpRight}
                            iconColor="text-amber-600 dark:text-amber-400"
                            iconBg="bg-amber-50 dark:bg-slate-700"
                            title={t('policies.tabs.payouts', 'Payouts')}
                            subtitle={t(
                                'policies.payoutsDesc',
                                'Disbursements and settlements'
                            )}
                            count={policy.payouts.length}
                            action={
                                <SectionSearch
                                    value={search}
                                    onChange={setSearch}
                                />
                            }
                        >
                            <Table
                                columns={payoutColumns}
                                data={filterBySearch(policy.payouts, search)}
                                keyField="payoutid"
                            />
                        </Section>
                    ) : (
                        <DataEmptyState
                            icon={ArrowUpRight}
                            title={t('policies.noPayoutsTitle', 'No Payouts')}
                            message={t(
                                'policies.noPayouts',
                                'No disbursements or settlements have been made'
                            )}
                        />
                    ))}
                {activeTab === 'accounting' &&
                    (policy.accountsentryids?.length ? (
                        <Section
                            icon={BookOpen}
                            iconColor="text-blue-600 dark:text-blue-400"
                            iconBg="bg-blue-50 dark:bg-slate-700"
                            title={t('policies.tabs.accounting', 'Accounting')}
                            subtitle={t(
                                'policies.accountingDesc',
                                'Journal entries and ledger'
                            )}
                            count={policy.accountsentryids.length}
                        >
                            <AccountingEntriesTab
                                entries={policy.accounting}
                                accountsentryids={policy.accountsentryids}
                            />
                        </Section>
                    ) : (
                        <DataEmptyState
                            icon={BookOpen}
                            title={t(
                                'policies.noAccountingTitle',
                                'No Accounting Entries'
                            )}
                            message={t(
                                'policies.noAccounting',
                                'No journal entries have been posted yet'
                            )}
                        />
                    ))}
                {activeTab === 'endorsements' &&
                    (policy.endorsementdetails?.length || canAddEndorsement ? (
                        <Section
                            icon={History}
                            iconColor="text-violet-600 dark:text-violet-400"
                            iconBg="bg-violet-50 dark:bg-slate-700"
                            title={t(
                                'policies.tabs.endorsements',
                                'Endorsements'
                            )}
                            subtitle={t(
                                'policies.endorsementsDesc',
                                'Policy amendment history'
                            )}
                            count={policy.endorsementdetails?.length}
                            action={
                                <div className="flex items-center gap-2">
                                    {(policy.endorsementdetails?.length ?? 0) >
                                        0 && (
                                        <SectionSearch
                                            value={search}
                                            onChange={setSearch}
                                        />
                                    )}
                                    {canAddEndorsement && (
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            icon={<Plus />}
                                            onClick={() =>
                                                navigateSecure(
                                                    '/product/operations/endorsements/initiate',
                                                    policy.policyid,
                                                    {
                                                        queryParams: {
                                                            mode: 'create',
                                                        },
                                                    }
                                                )
                                            }
                                        >
                                            {t(
                                                'endorsements.newEndorsement',
                                                'New Endorsement'
                                            )}
                                        </Button>
                                    )}
                                </div>
                            }
                        >
                            {(policy.endorsementdetails?.length ?? 0) > 0 ? (
                                <Table
                                    columns={endorsementColumns}
                                    data={filterBySearch(
                                        policy.endorsementdetails!,
                                        search
                                    )}
                                    keyField="endorsementid"
                                />
                            ) : (
                                <DataEmptyState
                                    icon={History}
                                    title={t(
                                        'policies.noEndorsementsTitle',
                                        'No Endorsements'
                                    )}
                                    message={t(
                                        'policies.noEndorsements',
                                        'No policy amendments have been made'
                                    )}
                                />
                            )}
                        </Section>
                    ) : (
                        <DataEmptyState
                            icon={History}
                            title={t(
                                'policies.noEndorsementsTitle',
                                'No Endorsements'
                            )}
                            message={t(
                                'policies.noEndorsements',
                                'No policy amendments have been made'
                            )}
                        />
                    ))}
                {activeTab === 'claims' &&
                    (policy.claims?.length ? (
                        <Section
                            icon={AlertCircle}
                            iconColor="text-rose-600 dark:text-rose-400"
                            iconBg="bg-rose-50 dark:bg-slate-700"
                            title={t('policies.tabs.claims', 'Claims')}
                            subtitle={t(
                                'policies.claimsDesc',
                                'Reported claims and status'
                            )}
                            count={policy.claims.length}
                            action={
                                <SectionSearch
                                    value={search}
                                    onChange={setSearch}
                                />
                            }
                        >
                            <Table
                                columns={claimColumns}
                                data={filterBySearch(policy.claims, search)}
                                keyField="claimid"
                            />
                        </Section>
                    ) : (
                        <DataEmptyState
                            icon={AlertCircle}
                            title={t('policies.noClaimsTitle', 'No Claims')}
                            message={t(
                                'policies.noClaims',
                                'No claims have been reported on this policy'
                            )}
                        />
                    ))}
                {activeTab === 'documents' &&
                    (policyId ? (
                        <DocumentsTabContent
                            policyId={String(policyId)}
                            t={t}
                        />
                    ) : (
                        <DataEmptyState
                            icon={FolderOpen}
                            title={t(
                                'policies.noDocumentsTitle',
                                'No Documents'
                            )}
                            message={t(
                                'policies.noDocuments',
                                'No documents available for this policy'
                            )}
                        />
                    ))}
            </div>
        </Card>
    )
}

// ============ FUNDS TAB (kept inline — small, self-contained) ============

type TFn = ReturnType<typeof useTranslation>['t']

const FundsContent: React.FC<{
    policy: PolicyDetail
    t: TFn
    fundColumns: ReturnType<typeof getFundColumns>
    fundAllocationColumns: ReturnType<typeof getFundAllocationColumns>
}> = ({ policy, t, fundColumns, fundAllocationColumns }) => {
    const hasFunds = (policy.funds?.length ?? 0) > 0
    const hasAllocations = (policy.fundallocations?.length ?? 0) > 0

    if (!hasFunds && !hasAllocations) {
        return (
            <DataEmptyState
                icon={PieChart}
                title={t('policies.noFundDataTitle', 'No Fund Data')}
                message={t(
                    'policies.noFundData',
                    'No fund holdings or allocations available'
                )}
            />
        )
    }

    return (
        <div className="space-y-5">
            {hasFunds && (
                <Section
                    icon={TrendingUp}
                    iconColor="text-emerald-600 dark:text-emerald-400"
                    iconBg="bg-emerald-50 dark:bg-slate-700"
                    title={t('policies.fundHoldings', 'Fund Holdings')}
                    subtitle={t(
                        'policies.fundHoldingsDesc',
                        'Current fund values and units'
                    )}
                    count={policy.funds!.length}
                >
                    <Table
                        columns={fundColumns}
                        data={policy.funds!}
                        keyField="fundcode"
                        emptyMessage={t('policies.noFunds', 'No fund holdings')}
                    />
                </Section>
            )}
            {hasAllocations && (
                <Section
                    icon={PieChart}
                    iconColor="text-violet-600 dark:text-violet-400"
                    iconBg="bg-violet-50 dark:bg-slate-700"
                    title={t('policies.fundAllocations', 'Fund Allocations')}
                    subtitle={t(
                        'policies.fundAllocationsDesc',
                        'Premium allocation percentages'
                    )}
                    count={policy.fundallocations!.length}
                >
                    <Table
                        columns={fundAllocationColumns}
                        data={policy.fundallocations!}
                        keyField="polfundallocationid"
                        emptyMessage={t(
                            'policies.noAllocations',
                            'No fund allocations'
                        )}
                    />
                </Section>
            )}
        </div>
    )
}
