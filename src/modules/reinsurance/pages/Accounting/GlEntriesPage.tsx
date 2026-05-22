/**
 * GL Entries Page
 * Displays and manages reinsurance GL/Journal entries
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/context/LanguageContext';
import { BookOpen, FileText, Calendar, IndianRupee, ChevronDown, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  RiStatusBadge,
} from '../shared';
import type { Column } from '../shared';
import type { GlEntry, PaginatedResponse } from '@/types/reinsurance';
import { glEntryService } from '@/services/reinsurance';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';

type StatusFilter = 'all' | 'draft' | 'posted' | 'reversed';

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

const getVoucherTypeLabel = (type: string): { label: string; labelKey: string; color: string } => {
  const types: Record<string, { label: string; labelKey: string; color: string }> = {
    JV: { label: 'Journal Voucher', labelKey: 'reinsuranceAccounting.voucherType.journalVoucher', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' },
    PV: { label: 'Payment Voucher', labelKey: 'reinsuranceAccounting.voucherType.paymentVoucher', color: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300' },
    RV: { label: 'Receipt Voucher', labelKey: 'reinsuranceAccounting.voucherType.receiptVoucher', color: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' },
    CV: { label: 'Contra Voucher', labelKey: 'reinsuranceAccounting.voucherType.contraVoucher', color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300' },
  };
  return types[type] || { label: type, labelKey: '', color: 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300' };
};

const EMPTY_DATA: PaginatedResponse<GlEntry> = {
  data: [],
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 0,
};

export function GlEntriesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const { data = EMPTY_DATA, isLoading } = useQuery({
    queryKey: queryKeys.reinsurance.glEntries.list({ page, pageSize, searchTerm }),
    queryFn: () => glEntryService.list({ page, pageSize, searchTerm }),
    select: (result) => {
      if (statusFilter === 'all') return result;
      const filtered = result.data.filter((g) => g.status === statusFilter);
      return { ...result, data: filtered, total: filtered.length };
    },
    ...CACHE_TIMES.FINANCIAL,
  });

  const loadData = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.reinsurance.glEntries.all });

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

  const columns: Column<GlEntry>[] = [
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
      key: 'voucherNumber',
      header: t('reinsurance.pages.glEntries.voucherNumber', 'Voucher #'),
      width: '150px',
      sortable: true,
      render: (item) => (
        <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
          {item.voucherNumber}
        </span>
      ),
    },
    {
      key: 'voucherType',
      header: t('reinsurance.common.type', 'Type'),
      width: '140px',
      render: (item) => {
        const typeInfo = getVoucherTypeLabel(item.voucherType);
        return (
          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${typeInfo.color}`}>
            {t(typeInfo.labelKey, typeInfo.label)}
          </span>
        );
      },
    },
    {
      key: 'voucherDate',
      header: t('reinsurance.common.date', 'Date'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <span className="text-sm text-gray-900 dark:text-white">
            {new Date(item.voucherDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
          </span>
        </div>
      ),
    },
    {
      key: 'description',
      header: t('reinsurance.common.description', 'Description'),
      render: (item) => (
        <div>
          <div className="text-sm text-gray-900 dark:text-white line-clamp-1">
            {item.description}
          </div>
          {item.treatyName && (
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {item.treatyName}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'totalDebit',
      header: t('reinsurance.pages.glEntries.debit', 'Debit'),
      render: (item) => (
        <span className="text-sm font-medium text-gray-900 dark:text-white">
          {formatCurrency(item.totalDebit)}
        </span>
      ),
    },
    {
      key: 'totalCredit',
      header: t('reinsurance.pages.glEntries.credit', 'Credit'),
      render: (item) => (
        <span className="text-sm font-medium text-gray-900 dark:text-white">
          {formatCurrency(item.totalCredit)}
        </span>
      ),
    },
    {
      key: 'lines',
      header: t('reinsurance.pages.glEntries.lines', 'Lines'),
      width: '80px',
      render: (item) => (
        <span className="text-sm text-gray-700 dark:text-gray-300">
          {item.lineItems.length}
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

  const renderExpandedContent = (item: GlEntry) => (
    <tr className="bg-gray-50 dark:bg-slate-800/50">
      <td colSpan={10} className="px-6 py-4">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            <BookOpen className="w-4 h-4 text-blue-500" />
            {t('reinsurance.pages.glEntries.lineItems', 'Line Items')}
          </div>
          {item.lineItems.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-slate-600">
                    <th className="px-3 py-2 text-left text-gray-600 dark:text-gray-400">#</th>
                    <th className="px-3 py-2 text-left text-gray-600 dark:text-gray-400">{t('reinsurance.pages.glEntries.account', 'Account')}</th>
                    <th className="px-3 py-2 text-left text-gray-600 dark:text-gray-400">{t('reinsurance.pages.glEntries.narration', 'Narration')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.pages.glEntries.debit', 'Debit')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.pages.glEntries.credit', 'Credit')}</th>
                  </tr>
                </thead>
                <tbody>
                  {item.lineItems.map((line) => (
                    <tr key={line.id} className="border-b border-gray-100 dark:border-slate-700">
                      <td className="px-3 py-2 text-gray-500 dark:text-gray-400">{line.lineNumber}</td>
                      <td className="px-3 py-2">
                        <div className="font-medium text-gray-900 dark:text-white">{line.accountCode}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{line.accountName}</div>
                      </td>
                      <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{line.narration || '-'}</td>
                      <td className="px-3 py-2 text-right font-medium text-gray-900 dark:text-white">
                        {line.debitAmount > 0 ? formatCurrency(line.debitAmount) : '-'}
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-gray-900 dark:text-white">
                        {line.creditAmount > 0 ? formatCurrency(line.creditAmount) : '-'}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-gray-100 dark:bg-slate-700 font-medium">
                    <td colSpan={3} className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">{t('reinsurance.common.total', 'Total')}</td>
                    <td className="px-3 py-2 text-right text-gray-900 dark:text-white">{formatCurrency(item.totalDebit)}</td>
                    <td className="px-3 py-2 text-right text-gray-900 dark:text-white">{formatCurrency(item.totalCredit)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">{t('reinsurance.pages.glEntries.noLineItems', 'No line items')}</p>
          )}
        </div>
      </td>
    </tr>
  );

  const filterOptions = [
    { label: t('reinsurance.filters.all', 'All'), value: 'all' },
    { label: t('reinsurance.filters.draft', 'Draft'), value: 'draft' },
    { label: t('reinsurance.filters.posted', 'Posted'), value: 'posted' },
    { label: t('reinsurance.filters.reversed', 'Reversed'), value: 'reversed' },
  ];

  const postedCount = data.data.filter(g => g.status === 'posted').length;
  const draftCount = data.data.filter(g => g.status === 'draft').length;
  const totalDebit = data.data.reduce((sum, g) => sum + g.totalDebit, 0);

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.glEntries.title', 'GL Entries')}
        subtitle={t('reinsurance.pages.glEntries.subtitle', 'Manage reinsurance journal vouchers and ledger entries')}
        icon={BookOpen}
        searchPlaceholder={t('reinsurance.pages.glEntries.searchPlaceholder', 'Search entries...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => navigate('/reinsurance/accounting/gl-entries/new')}
        addLabel={t('reinsurance.pages.glEntries.addNew', 'New Entry')}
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
              <div className="text-sm text-slate-600 dark:text-slate-400">{t('reinsurance.pages.glEntries.totalEntries', 'Total Entries')}</div>
            </div>
          </div>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
              <BookOpen className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{postedCount}</div>
              <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.filters.posted', 'Posted')}</div>
            </div>
          </div>
        </div>
        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 border border-amber-200 dark:border-amber-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/50 rounded-lg">
              <FileText className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">{draftCount}</div>
              <div className="text-sm text-amber-600 dark:text-amber-400">{t('reinsurance.filters.draft', 'Draft')}</div>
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
                {formatCurrency(totalDebit)}
              </div>
              <div className="text-sm text-blue-600 dark:text-blue-400">{t('reinsurance.pages.glEntries.totalValue', 'Total Value')}</div>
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
          viewAction<GlEntry>((item) => navigate(`/reinsurance/accounting/gl-entries/${item.id}`)),
        ]}
        expandedRows={expandedRows}
        renderExpandedContent={renderExpandedContent}
        onRowClick={(item) => navigate(`/reinsurance/accounting/gl-entries/${item.id}`)}
        emptyMessage={t('reinsurance.pages.glEntries.noData', 'No GL entries found')}
      />
    </div>
  );
}

export default GlEntriesPage;
