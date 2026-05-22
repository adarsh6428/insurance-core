/**
 * Preliminary Loss Advice (PLA) Page
 * Displays and manages PLAs sent to reinsurers
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/context/LanguageContext';
import { Mail, FileText, IndianRupee, Calendar, Users, Send, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  editAction,
  RiStatusBadge,
} from '../shared';
import type { Column } from '../shared';
import type { PreliminaryLossAdvice, PaginatedResponse } from '@/types/reinsurance';
import { plaService } from '@/services/reinsurance';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';

type StatusFilter = 'all' | 'draft' | 'sent' | 'acknowledged';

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

const EMPTY_DATA: PaginatedResponse<PreliminaryLossAdvice> = {
  data: [],
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 0,
};

export function PlaPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const { data = EMPTY_DATA, isLoading } = useQuery({
    queryKey: queryKeys.reinsurance.pla.list({ page, pageSize, searchTerm }),
    queryFn: () => plaService.list({ page, pageSize, searchTerm }),
    select: (result) => {
      if (statusFilter === 'all') return result;
      const filtered = result.data.filter((p) => p.status === statusFilter);
      return { ...result, data: filtered, total: filtered.length };
    },
    ...CACHE_TIMES.FINANCIAL,
  });

  const loadData = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.reinsurance.pla.all });

  const columns: Column<PreliminaryLossAdvice>[] = [
    {
      key: 'plaNumber',
      header: t('reinsurance.pages.pla.plaNumber', 'PLA #'),
      width: '140px',
      sortable: true,
      render: (item) => (
        <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
          {item.plaNumber}
        </span>
      ),
    },
    {
      key: 'claim',
      header: t('reinsurance.pages.pla.claimInsured', 'Claim / Insured'),
      sortable: true,
      render: (item) => (
        <div className="flex items-start gap-3">
          <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg shrink-0">
            <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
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
      key: 'dateOfLoss',
      header: t('reinsurance.pages.claimDetails.lossDate', 'Loss Date'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500 dark:text-gray-500" />
          <span className="text-sm text-gray-900 dark:text-white">
            {new Date(item.dateOfLoss).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
          </span>
        </div>
      ),
    },
    {
      key: 'estimatedLoss',
      header: t('reinsurance.pages.pla.estLoss', 'Est. Loss'),
      render: (item) => (
        <span className="text-sm font-medium text-gray-900 dark:text-white">
          {formatCurrency(item.estimatedLoss, item.currency)}
        </span>
      ),
    },
    {
      key: 'recipients',
      header: t('reinsurance.pages.pla.recipients', 'Recipients'),
      render: (item) => {
        const acknowledged = item.recipients.filter(r => r.status === 'acknowledged').length;
        return (
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-gray-400 dark:text-gray-500 dark:text-gray-500" />
            <div className="text-sm">
              <span className="font-medium text-gray-900 dark:text-white">{item.recipients.length}</span>
              {acknowledged > 0 && (
                <span className="text-emerald-600 dark:text-emerald-400 ml-1">
                  ({t('reinsurance.pages.pla.acknowledged', '{{count}} ack', { count: acknowledged })})
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'sentDate',
      header: t('reinsurance.pages.pla.sent', 'Sent'),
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
      width: '130px',
      render: (item) => <RiStatusBadge status={item.status} />,
    },
  ];

  const filterOptions = [
    { label: t('reinsurance.pages.pla.allPLAs', 'All PLAs'), value: 'all' },
    { label: t('reinsurance.filters.draft', 'Draft'), value: 'draft' },
    { label: t('reinsurance.filters.sent', 'Sent'), value: 'sent' },
    { label: t('reinsurance.filters.acknowledged', 'Acknowledged'), value: 'acknowledged' },
  ];

  const draftCount = data.data.filter(p => p.status === 'draft').length;
  const sentCount = data.data.filter(p => p.status === 'sent').length;
  const acknowledgedCount = data.data.filter(p => p.status === 'acknowledged').length;
  const totalEstLoss = data.data.reduce((sum, p) => sum + p.estimatedLoss, 0);

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.pla.title', 'Preliminary Loss Advice')}
        subtitle={t('reinsurance.pages.pla.subtitle', 'Manage PLAs sent to reinsurers for large/XL claims')}
        icon={Mail}
        searchPlaceholder={t('reinsurance.pages.pla.searchPlaceholder', 'Search PLAs...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => navigate('/reinsurance/claims/pla/new')}
        addLabel={t('reinsurance.pages.pla.addNew', 'New PLA')}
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
              <div className="text-2xl font-bold text-slate-700 dark:text-slate-300">{draftCount}</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">{t('reinsurance.filters.draft', 'Draft')}</div>
            </div>
          </div>
        </div>
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
              <Send className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">{sentCount}</div>
              <div className="text-sm text-blue-600 dark:text-blue-400">{t('reinsurance.filters.sent', 'Sent')}</div>
            </div>
          </div>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
              <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{acknowledgedCount}</div>
              <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.filters.acknowledged', 'Acknowledged')}</div>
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
                {formatCurrency(totalEstLoss)}
              </div>
              <div className="text-sm text-amber-600 dark:text-amber-400">{t('reinsurance.pages.pla.estLoss', 'Est. Loss')}</div>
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
          viewAction<PreliminaryLossAdvice>((item) => navigate(`/reinsurance/claims/pla/${item.id}`)),
          editAction<PreliminaryLossAdvice>((item) => navigate(`/reinsurance/claims/pla/${item.id}/edit`)),
        ]}
        onRowClick={(item) => navigate(`/reinsurance/claims/pla/${item.id}`)}
        emptyMessage={t('reinsurance.pages.pla.noData', 'No PLAs found')}
      />
    </div>
  );
}

export default PlaPage;
