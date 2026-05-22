/**
 * Retrocessions Page
 * Displays retrocession arrangements
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/context/LanguageContext';
import { GitFork, Calendar, IndianRupee, Percent, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  editAction,
  deleteAction,
  RiStatusBadge,
} from '../shared';
import type { Column } from '../shared';
import type { RetrocessionArrangement, PaginatedResponse } from '@/types/reinsurance';
import { retrocessionService } from '@/services/reinsurance';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';

type StatusFilter = 'all' | 'draft' | 'pending_approval' | 'approved';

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

const getTypeLabel = (type: string): string => {
  return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
};

const getTypeColor = (type: string): string => {
  switch (type) {
    case 'quota_share':
      return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300';
    case 'surplus':
      return 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300';
    case 'xl':
      return 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300';
    default:
      return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300';
  }
};

const EMPTY_DATA: PaginatedResponse<RetrocessionArrangement> = {
  data: [],
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 0,
};

export function Retrocessions() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const { data = EMPTY_DATA, isLoading } = useQuery({
    queryKey: queryKeys.reinsurance.retrocessions.list({ page, pageSize, searchTerm }),
    queryFn: () => retrocessionService.list({ page, pageSize, searchTerm }),
    select: (result) => {
      if (statusFilter === 'all') return result;
      const filtered = result.data.filter((r) => r.status === statusFilter);
      return { ...result, data: filtered, total: filtered.length };
    },
    ...CACHE_TIMES.STANDARD,
  });

  const loadData = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.reinsurance.retrocessions.all });

  const columns: Column<RetrocessionArrangement>[] = [
    {
      key: 'arrangementCode',
      header: t('reinsurance.common.code', 'Code'),
      width: '150px',
      sortable: true,
      render: (item) => (
        <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
          {item.arrangementCode}
        </span>
      ),
    },
    {
      key: 'arrangementName',
      header: t('reinsurance.pages.retrocessions.arrangement', 'Arrangement'),
      sortable: true,
      render: (item) => (
        <div className="flex items-start gap-3">
          <div className="p-2 bg-teal-100 dark:bg-teal-900/30 rounded-lg shrink-0">
            <GitFork className="w-5 h-5 text-teal-600 dark:text-teal-400" />
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">
              {item.arrangementName}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              FY: {item.financialYear}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'arrangementType',
      header: t('reinsurance.common.type', 'Type'),
      render: (item) => (
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${getTypeColor(item.arrangementType)}`}>
          {getTypeLabel(item.arrangementType)}
        </span>
      ),
    },
    {
      key: 'originalTreatyName',
      header: t('reinsurance.pages.retrocessions.originalTreaty', 'Original Treaty'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <span className="text-sm text-gray-900 dark:text-white">
            {item.originalTreatyName || '-'}
          </span>
        </div>
      ),
    },
    {
      key: 'retrocessionPercentage',
      header: t('reinsurance.pages.retrocessions.retroPercent', 'Retro %'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Percent className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <span className="text-sm font-medium text-gray-900 dark:text-white">
            {item.retrocessionPercentage}%
          </span>
        </div>
      ),
    },
    {
      key: 'retrocessionAmount',
      header: t('reinsurance.common.amount', 'Amount'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <IndianRupee className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <span className="text-sm font-medium text-gray-900 dark:text-white">
            {formatCurrency(item.retrocessionAmount, item.currency)}
          </span>
        </div>
      ),
    },
    {
      key: 'effectiveFrom',
      header: t('reinsurance.tables.headers.period', 'Period'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <div className="text-sm">
            <div className="text-gray-900 dark:text-white">
              {new Date(item.effectiveFrom).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </div>
            <div className="text-gray-500 dark:text-gray-400">
              to {new Date(item.effectiveTo).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </div>
          </div>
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
    { label: t('reinsurance.pages.retrocessions.allRetrocessions', 'All Retrocessions'), value: 'all' },
    { label: t('reinsurance.filters.draft', 'Draft'), value: 'draft' },
    { label: t('reinsurance.filters.pendingApproval', 'Pending Approval'), value: 'pending_approval' },
    { label: t('reinsurance.filters.approved', 'Approved'), value: 'approved' },
  ];

  // Summary stats
  const totalRetroAmount = data.data.reduce((sum, r) => sum + r.retrocessionAmount, 0);
  const approvedCount = data.data.filter(r => r.status === 'approved').length;
  const avgRetroPercentage = data.data.length > 0
    ? Math.round(data.data.reduce((sum, r) => sum + r.retrocessionPercentage, 0) / data.data.length)
    : 0;

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.retrocessions.title', 'Retrocessions')}
        subtitle={t('reinsurance.pages.retrocessions.subtitle', 'Manage retrocession arrangements for ceded business')}
        icon={GitFork}
        searchPlaceholder={t('reinsurance.pages.retrocessions.searchPlaceholder', 'Search retrocessions...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => navigate('/reinsurance/retrocessions/new')}
        addLabel={t('reinsurance.pages.retrocessions.addNew', 'New Retrocession')}
        onRefresh={loadData}
        filterOptions={filterOptions}
        selectedFilter={statusFilter}
        onFilterChange={(val) => setStatusFilter(val as StatusFilter)}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-teal-50 dark:bg-teal-900/20 rounded-xl p-4 border border-teal-200 dark:border-teal-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-teal-100 dark:bg-teal-900/50 rounded-lg">
              <IndianRupee className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-teal-700 dark:text-teal-300">
                {formatCurrency(totalRetroAmount)}
              </div>
              <div className="text-sm text-teal-600 dark:text-teal-400">{t('reinsurance.pages.retrocessions.totalRetroAmount', 'Total Retro Amount')}</div>
            </div>
          </div>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
              <GitFork className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{approvedCount}</div>
              <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.filters.approved', 'Approved')}</div>
            </div>
          </div>
        </div>
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
              <Percent className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">{avgRetroPercentage}%</div>
              <div className="text-sm text-blue-600 dark:text-blue-400">{t('reinsurance.pages.retrocessions.avgRetroPercent', 'Avg. Retro %')}</div>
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
          viewAction<RetrocessionArrangement>((item) => navigate(`/reinsurance/retrocessions/${item.id}`)),
          editAction<RetrocessionArrangement>((item) => navigate(`/reinsurance/retrocessions/${item.id}/edit`)),
          deleteAction<RetrocessionArrangement>((item) => {
            if (confirm(t('reinsurance.pages.retrocessions.confirmDelete', 'Are you sure you want to delete retrocession {{code}}?', { code: item.arrangementCode }))) {
              console.log('Delete:', item.id);
              loadData();
            }
          }),
        ]}
        onRowClick={(item) => navigate(`/reinsurance/retrocessions/${item.id}`)}
        emptyMessage={t('reinsurance.pages.retrocessions.noData', 'No retrocession arrangements found')}
      />
    </div>
  );
}

export default Retrocessions;
