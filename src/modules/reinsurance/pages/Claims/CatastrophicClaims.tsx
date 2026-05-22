/**
 * Catastrophic Claims Page
 * Displays and manages catastrophic events and their claims
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/context/LanguageContext';
import { AlertOctagon, Calendar, IndianRupee, FileText, ChevronDown, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  editAction,
  RiStatusBadge,
} from '../shared';
import type { Column } from '../shared';
import type { CatastrophicEvent, PaginatedResponse } from '@/types/reinsurance';
import { catastrophicEventService } from '@/services/reinsurance';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';

type StatusFilter = 'all' | 'open' | 'confirmed' | 'closed';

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

const getEventTypeIcon = (type: string): { icon: string; color: string } => {
  const icons: Record<string, { icon: string; color: string }> = {
    earthquake: { icon: '🌍', color: 'bg-orange-100 dark:bg-orange-900/30' },
    flood: { icon: '🌊', color: 'bg-blue-100 dark:bg-blue-900/30' },
    cyclone: { icon: '🌀', color: 'bg-purple-100 dark:bg-purple-900/30' },
    terrorism: { icon: '⚠️', color: 'bg-red-100 dark:bg-red-900/30' },
    riot: { icon: '🔥', color: 'bg-red-100 dark:bg-red-900/30' },
    other: { icon: '❗', color: 'bg-gray-100 dark:bg-gray-800' },
  };
  return icons[type] || icons.other;
};

const EMPTY_DATA: PaginatedResponse<CatastrophicEvent> = {
  data: [],
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 0,
};

export function CatastrophicClaims() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const { data = EMPTY_DATA, isLoading } = useQuery({
    queryKey: queryKeys.reinsurance.catastrophicEvents.list({ page, pageSize, searchTerm }),
    queryFn: () => catastrophicEventService.list({ page, pageSize, searchTerm }),
    select: (result) => {
      if (statusFilter === 'all') return result;
      const filtered = result.data.filter((e) => e.status === statusFilter);
      return { ...result, data: filtered, total: filtered.length };
    },
    ...CACHE_TIMES.FINANCIAL,
  });

  const loadData = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.reinsurance.catastrophicEvents.all });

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

  const columns: Column<CatastrophicEvent>[] = [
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
      key: 'eventCode',
      header: t('reinsurance.pages.catastrophic.eventCode', 'Event Code'),
      width: '140px',
      sortable: true,
      render: (item) => (
        <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
          {item.eventCode}
        </span>
      ),
    },
    {
      key: 'eventName',
      header: t('reinsurance.pages.catastrophic.event', 'Event'),
      sortable: true,
      render: (item) => {
        const typeInfo = getEventTypeIcon(item.eventType);
        return (
          <div className="flex items-start gap-3">
            <div className={`p-2 rounded-lg shrink-0 ${typeInfo.color}`}>
              <span className="text-xl">{typeInfo.icon}</span>
            </div>
            <div>
              <div className="font-medium text-gray-900 dark:text-white">
                {item.eventName}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                {item.eventType.replace(/_/g, ' ')}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'eventDate',
      header: t('reinsurance.pages.catastrophic.dateRange', 'Date Range'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <div className="text-sm">
            <div className="text-gray-900 dark:text-white">
              {new Date(item.eventFromDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </div>
            {item.eventFromDate !== item.eventToDate && (
              <div className="text-gray-500 dark:text-gray-400">
                to {new Date(item.eventToDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'totalClaimsCount',
      header: t('reinsurance.pages.catastrophic.claims', 'Claims'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <span className="text-sm font-medium text-gray-900 dark:text-white">
            {item.totalClaimsCount}
          </span>
        </div>
      ),
    },
    {
      key: 'totalClaimAmount',
      header: t('reinsurance.pages.catastrophic.totalClaim', 'Total Claim'),
      render: (item) => (
        <span className="text-sm font-medium text-gray-900 dark:text-white">
          {formatCurrency(item.totalClaimAmount)}
        </span>
      ),
    },
    {
      key: 'totalRecoveryAmount',
      header: t('reinsurance.common.recovery', 'Recovery'),
      render: (item) => (
        <div className="text-sm">
          <div className="font-medium text-emerald-600 dark:text-emerald-400">
            {formatCurrency(item.totalRecoveryAmount)}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {item.totalClaimAmount > 0
              ? t('reinsurance.pages.catastrophic.percentRecovered', '{{percent}}% recovered', { percent: Math.round((item.totalRecoveryAmount / item.totalClaimAmount) * 100) })
              : '-'}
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

  const renderExpandedContent = (item: CatastrophicEvent) => (
    <tr className="bg-gray-50 dark:bg-slate-800/50">
      <td colSpan={9} className="px-6 py-4">
        <div className="space-y-4">
          {item.description && (
            <p className="text-sm text-gray-600 dark:text-gray-400">{item.description}</p>
          )}

          {item.treatyName && (
            <div className="text-sm">
              <span className="text-gray-500 dark:text-gray-400">{t('reinsurance.pages.catastrophic.linkedTreaty', 'Linked Treaty')}: </span>
              <span className="font-medium text-gray-900 dark:text-white">{item.treatyName}</span>
            </div>
          )}

          {item.claims.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                <AlertOctagon className="w-4 h-4 text-red-500" />
                {t('reinsurance.pages.catastrophic.linkedClaims', 'Linked Claims ({{count}})', { count: item.claims.length })}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-600">
                      <th className="px-3 py-2 text-left text-gray-600 dark:text-gray-400">{t('reinsurance.pages.claimDetails.claimNumber', 'Claim #')}</th>
                      <th className="px-3 py-2 text-left text-gray-600 dark:text-gray-400">{t('reinsurance.tables.headers.policy', 'Policy')}</th>
                      <th className="px-3 py-2 text-left text-gray-600 dark:text-gray-400">{t('reinsurance.tables.headers.insured', 'Insured')}</th>
                      <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.common.amount', 'Amount')}</th>
                      <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.common.recovery', 'Recovery')}</th>
                      <th className="px-3 py-2 text-center text-gray-600 dark:text-gray-400">{t('reinsurance.common.status', 'Status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {item.claims.map((claim) => (
                      <tr key={claim.id} className="border-b border-gray-100 dark:border-slate-700">
                        <td className="px-3 py-2 font-mono text-gray-900 dark:text-white">{claim.claimNumber}</td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{claim.policyNumber}</td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{claim.insuredName}</td>
                        <td className="px-3 py-2 text-right text-gray-900 dark:text-white">{formatCurrency(claim.claimAmount)}</td>
                        <td className="px-3 py-2 text-right text-emerald-600 dark:text-emerald-400">{formatCurrency(claim.recoveryAmount)}</td>
                        <td className="px-3 py-2 text-center">
                          <RiStatusBadge status={claim.status} size="sm" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </td>
    </tr>
  );

  const filterOptions = [
    { label: t('reinsurance.pages.catastrophic.allEvents', 'All Events'), value: 'all' },
    { label: t('reinsurance.filters.open', 'Open'), value: 'open' },
    { label: t('reinsurance.common.confirmed', 'Confirmed'), value: 'confirmed' },
    { label: t('reinsurance.filters.closed', 'Closed'), value: 'closed' },
  ];

  const totalClaims = data.data.reduce((sum, e) => sum + e.totalClaimsCount, 0);
  const totalClaimAmount = data.data.reduce((sum, e) => sum + e.totalClaimAmount, 0);
  const totalRecovery = data.data.reduce((sum, e) => sum + e.totalRecoveryAmount, 0);

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.catastrophic.title', 'Catastrophic Claims')}
        subtitle={t('reinsurance.pages.catastrophic.subtitle', 'Manage catastrophic events and linked claims')}
        icon={AlertOctagon}
        searchPlaceholder={t('reinsurance.pages.catastrophic.searchPlaceholder', 'Search events...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => navigate('/reinsurance/claims/catastrophic/new')}
        addLabel={t('reinsurance.pages.catastrophic.addNew', 'New Event')}
        onRefresh={loadData}
        filterOptions={filterOptions}
        selectedFilter={statusFilter}
        onFilterChange={(val) => setStatusFilter(val as StatusFilter)}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 border border-red-200 dark:border-red-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 dark:bg-red-900/50 rounded-lg">
              <AlertOctagon className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-red-700 dark:text-red-300">{data.total}</div>
              <div className="text-sm text-red-600 dark:text-red-400">{t('reinsurance.pages.catastrophic.events', 'Events')}</div>
            </div>
          </div>
        </div>
        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 border border-amber-200 dark:border-amber-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/50 rounded-lg">
              <FileText className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">{totalClaims}</div>
              <div className="text-sm text-amber-600 dark:text-amber-400">{t('reinsurance.pages.catastrophic.totalClaims', 'Total Claims')}</div>
            </div>
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-lg">
              <IndianRupee className="w-5 h-5 text-slate-600 dark:text-slate-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-700 dark:text-slate-300">
                {formatCurrency(totalClaimAmount)}
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400">{t('reinsurance.pages.catastrophic.totalAmount', 'Total Amount')}</div>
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
                {formatCurrency(totalRecovery)}
              </div>
              <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.common.recovered', 'Recovered')}</div>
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
          viewAction<CatastrophicEvent>((item) => navigate(`/reinsurance/claims/catastrophic/${item.id}`)),
          editAction<CatastrophicEvent>((item) => navigate(`/reinsurance/claims/catastrophic/${item.id}/edit`)),
        ]}
        expandedRows={expandedRows}
        renderExpandedContent={renderExpandedContent}
        emptyMessage={t('reinsurance.pages.catastrophic.noData', 'No catastrophic events found')}
      />
    </div>
  );
}

export default CatastrophicClaims;
