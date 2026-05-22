/**
 * Cash Loss Advice (CLA) Page
 * Displays and manages CLAs sent to reinsurers for claim recovery
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/context/LanguageContext';
import { Banknote, FileText, IndianRupee, Calendar, Users, Send, Wallet } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  editAction,
  RiStatusBadge,
} from '../shared';
import type { Column } from '../shared';
import type { CashLossAdvice, PaginatedResponse } from '@/types/reinsurance';
import { claService } from '@/services/reinsurance';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';

type StatusFilter = 'all' | 'draft' | 'sent' | 'recovered';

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

const EMPTY_DATA: PaginatedResponse<CashLossAdvice> = {
  data: [],
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 0,
};

export function ClaPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const { data = EMPTY_DATA, isLoading } = useQuery({
    queryKey: queryKeys.reinsurance.cla.list({ page, pageSize, searchTerm }),
    queryFn: () => claService.list({ page, pageSize, searchTerm }),
    select: (result) => {
      if (statusFilter === 'all') return result;
      const filtered = result.data.filter((c) => c.status === statusFilter);
      return { ...result, data: filtered, total: filtered.length };
    },
    ...CACHE_TIMES.FINANCIAL,
  });

  const loadData = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.reinsurance.cla.all });

  const columns: Column<CashLossAdvice>[] = [
    {
      key: 'claNumber',
      header: t('reinsurance.pages.cla.claNumber', 'CLA #'),
      width: '140px',
      sortable: true,
      render: (item) => (
        <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
          {item.claNumber}
        </span>
      ),
    },
    {
      key: 'claim',
      header: t('reinsurance.pages.cla.claimInsured', 'Claim / Insured'),
      sortable: true,
      render: (item) => (
        <div className="flex items-start gap-3">
          <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg shrink-0">
            <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">
              {item.claimNumber}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500">
              {item.insuredName}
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
          {item.treatyName}
        </span>
      ),
    },
    {
      key: 'settlementDate',
      header: t('reinsurance.pages.cla.settlement', 'Settlement'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500 dark:text-gray-500" />
          <span className="text-sm text-gray-900 dark:text-white">
            {new Date(item.settlementDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
          </span>
        </div>
      ),
    },
    {
      key: 'settlementAmount',
      header: t('reinsurance.pages.cla.settlementAmt', 'Settlement Amt'),
      render: (item) => (
        <span className="text-sm font-medium text-gray-900 dark:text-white">
          {formatCurrency(item.settlementAmount, item.currency)}
        </span>
      ),
    },
    {
      key: 'recipients',
      header: t('reinsurance.pages.cla.recipients', 'Recipients'),
      render: (item) => {
        const recovered = item.recipients.filter(r => r.status === 'recovered').length;
        return (
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-gray-400 dark:text-gray-500 dark:text-gray-500" />
            <div className="text-sm">
              <span className="font-medium text-gray-900 dark:text-white">{item.recipients.length}</span>
              {recovered > 0 && (
                <span className="text-emerald-600 dark:text-emerald-400 ml-1">
                  ({t('reinsurance.pages.cla.received', '{{count}} rcvd', { count: recovered })})
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'sentDate',
      header: t('reinsurance.pages.cla.sent', 'Sent'),
      render: (item) => (
        item.sentDate ? (
          <div className="flex items-center gap-2">
            <Send className="w-4 h-4 text-emerald-500" />
            <span className="text-sm text-gray-900 dark:text-white">
              {new Date(item.sentDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
            </span>
          </div>
        ) : (
          <span className="text-sm text-gray-400 dark:text-gray-500">-</span>
        )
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
    { label: t('reinsurance.pages.cla.allCLAs', 'All CLAs'), value: 'all' },
    { label: t('reinsurance.filters.draft', 'Draft'), value: 'draft' },
    { label: t('reinsurance.filters.sent', 'Sent'), value: 'sent' },
    { label: t('reinsurance.filters.recovered', 'Recovered'), value: 'recovered' },
  ];

  const sentCount = data.data.filter(c => c.status === 'sent').length;
  const totalSettlement = data.data.reduce((sum, c) => sum + c.settlementAmount, 0);
  const totalRecovered = data.data.reduce((sum, c) =>
    sum + c.recipients.filter(r => r.status === 'recovered').reduce((s, r) => s + r.recoveryAmount, 0), 0);

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.cla.title', 'Cash Loss Advice')}
        subtitle={t('reinsurance.pages.cla.subtitle', 'Manage CLAs for claim settlement recovery from reinsurers')}
        icon={Banknote}
        searchPlaceholder={t('reinsurance.pages.cla.searchPlaceholder', 'Search CLAs...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => navigate('/reinsurance/claims/cla/new')}
        addLabel={t('reinsurance.pages.cla.addNew', 'New CLA')}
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
              <FileText className="w-5 h-5 text-slate-600 dark:text-slate-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-700 dark:text-slate-300">{data.total}</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">{t('reinsurance.pages.cla.totalCLAs', 'Total CLAs')}</div>
            </div>
          </div>
        </div>
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
              <IndianRupee className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                {formatCurrency(totalSettlement)}
              </div>
              <div className="text-sm text-blue-600 dark:text-blue-400">{t('reinsurance.pages.cla.settlementAmt', 'Settlement Amt')}</div>
            </div>
          </div>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
              <Wallet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                {formatCurrency(totalRecovered)}
              </div>
              <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.common.recovered', 'Recovered')}</div>
            </div>
          </div>
        </div>
        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 border border-amber-200 dark:border-amber-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/50 rounded-lg">
              <Send className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">{sentCount}</div>
              <div className="text-sm text-amber-600 dark:text-amber-400">{t('reinsurance.pages.cla.pendingRecovery', 'Pending Recovery')}</div>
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
          viewAction<CashLossAdvice>((item) => navigate(`/reinsurance/claims/cla/${item.id}`)),
          editAction<CashLossAdvice>((item) => navigate(`/reinsurance/claims/cla/${item.id}/edit`)),
        ]}
        onRowClick={(item) => navigate(`/reinsurance/claims/cla/${item.id}`)}
        emptyMessage={t('reinsurance.pages.cla.noData', 'No CLAs found')}
      />
    </div>
  );
}

export default ClaPage;
