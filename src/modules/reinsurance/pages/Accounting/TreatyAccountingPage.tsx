/**
 * Treaty Accounting Page
 * Displays and manages proportional treaty accounting records
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/context/LanguageContext';
import { Calculator, FileText, IndianRupee, Calendar, Users, ChevronDown, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  RiStatusBadge,
} from '../shared';
import type { Column } from '../shared';
import type { ProportionalTreatyAccounting, PaginatedResponse } from '@/types/reinsurance';
import { proportionalAccountingService } from '@/services/reinsurance';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';

type StatusFilter = 'all' | 'pending' | 'processed' | 'appropriated';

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

const EMPTY_DATA: PaginatedResponse<ProportionalTreatyAccounting> = {
  data: [],
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 0,
};

export function TreatyAccountingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const { data = EMPTY_DATA, isLoading } = useQuery({
    queryKey: queryKeys.reinsurance.proportionalAccounting.list({ page, pageSize, searchTerm }),
    queryFn: () => proportionalAccountingService.list({ page, pageSize, searchTerm }),
    select: (result) => {
      if (statusFilter === 'all') return result;
      const filtered = result.data.filter((a) => a.status === statusFilter);
      return { ...result, data: filtered, total: filtered.length };
    },
    ...CACHE_TIMES.FINANCIAL,
  });

  const loadData = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.reinsurance.proportionalAccounting.all });

  const toggleRowExpansion = (id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const columns: Column<ProportionalTreatyAccounting>[] = [
    {
      key: 'expand',
      header: '',
      width: '40px',
      render: (item) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleRowExpansion(item.id);
          }}
          className="p-1 hover:bg-gray-100 dark:hover:bg-slate-700 rounded transition-colors"
        >
          {expandedRows.has(item.id) ? (
            <ChevronDown className="w-4 h-4 text-gray-500 dark:text-gray-400" />
          ) : (
            <ChevronRight className="w-4 h-4 text-gray-500 dark:text-gray-400" />
          )}
        </button>
      ),
    },
    {
      key: 'treaty',
      header: t('reinsurance.pages.treaties.treaty', 'Treaty'),
      sortable: true,
      render: (item) => (
        <div className="flex items-start gap-3">
          <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg shrink-0">
            <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">
              {item.treatyName}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 font-mono">
              {item.treatyCode}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'period',
      header: t('reinsurance.common.period', 'Period'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <div className="text-sm">
            <div className="text-gray-900 dark:text-white">
              {item.financialYear}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {new Date(item.accountingFromDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
              {' - '}
              {new Date(item.accountingToDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'cededPremium',
      header: t('reinsurance.pages.treatyAccounting.cededPremium', 'Ceded Premium'),
      render: (item) => (
        <span className="text-sm font-medium text-gray-900 dark:text-white">
          {formatCurrency(item.cededPremium, item.currency)}
        </span>
      ),
    },
    {
      key: 'claims',
      header: t('reinsurance.common.claims', 'Claims'),
      render: (item) => (
        <span className="text-sm font-medium text-red-600 dark:text-red-400">
          {formatCurrency(item.claims, item.currency)}
        </span>
      ),
    },
    {
      key: 'commission',
      header: t('reinsurance.pages.treatyAccounting.commission', 'Commission'),
      render: (item) => (
        <span className="text-sm font-medium text-amber-600 dark:text-amber-400">
          {formatCurrency(item.commission, item.currency)}
        </span>
      ),
    },
    {
      key: 'netBalance',
      header: t('reinsurance.pages.treatyAccounting.netBalance', 'Net Balance'),
      render: (item) => (
        <span className={`text-sm font-medium ${item.netBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
          {formatCurrency(item.netBalance, item.currency)}
        </span>
      ),
    },
    {
      key: 'reinsurers',
      header: t('reinsurance.common.reinsurers', 'Reinsurers'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <span className="text-sm font-medium text-gray-900 dark:text-white">
            {item.reinsurerAccounts.length}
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

  const renderExpandedContent = (item: ProportionalTreatyAccounting) => (
    <tr className="bg-gray-50 dark:bg-slate-800/50">
      <td colSpan={10} className="px-6 py-4">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            <Calculator className="w-4 h-4 text-indigo-500" />
            {t('reinsurance.pages.treatyAccounting.reinsurerBreakdown', 'Reinsurer Account Breakdown')}
          </div>
          {item.reinsurerAccounts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-slate-600">
                    <th className="px-3 py-2 text-left text-gray-600 dark:text-gray-400">{t('reinsurance.common.reinsurer', 'Reinsurer')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.common.sharePercent', 'Share %')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.pages.treatyAccounting.cededPremium', 'Ceded Premium')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.common.claims', 'Claims')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.pages.treatyAccounting.commission', 'Commission')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.pages.treatyAccounting.netBalance', 'Net Balance')}</th>
                  </tr>
                </thead>
                <tbody>
                  {item.reinsurerAccounts.map((account) => (
                    <tr key={account.id} className="border-b border-gray-100 dark:border-slate-700">
                      <td className="px-3 py-2 font-medium text-gray-900 dark:text-white">{account.reinsurerName}</td>
                      <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">{account.sharePercentage}%</td>
                      <td className="px-3 py-2 text-right text-gray-900 dark:text-white">{formatCurrency(account.cededPremium)}</td>
                      <td className="px-3 py-2 text-right text-red-600 dark:text-red-400">{formatCurrency(account.claims)}</td>
                      <td className="px-3 py-2 text-right text-amber-600 dark:text-amber-400">{formatCurrency(account.commission)}</td>
                      <td className={`px-3 py-2 text-right font-medium ${account.netBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                        {formatCurrency(account.netBalance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">{t('reinsurance.pages.treatyAccounting.noReinsurerAccounts', 'No reinsurer accounts')}</p>
          )}
        </div>
      </td>
    </tr>
  );

  const filterOptions = [
    { label: t('reinsurance.filters.all', 'All'), value: 'all' },
    { label: t('reinsurance.filters.pending', 'Pending'), value: 'pending' },
    { label: t('reinsurance.filters.processed', 'Processed'), value: 'processed' },
    { label: t('reinsurance.filters.appropriated', 'Appropriated'), value: 'appropriated' },
  ];

  const totalCededPremium = data.data.reduce((sum, a) => sum + a.cededPremium, 0);
  const totalClaims = data.data.reduce((sum, a) => sum + a.claims, 0);
  const totalCommission = data.data.reduce((sum, a) => sum + a.commission, 0);
  const totalNetBalance = data.data.reduce((sum, a) => sum + a.netBalance, 0);

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.treatyAccounting.title', 'Treaty Accounting')}
        subtitle={t('reinsurance.pages.treatyAccounting.subtitle', 'Manage proportional treaty accounting statements')}
        icon={Calculator}
        searchPlaceholder={t('reinsurance.pages.treatyAccounting.searchPlaceholder', 'Search treaties...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => navigate('/reinsurance/accounting/treaty/new')}
        addLabel={t('reinsurance.pages.treatyAccounting.addNew', 'New Statement')}
        onRefresh={loadData}
        filterOptions={filterOptions}
        selectedFilter={statusFilter}
        onFilterChange={(val) => setStatusFilter(val as StatusFilter)}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-xl p-4 border border-indigo-200 dark:border-indigo-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg">
              <IndianRupee className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">
                {formatCurrency(totalCededPremium)}
              </div>
              <div className="text-sm text-indigo-600 dark:text-indigo-400">{t('reinsurance.pages.treatyAccounting.cededPremium', 'Ceded Premium')}</div>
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
                {formatCurrency(totalClaims)}
              </div>
              <div className="text-sm text-red-600 dark:text-red-400">{t('reinsurance.pages.treatyAccounting.totalClaims', 'Total Claims')}</div>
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
                {formatCurrency(totalCommission)}
              </div>
              <div className="text-sm text-amber-600 dark:text-amber-400">{t('reinsurance.pages.treatyAccounting.commission', 'Commission')}</div>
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
                {formatCurrency(totalNetBalance)}
              </div>
              <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.pages.treatyAccounting.netBalance', 'Net Balance')}</div>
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
          viewAction<ProportionalTreatyAccounting>((item) => navigate(`/reinsurance/accounting/treaty/${item.id}`)),
        ]}
        expandedRows={expandedRows}
        renderExpandedContent={renderExpandedContent}
        onRowClick={(item) => navigate(`/reinsurance/accounting/treaty/${item.id}`)}
        emptyMessage={t('reinsurance.pages.treatyAccounting.noData', 'No treaty accounting records found')}
      />
    </div>
  );
}

export default TreatyAccountingPage;
