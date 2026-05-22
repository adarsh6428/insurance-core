/**
 * RI Receipts Page
 * Displays and manages reinsurance receipts
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/context/LanguageContext';
import { Receipt, Building2, Calendar, IndianRupee, CreditCard, Landmark } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  editAction,
  RiStatusBadge,
} from '../shared';
import type { Column } from '../shared';
import type { RiReceipt, PaginatedResponse } from '@/types/reinsurance';
import { riReceiptService } from '@/services/reinsurance';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';

type StatusFilter = 'all' | 'draft' | 'pending' | 'received' | 'cancelled';

const formatCurrency = (value: number, currency: string = 'INR'): string => {
  if (value >= 10000000) {
    return `${currency} ${(value / 10000000).toFixed(2)} Cr`;
  }
  if (value >= 100000) {
    return `${currency} ${(value / 100000).toFixed(2)} L`;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const getReceiptTypeLabel = (type: string): { label: string; labelKey: string; color: string } => {
  const types: Record<string, { label: string; labelKey: string; color: string }> = {
    premium: { label: 'Premium', labelKey: 'reinsuranceAccounting.receiptType.premium', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' },
    claim_recovery: { label: 'Claim Recovery', labelKey: 'reinsuranceAccounting.receiptType.claimRecovery', color: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' },
    commission_refund: { label: 'Comm. Refund', labelKey: 'reinsuranceAccounting.receiptType.commissionRefund', color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300' },
    profit_commission: { label: 'Profit Comm.', labelKey: 'reinsuranceAccounting.receiptType.profitCommission', color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300' },
    other: { label: 'Other', labelKey: 'reinsuranceAccounting.receiptType.other', color: 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300' },
  };
  return types[type] || types.other;
};

const getPaymentModeLabel = (mode: string): string => {
  const labels: Record<string, string> = {
    cheque: 'Cheque',
    rtgs: 'RTGS',
    neft: 'NEFT',
    wire: 'Wire Transfer',
    draft: 'Bank Draft',
  };
  return labels[mode] || mode;
};

const EMPTY_DATA: PaginatedResponse<RiReceipt> = {
  data: [],
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 0,
};

export function RiReceiptsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const { data = EMPTY_DATA, isLoading } = useQuery({
    queryKey: queryKeys.reinsurance.riReceipts.list({ page, pageSize, searchTerm }),
    queryFn: () => riReceiptService.list({ page, pageSize, searchTerm }),
    select: (result) => {
      if (statusFilter === 'all') return result;
      const filtered = result.data.filter((r) => r.status === statusFilter);
      return { ...result, data: filtered, total: filtered.length };
    },
    ...CACHE_TIMES.FINANCIAL,
  });

  const loadData = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.reinsurance.riReceipts.all });

  const columns: Column<RiReceipt>[] = [
    {
      key: 'receiptNumber',
      header: t('reinsurance.pages.riReceipts.receiptNumber', 'Receipt #'),
      width: '140px',
      sortable: true,
      render: (item) => (
        <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
          {item.receiptNumber}
        </span>
      ),
    },
    {
      key: 'receiptType',
      header: t('reinsurance.common.type', 'Type'),
      render: (item) => {
        const typeInfo = getReceiptTypeLabel(item.receiptType);
        return (
          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${typeInfo.color}`}>
            {t(typeInfo.labelKey, typeInfo.label)}
          </span>
        );
      },
    },
    {
      key: 'party',
      header: t('reinsurance.pages.riReceipts.from', 'From'),
      sortable: true,
      render: (item) => (
        <div className="flex items-start gap-3">
          <div className="p-2 bg-teal-100 dark:bg-teal-900/30 rounded-lg shrink-0">
            <Building2 className="w-5 h-5 text-teal-600 dark:text-teal-400" />
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">
              {item.partyName}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 capitalize">
              {item.partyType}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'treaty',
      header: t('reinsurance.pages.treaties.treaty', 'Treaty'),
      render: (item) => (
        <span className="text-sm text-gray-900 dark:text-white">
          {item.treatyName || '-'}
        </span>
      ),
    },
    {
      key: 'receiptDate',
      header: t('reinsurance.common.date', 'Date'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <div className="text-sm">
            <div className="text-gray-900 dark:text-white">
              {new Date(item.receiptDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {t('reinsurance.common.value', 'Value')}: {new Date(item.valueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'amount',
      header: t('reinsurance.common.amount', 'Amount'),
      render: (item) => (
        <div className="text-sm">
          <div className="font-medium text-gray-900 dark:text-white">
            {formatCurrency(item.amount, item.currency)}
          </div>
          {item.currency !== item.localCurrency && (
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {formatCurrency(item.localAmount, item.localCurrency)}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'paymentMode',
      header: t('reinsurance.common.mode', 'Mode'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <span className="text-sm text-gray-900 dark:text-white">
            {getPaymentModeLabel(item.paymentMode)}
          </span>
        </div>
      ),
    },
    {
      key: 'bank',
      header: t('reinsurance.pages.riReceipts.bank', 'Bank'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Landmark className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <span className="text-sm text-gray-700 dark:text-gray-300">
            {item.bankName || '-'}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: t('reinsurance.common.status', 'Status'),
      width: '120px',
      render: (item) => <RiStatusBadge status={item.status} />,
    },
  ];

  const filterOptions = [
    { label: t('reinsurance.filters.all', 'All'), value: 'all' },
    { label: t('reinsurance.filters.draft', 'Draft'), value: 'draft' },
    { label: t('reinsurance.filters.pending', 'Pending'), value: 'pending' },
    { label: t('reinsurance.filters.received', 'Received'), value: 'received' },
    { label: t('reinsurance.filters.cancelled', 'Cancelled'), value: 'cancelled' },
  ];

  const receivedReceipts = data.data.filter(r => r.status === 'received');
  const pendingReceipts = data.data.filter(r => r.status === 'pending');
  const totalReceived = receivedReceipts.reduce((sum, r) => sum + r.localAmount, 0);
  const totalPending = pendingReceipts.reduce((sum, r) => sum + r.localAmount, 0);

  // Group by receipt type
  const byType = data.data.reduce((acc, r) => {
    const type = r.receiptType;
    if (!acc[type]) acc[type] = { count: 0, amount: 0 };
    acc[type].count++;
    acc[type].amount += r.localAmount;
    return acc;
  }, {} as Record<string, { count: number; amount: number }>);

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.riReceipts.title', 'RI Receipts')}
        subtitle={t('reinsurance.pages.riReceipts.subtitle', 'Manage reinsurance receipts and recoveries')}
        icon={Receipt}
        searchPlaceholder={t('reinsurance.pages.riReceipts.searchPlaceholder', 'Search receipts...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => navigate('/reinsurance/accounting/receipts/new')}
        addLabel={t('reinsurance.pages.riReceipts.addNew', 'New Receipt')}
        onRefresh={loadData}
        filterOptions={filterOptions}
        selectedFilter={statusFilter}
        onFilterChange={(val) => setStatusFilter(val as StatusFilter)}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-lg">
              <Receipt className="w-5 h-5 text-slate-600 dark:text-slate-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-700 dark:text-slate-300">{data.total}</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">{t('reinsurance.pages.riReceipts.totalReceipts', 'Total Receipts')}</div>
            </div>
          </div>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
              <IndianRupee className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                {formatCurrency(totalReceived)}
              </div>
              <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.pages.riReceipts.receivedCount', 'Received ({{count}})', { count: receivedReceipts.length })}</div>
            </div>
          </div>
        </div>
        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 border border-amber-200 dark:border-amber-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/50 rounded-lg">
              <IndianRupee className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">
                {formatCurrency(totalPending)}
              </div>
              <div className="text-sm text-amber-600 dark:text-amber-400">{t('reinsurance.pages.riReceipts.pendingCount', 'Pending ({{count}})', { count: pendingReceipts.length })}</div>
            </div>
          </div>
        </div>
        <div className="bg-teal-50 dark:bg-teal-900/20 rounded-xl p-4 border border-teal-200 dark:border-teal-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-teal-100 dark:bg-teal-900/50 rounded-lg">
              <Receipt className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-teal-700 dark:text-teal-300">
                {byType.claim_recovery?.count || 0}
              </div>
              <div className="text-sm text-teal-600 dark:text-teal-400">{t('reinsurance.pages.riReceipts.claimRecoveries', 'Claim Recoveries')}</div>
            </div>
          </div>
        </div>
      </div>

      <RiDataTable
        data={data.data}
        columns={columns}
        isLoading={isLoading}
        page={page}
        pageSize={pageSize}
        total={data.total}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        actions={[
          viewAction<RiReceipt>((item) => navigate(`/reinsurance/accounting/receipts/${item.id}`)),
          editAction<RiReceipt>((item) => navigate(`/reinsurance/accounting/receipts/${item.id}/edit`)),
        ]}
        onRowClick={(item) => navigate(`/reinsurance/accounting/receipts/${item.id}`)}
        emptyMessage={t('reinsurance.pages.riReceipts.noData', 'No RI receipts found')}
      />
    </div>
  );
}

export default RiReceiptsPage;
