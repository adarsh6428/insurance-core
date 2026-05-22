/**
 * Statements of Account Page
 * Displays and manages SOA with reinsurers/brokers
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/context/LanguageContext';
import { FileSpreadsheet, Building2, Calendar, IndianRupee, ChevronDown, ChevronRight, ArrowUpDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  editAction,
  RiStatusBadge,
} from '../shared';
import type { Column } from '../shared';
import type { StatementOfAccount, PaginatedResponse } from '@/types/reinsurance';
import { statementOfAccountService } from '@/services/reinsurance';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';

type StatusFilter = 'all' | 'draft' | 'sent' | 'confirmed' | 'disputed';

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

const EMPTY_DATA: PaginatedResponse<StatementOfAccount> = {
  data: [],
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 0,
};

export function StatementsOfAccountPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const { data = EMPTY_DATA, isLoading } = useQuery({
    queryKey: queryKeys.reinsurance.statementsOfAccount.list({ page, pageSize, searchTerm }),
    queryFn: () => statementOfAccountService.list({ page, pageSize, searchTerm }),
    select: (result) => {
      if (statusFilter === 'all') return result;
      const filtered = result.data.filter((s) => s.status === statusFilter);
      return { ...result, data: filtered, total: filtered.length };
    },
    ...CACHE_TIMES.FINANCIAL,
  });

  const loadData = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.reinsurance.statementsOfAccount.all });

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

  const columns: Column<StatementOfAccount>[] = [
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
      key: 'statementNumber',
      header: t('reinsurance.pages.soa.statementNumber', 'Statement #'),
      width: '150px',
      sortable: true,
      render: (item) => (
        <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
          {item.statementNumber}
        </span>
      ),
    },
    {
      key: 'party',
      header: t('reinsurance.common.party', 'Party'),
      sortable: true,
      render: (item) => (
        <div className="flex items-start gap-3">
          <div className="p-2 bg-violet-100 dark:bg-violet-900/30 rounded-lg shrink-0">
            <Building2 className="w-5 h-5 text-violet-600 dark:text-violet-400" />
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">
              {item.partyName}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 capitalize">
              {item.partyType}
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
              {new Date(item.periodFrom).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
              {' - '}
              {new Date(item.periodTo).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {item.financialYear}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'openingBalance',
      header: t('reinsurance.pages.soa.opening', 'Opening'),
      render: (item) => (
        <span className="text-sm text-gray-900 dark:text-white">
          {formatCurrency(item.openingBalance, item.currency)}
        </span>
      ),
    },
    {
      key: 'transactions',
      header: t('reinsurance.pages.soa.debitsCredits', 'Debits / Credits'),
      render: (item) => (
        <div className="text-sm">
          <div className="text-red-600 dark:text-red-400">
            {t('reinsurance.pages.soa.dr', 'Dr')}: {formatCurrency(item.totalDebits, item.currency)}
          </div>
          <div className="text-emerald-600 dark:text-emerald-400">
            {t('reinsurance.pages.soa.cr', 'Cr')}: {formatCurrency(item.totalCredits, item.currency)}
          </div>
        </div>
      ),
    },
    {
      key: 'closingBalance',
      header: t('reinsurance.pages.soa.closing', 'Closing'),
      render: (item) => (
        <span className={`text-sm font-medium ${item.closingBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
          {formatCurrency(item.closingBalance, item.currency)}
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

  const renderExpandedContent = (item: StatementOfAccount) => (
    <tr className="bg-gray-50 dark:bg-slate-800/50">
      <td colSpan={9} className="px-6 py-4">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            <ArrowUpDown className="w-4 h-4 text-violet-500" />
            {t('reinsurance.pages.soa.transactionDetails', 'Transaction Details')} ({item.transactions.length})
          </div>
          {item.transactions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-slate-600">
                    <th className="px-3 py-2 text-left text-gray-600 dark:text-gray-400">{t('reinsurance.common.date', 'Date')}</th>
                    <th className="px-3 py-2 text-left text-gray-600 dark:text-gray-400">{t('reinsurance.common.type', 'Type')}</th>
                    <th className="px-3 py-2 text-left text-gray-600 dark:text-gray-400">{t('reinsurance.common.description', 'Description')}</th>
                    <th className="px-3 py-2 text-left text-gray-600 dark:text-gray-400">{t('reinsurance.common.reference', 'Reference')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.pages.soa.debit', 'Debit')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.pages.soa.credit', 'Credit')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.pages.soa.balance', 'Balance')}</th>
                  </tr>
                </thead>
                <tbody>
                  {item.transactions.map((txn) => (
                    <tr key={txn.id} className="border-b border-gray-100 dark:border-slate-700">
                      <td className="px-3 py-2 text-gray-700 dark:text-gray-300">
                        {new Date(txn.transactionDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                      </td>
                      <td className="px-3 py-2 text-gray-900 dark:text-white">{txn.transactionType}</td>
                      <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{txn.description}</td>
                      <td className="px-3 py-2 font-mono text-xs text-gray-500 dark:text-gray-400">
                        {txn.referenceNumber || '-'}
                      </td>
                      <td className="px-3 py-2 text-right text-red-600 dark:text-red-400">
                        {txn.debitAmount > 0 ? formatCurrency(txn.debitAmount) : '-'}
                      </td>
                      <td className="px-3 py-2 text-right text-emerald-600 dark:text-emerald-400">
                        {txn.creditAmount > 0 ? formatCurrency(txn.creditAmount) : '-'}
                      </td>
                      <td className={`px-3 py-2 text-right font-medium ${txn.balance >= 0 ? 'text-gray-900 dark:text-white' : 'text-red-600 dark:text-red-400'}`}>
                        {formatCurrency(txn.balance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">{t('reinsurance.pages.soa.noTransactions', 'No transactions')}</p>
          )}
        </div>
      </td>
    </tr>
  );

  const filterOptions = [
    { label: t('reinsurance.filters.all', 'All'), value: 'all' },
    { label: t('reinsurance.filters.draft', 'Draft'), value: 'draft' },
    { label: t('reinsurance.filters.sent', 'Sent'), value: 'sent' },
    { label: t('reinsurance.filters.confirmed', 'Confirmed'), value: 'confirmed' },
    { label: t('reinsurance.filters.disputed', 'Disputed'), value: 'disputed' },
  ];

  const totalDebits = data.data.reduce((sum, s) => sum + s.totalDebits, 0);
  const totalCredits = data.data.reduce((sum, s) => sum + s.totalCredits, 0);
  const netBalance = data.data.reduce((sum, s) => sum + s.closingBalance, 0);

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.soa.title', 'Statements of Account')}
        subtitle={t('reinsurance.pages.soa.subtitle', 'Manage SOA reconciliation with reinsurers and brokers')}
        icon={FileSpreadsheet}
        searchPlaceholder={t('reinsurance.pages.soa.searchPlaceholder', 'Search statements...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => navigate('/reinsurance/accounting/soa/new')}
        addLabel={t('reinsurance.pages.soa.addNew', 'New SOA')}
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
              <FileSpreadsheet className="w-5 h-5 text-slate-600 dark:text-slate-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-700 dark:text-slate-300">{data.total}</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">{t('reinsurance.pages.soa.totalStatements', 'Total Statements')}</div>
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
                {formatCurrency(totalDebits)}
              </div>
              <div className="text-sm text-red-600 dark:text-red-400">{t('reinsurance.pages.soa.totalDebits', 'Total Debits')}</div>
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
                {formatCurrency(totalCredits)}
              </div>
              <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.pages.soa.totalCredits', 'Total Credits')}</div>
            </div>
          </div>
        </div>
        <div className={`rounded-xl p-4 border ${
          netBalance >= 0
            ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
            : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              netBalance >= 0
                ? 'bg-blue-100 dark:bg-blue-900/50'
                : 'bg-amber-100 dark:bg-amber-900/50'
            }`}>
              <IndianRupee className={`w-5 h-5 ${
                netBalance >= 0
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`} />
            </div>
            <div>
              <div className={`text-2xl font-bold ${
                netBalance >= 0
                  ? 'text-blue-700 dark:text-blue-300'
                  : 'text-amber-700 dark:text-amber-300'
              }`}>
                {formatCurrency(Math.abs(netBalance))}
              </div>
              <div className={`text-sm ${
                netBalance >= 0
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}>
                {netBalance >= 0 ? t('reinsurance.pages.soa.netReceivable', 'Net Receivable') : t('reinsurance.pages.soa.netPayable', 'Net Payable')}
              </div>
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
          viewAction<StatementOfAccount>((item) => navigate(`/reinsurance/accounting/soa/${item.id}`)),
          editAction<StatementOfAccount>((item) => navigate(`/reinsurance/accounting/soa/${item.id}/edit`)),
        ]}
        expandedRows={expandedRows}
        renderExpandedContent={renderExpandedContent}
        onRowClick={(item) => navigate(`/reinsurance/accounting/soa/${item.id}`)}
        emptyMessage={t('reinsurance.pages.soa.noData', 'No statements of account found')}
      />
    </div>
  );
}

export default StatementsOfAccountPage;
