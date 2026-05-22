/**
 * Stop Loss XL Page
 * Displays and manages stop loss excess of loss recoveries
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/context/LanguageContext';
import { Shield, Percent, IndianRupee, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  editAction,
  RiStatusBadge,
} from '../shared';
import type { Column } from '../shared';
import type { StopLossXl, PaginatedResponse } from '@/types/reinsurance';
import { stopLossXlService } from '@/services/reinsurance';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';

type StatusFilter = 'all' | 'pending' | 'processed' | 'confirmed';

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

const EMPTY_DATA: PaginatedResponse<StopLossXl> = {
  data: [],
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 0,
};

export function StopLossXlPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const { data = EMPTY_DATA, isLoading } = useQuery({
    queryKey: queryKeys.reinsurance.stopLossXl.list({ page, pageSize, searchTerm }),
    queryFn: () => stopLossXlService.list({ page, pageSize, searchTerm }),
    select: (result) => {
      if (statusFilter === 'all') return result;
      const filtered = result.data.filter((s) => s.status === statusFilter);
      return { ...result, data: filtered, total: filtered.length };
    },
    ...CACHE_TIMES.FINANCIAL,
  });

  const loadData = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.reinsurance.stopLossXl.all });

  const getRatioColor = (ratio: number, threshold: number): string => {
    if (ratio >= threshold) {
      return 'text-red-600 dark:text-red-400';
    }
    if (ratio >= threshold * 0.8) {
      return 'text-amber-600 dark:text-amber-400';
    }
    return 'text-emerald-600 dark:text-emerald-400';
  };

  const columns: Column<StopLossXl>[] = [
    {
      key: 'financialYear',
      header: t('reinsurance.common.fy', 'FY'),
      width: '100px',
      render: (item) => (
        <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
          {item.financialYear}
        </span>
      ),
    },
    {
      key: 'treaty',
      header: t('reinsurance.pages.stopLoss.treatyGroup', 'Treaty / Group'),
      sortable: true,
      render: (item) => (
        <div className="flex items-start gap-3">
          <div className="p-2 bg-teal-100 dark:bg-teal-900/30 rounded-lg shrink-0">
            <Shield className="w-5 h-5 text-teal-600 dark:text-teal-400" />
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">
              {item.treatyName}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {item.riGroupName}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'product',
      header: t('reinsurance.tables.headers.product', 'Product'),
      render: (item) => (
        <span className="text-sm text-gray-900 dark:text-white">
          {item.riProductName}
        </span>
      ),
    },
    {
      key: 'totalPremium',
      header: t('reinsurance.pages.stopLoss.premium', 'Premium'),
      render: (item) => (
        <span className="text-sm font-medium text-gray-900 dark:text-white">
          {formatCurrency(item.totalPremium, item.currency)}
        </span>
      ),
    },
    {
      key: 'totalLoss',
      header: t('reinsurance.pages.stopLoss.loss', 'Loss'),
      render: (item) => (
        <span className="text-sm font-medium text-red-600 dark:text-red-400">
          {formatCurrency(item.totalLoss, item.currency)}
        </span>
      ),
    },
    {
      key: 'claimRatio',
      header: t('reinsurance.pages.stopLoss.claimRatio', 'Claim Ratio'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Percent className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <span className={`text-sm font-bold ${getRatioColor(item.claimRatio, item.lossRatioThreshold)}`}>
            {item.claimRatio}%
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            / {item.lossRatioThreshold}%
          </span>
        </div>
      ),
    },
    {
      key: 'excessAmount',
      header: t('reinsurance.pages.stopLoss.excess', 'Excess'),
      render: (item) => (
        <span className={`text-sm font-medium ${item.excessAmount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-gray-500 dark:text-gray-400'}`}>
          {item.excessAmount > 0 ? formatCurrency(item.excessAmount, item.currency) : '-'}
        </span>
      ),
    },
    {
      key: 'recoveryAmount',
      header: t('reinsurance.common.recovery', 'Recovery'),
      render: (item) => (
        <span className={`text-sm font-medium ${item.recoveryAmount > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-500 dark:text-gray-400'}`}>
          {item.recoveryAmount > 0 ? formatCurrency(item.recoveryAmount, item.currency) : '-'}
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
    { label: t('reinsurance.pages.stopLoss.all', 'All'), value: 'all' },
    { label: t('reinsurance.filters.pending', 'Pending'), value: 'pending' },
    { label: t('reinsurance.filters.processed', 'Processed'), value: 'processed' },
    { label: t('reinsurance.common.confirmed', 'Confirmed'), value: 'confirmed' },
  ];

  const totalPremium = data.data.reduce((sum, s) => sum + s.totalPremium, 0);
  const totalLoss = data.data.reduce((sum, s) => sum + s.totalLoss, 0);
  const avgRatio = data.data.length > 0
    ? Math.round(data.data.reduce((sum, s) => sum + s.claimRatio, 0) / data.data.length)
    : 0;

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.stopLoss.title', 'Stop Loss XL')}
        subtitle={t('reinsurance.pages.stopLoss.subtitle', 'Monitor loss ratios and stop loss recovery calculations')}
        icon={Shield}
        searchPlaceholder={t('reinsurance.pages.stopLoss.searchPlaceholder', 'Search...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onRefresh={loadData}
        filterOptions={filterOptions}
        selectedFilter={statusFilter}
        onFilterChange={(val) => setStatusFilter(val as StatusFilter)}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-teal-50 dark:bg-teal-900/20 rounded-xl p-4 border border-teal-200 dark:border-teal-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-teal-100 dark:bg-teal-900/50 rounded-lg">
              <IndianRupee className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-teal-700 dark:text-teal-300">
                {formatCurrency(totalPremium)}
              </div>
              <div className="text-sm text-teal-600 dark:text-teal-400">{t('reinsurance.pages.stopLoss.totalPremium', 'Total Premium')}</div>
            </div>
          </div>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 border border-red-200 dark:border-red-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 dark:bg-red-900/50 rounded-lg">
              <IndianRupee className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-red-700 dark:text-red-300">
                {formatCurrency(totalLoss)}
              </div>
              <div className="text-sm text-red-600 dark:text-red-400">{t('reinsurance.pages.stopLoss.totalLoss', 'Total Loss')}</div>
            </div>
          </div>
        </div>
        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 border border-amber-200 dark:border-amber-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/50 rounded-lg">
              <Percent className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">{avgRatio}%</div>
              <div className="text-sm text-amber-600 dark:text-amber-400">{t('reinsurance.pages.stopLoss.avgLossRatio', 'Avg. Loss Ratio')}</div>
            </div>
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-slate-600 dark:text-slate-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-700 dark:text-slate-300">
                {data.data.filter(s => s.claimRatio >= s.lossRatioThreshold).length}
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400">{t('reinsurance.pages.stopLoss.thresholdBreached', 'Threshold Breached')}</div>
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
          viewAction<StopLossXl>((item) => navigate(`/reinsurance/claims/stop-loss-xl/${item.id}`)),
          editAction<StopLossXl>((item) => navigate(`/reinsurance/claims/stop-loss-xl/${item.id}/edit`)),
        ]}
        emptyMessage={t('reinsurance.pages.stopLoss.noData', 'No stop loss records found')}
      />
    </div>
  );
}

export default StopLossXlPage;
