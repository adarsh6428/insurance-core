/**
 * Settlements Page
 * Displays and manages RI settlements (payments and receipts)
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/context/LanguageContext';
import { Wallet, ArrowUpRight, ArrowDownLeft, Building2, Calendar, CreditCard } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  editAction,
  RiStatusBadge,
} from '../shared';
import type { Column } from '../shared';
import type { Settlement, PaginatedResponse } from '@/types/reinsurance';
import { settlementService } from '@/services/reinsurance';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';

type StatusFilter = 'all' | 'pending' | 'completed' | 'cancelled';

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

const EMPTY_DATA: PaginatedResponse<Settlement> = {
  data: [],
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 0,
};

export function SettlementsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const { data = EMPTY_DATA, isLoading } = useQuery({
    queryKey: queryKeys.reinsurance.settlements.list({ page, pageSize, searchTerm }),
    queryFn: () => settlementService.list({ page, pageSize, searchTerm }),
    select: (result) => {
      if (statusFilter === 'all') return result;
      const filtered = result.data.filter((s) => s.status === statusFilter);
      return { ...result, data: filtered, total: filtered.length };
    },
    ...CACHE_TIMES.FINANCIAL,
  });

  const loadData = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.reinsurance.settlements.all });

  const columns: Column<Settlement>[] = [
    {
      key: 'settlementNumber',
      header: t('reinsurance.pages.settlements.settlementNumber', 'Settlement #'),
      width: '150px',
      sortable: true,
      render: (item) => (
        <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
          {item.settlementNumber}
        </span>
      ),
    },
    {
      key: 'type',
      header: t('reinsurance.common.type', 'Type'),
      width: '100px',
      render: (item) => (
        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
          item.settlementType === 'payment'
            ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
            : 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
        }`}>
          {item.settlementType === 'payment' ? (
            <ArrowUpRight className="w-3 h-3" />
          ) : (
            <ArrowDownLeft className="w-3 h-3" />
          )}
          {item.settlementType === 'payment' ? t('reinsurance.pages.settlements.payment', 'Payment') : t('reinsurance.pages.settlements.receipt', 'Receipt')}
        </div>
      ),
    },
    {
      key: 'party',
      header: t('reinsurance.common.party', 'Party'),
      sortable: true,
      render: (item) => (
        <div className="flex items-start gap-3">
          <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg shrink-0">
            <Building2 className="w-5 h-5 text-purple-600 dark:text-purple-400" />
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
      key: 'settlementDate',
      header: t('reinsurance.common.date', 'Date'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <div className="text-sm">
            <div className="text-gray-900 dark:text-white">
              {new Date(item.settlementDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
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
      key: 'reference',
      header: t('reinsurance.common.reference', 'Reference'),
      render: (item) => (
        <span className="font-mono text-xs text-gray-600 dark:text-gray-400">
          {item.referenceNumber || '-'}
        </span>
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
    { label: t('reinsurance.filters.pending', 'Pending'), value: 'pending' },
    { label: t('reinsurance.filters.completed', 'Completed'), value: 'completed' },
    { label: t('reinsurance.filters.cancelled', 'Cancelled'), value: 'cancelled' },
  ];

  const payments = data.data.filter(s => s.settlementType === 'payment');
  const receipts = data.data.filter(s => s.settlementType === 'receipt');
  const totalPayments = payments.reduce((sum, s) => sum + s.localAmount, 0);
  const totalReceipts = receipts.reduce((sum, s) => sum + s.localAmount, 0);
  const netSettlement = totalReceipts - totalPayments;

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.settlements.title', 'Settlements')}
        subtitle={t('reinsurance.pages.settlements.subtitle', 'Manage reinsurance payments and receipts')}
        icon={Wallet}
        searchPlaceholder={t('reinsurance.pages.settlements.searchPlaceholder', 'Search settlements...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => navigate('/reinsurance/accounting/settlements/new')}
        addLabel={t('reinsurance.pages.settlements.addNew', 'New Settlement')}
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
              <Wallet className="w-5 h-5 text-slate-600 dark:text-slate-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-700 dark:text-slate-300">{data.total}</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">{t('reinsurance.pages.settlements.totalSettlements', 'Total Settlements')}</div>
            </div>
          </div>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 border border-red-200 dark:border-red-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 dark:bg-red-900/50 rounded-lg">
              <ArrowUpRight className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-red-700 dark:text-red-300">
                {formatCurrency(totalPayments)}
              </div>
              <div className="text-sm text-red-600 dark:text-red-400">{t('reinsurance.pages.settlements.paymentsCount', 'Payments ({{count}})', { count: payments.length })}</div>
            </div>
          </div>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
              <ArrowDownLeft className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                {formatCurrency(totalReceipts)}
              </div>
              <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.pages.settlements.receiptsCount', 'Receipts ({{count}})', { count: receipts.length })}</div>
            </div>
          </div>
        </div>
        <div className={`rounded-xl p-4 border ${
          netSettlement >= 0
            ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
            : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              netSettlement >= 0
                ? 'bg-blue-100 dark:bg-blue-900/50'
                : 'bg-amber-100 dark:bg-amber-900/50'
            }`}>
              <Wallet className={`w-5 h-5 ${
                netSettlement >= 0
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`} />
            </div>
            <div>
              <div className={`text-2xl font-bold ${
                netSettlement >= 0
                  ? 'text-blue-700 dark:text-blue-300'
                  : 'text-amber-700 dark:text-amber-300'
              }`}>
                {formatCurrency(Math.abs(netSettlement))}
              </div>
              <div className={`text-sm ${
                netSettlement >= 0
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}>
                {netSettlement >= 0 ? t('reinsurance.pages.settlements.netInflow', 'Net Inflow') : t('reinsurance.pages.settlements.netOutflow', 'Net Outflow')}
              </div>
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
          viewAction<Settlement>((item) => navigate(`/reinsurance/accounting/settlements/${item.id}`)),
          editAction<Settlement>((item) => navigate(`/reinsurance/accounting/settlements/${item.id}/edit`)),
        ]}
        onRowClick={(item) => navigate(`/reinsurance/accounting/settlements/${item.id}`)}
        emptyMessage={t('reinsurance.pages.settlements.noData', 'No settlements found')}
      />
    </div>
  );
}

export default SettlementsPage;
