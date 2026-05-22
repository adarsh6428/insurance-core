/**
 * Treaty Opening Balances Page
 * Displays and manages treaty opening balances for reinsurers
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/context/LanguageContext';
import { Scale, Building2, FileText, IndianRupee, TrendingUp, TrendingDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  editAction,
  deleteAction,
} from '../shared';
import type { Column } from '../shared';
import type { TreatyOpeningBalance, PaginatedResponse } from '@/types/reinsurance';
import { treatyOpeningBalanceService } from '@/services/reinsurance';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';

const formatCurrency = (value: number, currency: string = 'INR'): string => {
  const absValue = Math.abs(value);
  if (absValue >= 10000000) {
    return `${currency} ${(value / 10000000).toFixed(2)} Cr`;
  }
  if (absValue >= 100000) {
    return `${currency} ${(value / 100000).toFixed(2)} L`;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const EMPTY_DATA: PaginatedResponse<TreatyOpeningBalance> = {
  data: [],
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 0,
};

export function TreatyOpeningBalances() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data = EMPTY_DATA, isLoading } = useQuery({
    queryKey: queryKeys.reinsurance.treatyOpeningBalances.list({ page, pageSize, searchTerm }),
    queryFn: () => treatyOpeningBalanceService.list({ page, pageSize, searchTerm }),
    ...CACHE_TIMES.STANDARD,
  });

  const loadData = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.reinsurance.treatyOpeningBalances.all });

  const columns: Column<TreatyOpeningBalance>[] = [
    {
      key: 'treatyName',
      header: t('reinsurance.pages.treaties.treaty', 'Treaty'),
      sortable: true,
      render: (item) => (
        <div className="flex items-start gap-3">
          <div className="p-2 bg-cyan-100 dark:bg-cyan-900/30 rounded-lg shrink-0">
            <FileText className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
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
      key: 'reinsurerName',
      header: t('reinsurance.tables.headers.reinsurer', 'Reinsurer'),
      sortable: true,
      render: (item) => (
        <div className="flex items-center gap-2">
          <Building2 className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <span className="text-sm font-medium text-gray-900 dark:text-white">
            {item.reinsurerName}
          </span>
        </div>
      ),
    },
    {
      key: 'openingPremium',
      header: t('reinsurance.pages.openingBalances.openingPremium', 'Opening Premium'),
      render: (item) => (
        <div className="flex items-center gap-1">
          <TrendingUp className="w-4 h-4 text-emerald-500" />
          <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
            {formatCurrency(item.openingPremium, item.currency)}
          </span>
        </div>
      ),
    },
    {
      key: 'openingClaims',
      header: t('reinsurance.pages.openingBalances.openingClaims', 'Opening Claims'),
      render: (item) => (
        <div className="flex items-center gap-1">
          <TrendingDown className="w-4 h-4 text-red-500" />
          <span className="text-sm font-medium text-red-600 dark:text-red-400">
            {formatCurrency(item.openingClaims, item.currency)}
          </span>
        </div>
      ),
    },
    {
      key: 'openingCommission',
      header: t('reinsurance.pages.openingBalances.commission', 'Commission'),
      render: (item) => (
        <span className="text-sm font-medium text-gray-900 dark:text-white">
          {formatCurrency(item.openingCommission, item.currency)}
        </span>
      ),
    },
    {
      key: 'openingBalance',
      header: t('reinsurance.pages.openingBalances.netBalance', 'Net Balance'),
      render: (item) => {
        const isPositive = item.openingBalance >= 0;
        return (
          <div className={`flex items-center gap-1 ${
            isPositive
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-red-600 dark:text-red-400'
          }`}>
            <IndianRupee className="w-4 h-4" />
            <span className="text-sm font-bold">
              {formatCurrency(item.openingBalance, item.currency)}
            </span>
          </div>
        );
      },
    },
    {
      key: 'remarks',
      header: t('reinsurance.common.remarks', 'Remarks'),
      render: (item) => (
        <span className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
          {item.remarks || '-'}
        </span>
      ),
    },
  ];

  // Summary stats
  const totalPremium = data.data.reduce((sum, b) => sum + b.openingPremium, 0);
  const totalClaims = data.data.reduce((sum, b) => sum + b.openingClaims, 0);
  const totalBalance = data.data.reduce((sum, b) => sum + b.openingBalance, 0);

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.openingBalances.title', 'Treaty Opening Balances')}
        subtitle={t('reinsurance.pages.openingBalances.subtitle', 'Manage opening balances carried forward from previous periods')}
        icon={Scale}
        searchPlaceholder={t('reinsurance.pages.openingBalances.searchPlaceholder', 'Search balances...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => navigate('/reinsurance/treaties/opening-balance/new')}
        addLabel={t('reinsurance.pages.openingBalances.addNew', 'Add Balance')}
        onRefresh={loadData}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
              <TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                {formatCurrency(totalPremium)}
              </div>
              <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.pages.openingBalances.totalPremium', 'Total Premium')}</div>
            </div>
          </div>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 border border-red-200 dark:border-red-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 dark:bg-red-900/50 rounded-lg">
              <TrendingDown className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-red-700 dark:text-red-300">
                {formatCurrency(totalClaims)}
              </div>
              <div className="text-sm text-red-600 dark:text-red-400">{t('reinsurance.pages.openingBalances.totalClaims', 'Total Claims')}</div>
            </div>
          </div>
        </div>
        <div className={`rounded-xl p-4 border ${
          totalBalance >= 0
            ? 'bg-cyan-50 dark:bg-cyan-900/20 border-cyan-200 dark:border-cyan-800'
            : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              totalBalance >= 0
                ? 'bg-cyan-100 dark:bg-cyan-900/50'
                : 'bg-amber-100 dark:bg-amber-900/50'
            }`}>
              <Scale className={`w-5 h-5 ${
                totalBalance >= 0
                  ? 'text-cyan-600 dark:text-cyan-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`} />
            </div>
            <div>
              <div className={`text-2xl font-bold ${
                totalBalance >= 0
                  ? 'text-cyan-700 dark:text-cyan-300'
                  : 'text-amber-700 dark:text-amber-300'
              }`}>
                {formatCurrency(totalBalance)}
              </div>
              <div className={`text-sm ${
                totalBalance >= 0
                  ? 'text-cyan-600 dark:text-cyan-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}>{t('reinsurance.pages.openingBalances.netBalance', 'Net Balance')}</div>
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
          viewAction<TreatyOpeningBalance>((item) => navigate(`/reinsurance/treaties/opening-balance/${item.id}`)),
          editAction<TreatyOpeningBalance>((item) => navigate(`/reinsurance/treaties/opening-balance/${item.id}/edit`)),
          deleteAction<TreatyOpeningBalance>((item) => {
            if (confirm(t('reinsurance.pages.openingBalances.confirmDelete', 'Are you sure you want to delete this opening balance entry?'))) {
              console.log('Delete:', item.id);
              loadData();
            }
          }),
        ]}
        emptyMessage={t('reinsurance.pages.openingBalances.noData', 'No treaty opening balances found')}
      />
    </div>
  );
}

export default TreatyOpeningBalances;
