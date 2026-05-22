/**
 * Cash Calls Page
 * Displays and manages cash call notices to reinsurers
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/context/LanguageContext';
import { Phone, FileText, Calendar, IndianRupee, Users, CheckCircle, Clock, ChevronDown, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  editAction,
  RiStatusBadge,
} from '../shared';
import type { Column } from '../shared';
import type { CashCall, PaginatedResponse } from '@/types/reinsurance';
import { cashCallService } from '@/services/reinsurance';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';

type StatusFilter = 'all' | 'draft' | 'sent' | 'partially_received' | 'received' | 'cancelled';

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

const EMPTY_DATA: PaginatedResponse<CashCall> = {
  data: [],
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 0,
};

export function CashCallsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const { data = EMPTY_DATA, isLoading } = useQuery({
    queryKey: queryKeys.reinsurance.cashCalls.list({ page, pageSize, searchTerm }),
    queryFn: () => cashCallService.list({ page, pageSize, searchTerm }),
    select: (result) => {
      if (statusFilter === 'all') return result;
      const filtered = result.data.filter((c) => c.status === statusFilter);
      return { ...result, data: filtered, total: filtered.length };
    },
    ...CACHE_TIMES.FINANCIAL,
  });

  const loadData = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.reinsurance.cashCalls.all });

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

  const columns: Column<CashCall>[] = [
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
      key: 'cashCallNumber',
      header: t('reinsurance.pages.cashCalls.cashCallNumber', 'Cash Call #'),
      width: '140px',
      sortable: true,
      render: (item) => (
        <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
          {item.cashCallNumber}
        </span>
      ),
    },
    {
      key: 'treaty',
      header: t('reinsurance.pages.cashCalls.treatyClaim', 'Treaty / Claim'),
      sortable: true,
      render: (item) => (
        <div className="flex items-start gap-3">
          <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg shrink-0">
            <FileText className="w-5 h-5 text-orange-600 dark:text-orange-400" />
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">
              {item.treatyName}
            </div>
            {item.claimNumber && (
              <div className="text-xs text-orange-600 dark:text-orange-400">
                {item.claimNumber}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'dates',
      header: t('reinsurance.pages.cashCalls.callDueDate', 'Call / Due Date'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <div className="text-sm">
            <div className="text-gray-900 dark:text-white">
              {new Date(item.callDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </div>
            <div className={`text-xs ${new Date(item.dueDate) < new Date() && item.status !== 'received' ? 'text-red-600 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'}`}>
              {t('reinsurance.common.due', 'Due')}: {new Date(item.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'callAmount',
      header: t('reinsurance.pages.cashCalls.called', 'Called'),
      render: (item) => (
        <span className="text-sm font-medium text-gray-900 dark:text-white">
          {formatCurrency(item.callAmount, item.currency)}
        </span>
      ),
    },
    {
      key: 'receivedAmount',
      header: t('reinsurance.pages.cashCalls.received', 'Received'),
      render: (item) => (
        <div className="text-sm">
          <div className="font-medium text-emerald-600 dark:text-emerald-400">
            {formatCurrency(item.receivedAmount, item.currency)}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {item.callAmount > 0 ? `${Math.round((item.receivedAmount / item.callAmount) * 100)}%` : '0%'}
          </div>
        </div>
      ),
    },
    {
      key: 'recipients',
      header: t('reinsurance.tables.headers.reinsurers', 'Reinsurers'),
      render: (item) => {
        const received = item.recipients.filter(r => r.status === 'received').length;
        return (
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-gray-400 dark:text-gray-500" />
            <div className="text-sm">
              <span className="font-medium text-gray-900 dark:text-white">{item.recipients.length}</span>
              {received > 0 && (
                <span className="text-emerald-600 dark:text-emerald-400 ml-1">
                  ({t('reinsurance.pages.cashCalls.rcvd', '{{count}} rcvd', { count: received })})
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: t('reinsurance.common.status', 'Status'),
      width: '140px',
      render: (item) => <RiStatusBadge status={item.status} />,
    },
  ];

  const renderExpandedContent = (item: CashCall) => (
    <tr className="bg-gray-50 dark:bg-slate-800/50">
      <td colSpan={9} className="px-6 py-4">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            <Phone className="w-4 h-4 text-orange-500" />
            {t('reinsurance.pages.cashCalls.reinsurerResponse', 'Reinsurer Response Status')}
          </div>
          {item.recipients.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-slate-600">
                    <th className="px-3 py-2 text-left text-gray-600 dark:text-gray-400">{t('reinsurance.tables.headers.reinsurer', 'Reinsurer')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.tables.headers.sharePercent', 'Share %')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.pages.cashCalls.called', 'Called')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.pages.cashCalls.received', 'Received')}</th>
                    <th className="px-3 py-2 text-center text-gray-600 dark:text-gray-400">{t('reinsurance.pages.cashCalls.receivedDate', 'Received Date')}</th>
                    <th className="px-3 py-2 text-center text-gray-600 dark:text-gray-400">{t('reinsurance.common.status', 'Status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {item.recipients.map((recipient) => (
                    <tr key={recipient.id} className="border-b border-gray-100 dark:border-slate-700">
                      <td className="px-3 py-2 font-medium text-gray-900 dark:text-white">{recipient.reinsurerName}</td>
                      <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">{recipient.sharePercentage}%</td>
                      <td className="px-3 py-2 text-right text-gray-900 dark:text-white">{formatCurrency(recipient.callAmount)}</td>
                      <td className="px-3 py-2 text-right text-emerald-600 dark:text-emerald-400">{formatCurrency(recipient.receivedAmount)}</td>
                      <td className="px-3 py-2 text-center text-gray-700 dark:text-gray-300">
                        {recipient.receivedDate
                          ? new Date(recipient.receivedDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
                          : '-'}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <RiStatusBadge status={recipient.status} size="sm" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">{t('reinsurance.common.noRecipients', 'No recipients')}</p>
          )}

          {item.remarks && (
            <div className="text-sm text-gray-600 dark:text-gray-400 bg-orange-50 dark:bg-orange-900/20 p-3 rounded-lg">
              <span className="font-medium">{t('reinsurance.common.remarks', 'Remarks')}: </span>
              {item.remarks}
            </div>
          )}
        </div>
      </td>
    </tr>
  );

  const filterOptions = [
    { label: t('reinsurance.filters.all', 'All'), value: 'all' },
    { label: t('reinsurance.filters.draft', 'Draft'), value: 'draft' },
    { label: t('reinsurance.filters.sent', 'Sent'), value: 'sent' },
    { label: t('reinsurance.filters.partial', 'Partial'), value: 'partially_received' },
    { label: t('reinsurance.filters.received', 'Received'), value: 'received' },
    { label: t('reinsurance.filters.cancelled', 'Cancelled'), value: 'cancelled' },
  ];

  const totalCalled = data.data.reduce((sum, c) => sum + c.callAmount, 0);
  const totalReceived = data.data.reduce((sum, c) => sum + c.receivedAmount, 0);
  const outstanding = totalCalled - totalReceived;
  const receivedCount = data.data.filter(c => c.status === 'received').length;

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.cashCalls.title', 'Cash Calls')}
        subtitle={t('reinsurance.pages.cashCalls.subtitle', 'Manage cash call notices to reinsurers')}
        icon={Phone}
        searchPlaceholder={t('reinsurance.pages.cashCalls.searchPlaceholder', 'Search cash calls...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => navigate('/reinsurance/accounting/cash-calls/new')}
        addLabel={t('reinsurance.pages.cashCalls.addNew', 'New Cash Call')}
        onRefresh={loadData}
        filterOptions={filterOptions}
        selectedFilter={statusFilter}
        onFilterChange={(val) => setStatusFilter(val as StatusFilter)}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-orange-50 dark:bg-orange-900/20 rounded-xl p-4 border border-orange-200 dark:border-orange-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-100 dark:bg-orange-900/50 rounded-lg">
              <IndianRupee className="w-5 h-5 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-orange-700 dark:text-orange-300">
                {formatCurrency(totalCalled)}
              </div>
              <div className="text-sm text-orange-600 dark:text-orange-400">{t('reinsurance.pages.cashCalls.totalCalled', 'Total Called')}</div>
            </div>
          </div>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
              <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                {formatCurrency(totalReceived)}
              </div>
              <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.pages.cashCalls.received', 'Received')}</div>
            </div>
          </div>
        </div>
        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 border border-amber-200 dark:border-amber-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/50 rounded-lg">
              <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">
                {formatCurrency(outstanding)}
              </div>
              <div className="text-sm text-amber-600 dark:text-amber-400">{t('reinsurance.common.outstanding', 'Outstanding')}</div>
            </div>
          </div>
        </div>
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
              <Phone className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">{receivedCount}/{data.total}</div>
              <div className="text-sm text-blue-600 dark:text-blue-400">{t('reinsurance.filters.completed', 'Completed')}</div>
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
          viewAction<CashCall>((item) => navigate(`/reinsurance/accounting/cash-calls/${item.id}`)),
          editAction<CashCall>((item) => navigate(`/reinsurance/accounting/cash-calls/${item.id}/edit`)),
        ]}
        expandedRows={expandedRows}
        renderExpandedContent={renderExpandedContent}
        onRowClick={(item) => navigate(`/reinsurance/accounting/cash-calls/${item.id}`)}
        emptyMessage={t('reinsurance.pages.cashCalls.noData', 'No cash calls found')}
      />
    </div>
  );
}

export default CashCallsPage;
