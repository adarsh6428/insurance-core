/**
 * Risk XL Recovery Page
 * Displays and manages excess of loss recoveries
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/context/LanguageContext';
import { TrendingDown, Layers, IndianRupee, Building2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  editAction,
  RiStatusBadge,
} from '../shared';
import type { Column } from '../shared';
import type { RiskXlRecovery, PaginatedResponse } from '@/types/reinsurance';
import { riskXlRecoveryService } from '@/services/reinsurance';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';

type StatusFilter = 'all' | 'pending' | 'confirmed' | 'recovered';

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

const EMPTY_DATA: PaginatedResponse<RiskXlRecovery> = {
  data: [],
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 0,
};

export function RiskXlRecoveryPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const { data = EMPTY_DATA, isLoading } = useQuery({
    queryKey: queryKeys.reinsurance.riskXlRecovery.list({ page, pageSize, searchTerm }),
    queryFn: () => riskXlRecoveryService.list({ page, pageSize, searchTerm }),
    select: (result) => {
      if (statusFilter === 'all') return result;
      const filtered = result.data.filter((r) => r.status === statusFilter);
      return { ...result, data: filtered, total: filtered.length };
    },
    ...CACHE_TIMES.FINANCIAL,
  });

  const loadData = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.reinsurance.riskXlRecovery.all });

  const columns: Column<RiskXlRecovery>[] = [
    {
      key: 'eventCode',
      header: t('reinsurance.pages.catastrophic.event', 'Event'),
      width: '140px',
      render: (item) => (
        <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
          {item.eventCode || '-'}
        </span>
      ),
    },
    {
      key: 'treaty',
      header: t('reinsurance.pages.treaties.treaty', 'Treaty'),
      sortable: true,
      render: (item) => (
        <div className="flex items-start gap-3">
          <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg shrink-0">
            <TrendingDown className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">
              {item.treatyName}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              FY: {item.financialYear}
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
      key: 'netAmount',
      header: t('reinsurance.pages.riskXl.netAmount', 'Net Amount'),
      render: (item) => (
        <span className="text-sm font-medium text-gray-900 dark:text-white">
          {formatCurrency(item.netAmount, item.currency)}
        </span>
      ),
    },
    {
      key: 'deductible',
      header: t('reinsurance.pages.riskXl.deductible', 'Deductible'),
      render: (item) => (
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {formatCurrency(item.deductible, item.currency)}
        </span>
      ),
    },
    {
      key: 'recoveryAmount',
      header: t('reinsurance.common.recovery', 'Recovery'),
      render: (item) => (
        <div className="text-sm">
          <div className="font-medium text-emerald-600 dark:text-emerald-400">
            {formatCurrency(item.recoveryAmount, item.currency)}
          </div>
          {item.netAmount > 0 && (
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {t('reinsurance.pages.riskXl.percentOfNet', '{{percent}}% of net', { percent: Math.round((item.recoveryAmount / item.netAmount) * 100) })}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'layers',
      header: t('reinsurance.pages.riskXl.layers', 'Layers'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <span className="text-sm font-medium text-gray-900 dark:text-white">
            {item.layerDetails.length}
          </span>
        </div>
      ),
    },
    {
      key: 'reinsurers',
      header: t('reinsurance.tables.headers.reinsurers', 'Reinsurers'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Building2 className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <span className="text-sm font-medium text-gray-900 dark:text-white">
            {item.reinsurerDetails.length}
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
    { label: t('reinsurance.pages.riskXl.all', 'All'), value: 'all' },
    { label: t('reinsurance.filters.pending', 'Pending'), value: 'pending' },
    { label: t('reinsurance.common.confirmed', 'Confirmed'), value: 'confirmed' },
    { label: t('reinsurance.filters.recovered', 'Recovered'), value: 'recovered' },
  ];

  const totalNet = data.data.reduce((sum, r) => sum + r.netAmount, 0);
  const totalRecovery = data.data.reduce((sum, r) => sum + r.recoveryAmount, 0);
  const pendingCount = data.data.filter(r => r.status === 'pending').length;

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.riskXl.title', 'Risk XL Recovery')}
        subtitle={t('reinsurance.pages.riskXl.subtitle', 'Manage excess of loss recoveries from XL treaties')}
        icon={TrendingDown}
        searchPlaceholder={t('reinsurance.pages.riskXl.searchPlaceholder', 'Search recoveries...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => navigate('/reinsurance/claims/risk-xl-recovery/new')}
        addLabel={t('reinsurance.pages.riskXl.addNew', 'New Recovery')}
        onRefresh={loadData}
        filterOptions={filterOptions}
        selectedFilter={statusFilter}
        onFilterChange={(val) => setStatusFilter(val as StatusFilter)}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-4 border border-purple-200 dark:border-purple-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/50 rounded-lg">
              <IndianRupee className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-purple-700 dark:text-purple-300">
                {formatCurrency(totalNet)}
              </div>
              <div className="text-sm text-purple-600 dark:text-purple-400">{t('reinsurance.pages.riskXl.totalNetAmount', 'Total Net Amount')}</div>
            </div>
          </div>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
              <TrendingDown className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                {formatCurrency(totalRecovery)}
              </div>
              <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.pages.riskXl.totalRecovery', 'Total Recovery')}</div>
            </div>
          </div>
        </div>
        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 border border-amber-200 dark:border-amber-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/50 rounded-lg">
              <TrendingDown className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">{pendingCount}</div>
              <div className="text-sm text-amber-600 dark:text-amber-400">{t('reinsurance.filters.pending', 'Pending')}</div>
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
          viewAction<RiskXlRecovery>((item) => navigate(`/reinsurance/claims/risk-xl-recovery/${item.id}`)),
          editAction<RiskXlRecovery>((item) => navigate(`/reinsurance/claims/risk-xl-recovery/${item.id}/edit`)),
        ]}
        emptyMessage={t('reinsurance.pages.riskXl.noData', 'No risk XL recoveries found')}
      />
    </div>
  );
}

export default RiskXlRecoveryPage;
