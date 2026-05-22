/**
 * Portfolio Transfers Page
 * Displays and manages portfolio transfers between treaties
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/context/LanguageContext';
import { ArrowRightLeft, FileText, Calendar, IndianRupee, ArrowRight, ChevronDown, ChevronRight, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  editAction,
  RiStatusBadge,
} from '../shared';
import type { Column } from '../shared';
import type { PortfolioTransfer, PaginatedResponse } from '@/types/reinsurance';
import { portfolioTransferService } from '@/services/reinsurance';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';

type StatusFilter = 'all' | 'draft' | 'pending' | 'completed' | 'cancelled';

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

const getTransferTypeLabel = (type: string): string => {
  const labels: Record<string, string> = {
    treaty_cancellation: 'Treaty Cancellation',
    treaty_inception: 'Treaty Inception',
    share_change: 'Share Change',
    withdrawal: 'Withdrawal',
    assumption: 'Assumption',
  };
  return labels[type] || type;
};

const EMPTY_DATA: PaginatedResponse<PortfolioTransfer> = {
  data: [],
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 0,
};

export function PortfolioTransfersPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const { data = EMPTY_DATA, isLoading } = useQuery({
    queryKey: queryKeys.reinsurance.portfolioTransfers.list({ page, pageSize, searchTerm }),
    queryFn: () => portfolioTransferService.list({ page, pageSize, searchTerm }),
    select: (result) => {
      if (statusFilter === 'all') return result;
      const filtered = result.data.filter((p) => p.status === statusFilter);
      return { ...result, data: filtered, total: filtered.length };
    },
    ...CACHE_TIMES.FINANCIAL,
  });

  const loadData = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.reinsurance.portfolioTransfers.all });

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

  const columns: Column<PortfolioTransfer>[] = [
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
      key: 'transferNumber',
      header: t('reinsurance.pages.portfolioTransfers.transferNumber', 'Transfer #'),
      width: '140px',
      sortable: true,
      render: (item) => (
        <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
          {item.transferNumber}
        </span>
      ),
    },
    {
      key: 'transferType',
      header: t('reinsurance.common.type', 'Type'),
      render: (item) => (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300">
          {getTransferTypeLabel(item.transferType)}
        </span>
      ),
    },
    {
      key: 'treaties',
      header: t('reinsurance.pages.portfolioTransfers.transferFlow', 'Transfer Flow'),
      render: (item) => (
        <div className="flex items-center gap-2 text-sm">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg shrink-0">
              <FileText className="w-4 h-4 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <div className="font-medium text-gray-900 dark:text-white text-xs">
                {item.outgoingTreatyName || 'N/A'}
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 dark:text-gray-500 shrink-0" />
          <div className="flex items-start gap-3">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg shrink-0">
              <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <div className="font-medium text-gray-900 dark:text-white text-xs">
                {item.incomingTreatyName || 'N/A'}
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'effectiveDate',
      header: t('reinsurance.common.effective', 'Effective'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <span className="text-sm text-gray-900 dark:text-white">
            {new Date(item.effectiveDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
          </span>
        </div>
      ),
    },
    {
      key: 'totalTransferAmount',
      header: t('reinsurance.pages.portfolioTransfers.transferAmount', 'Transfer Amount'),
      render: (item) => (
        <span className="text-sm font-medium text-gray-900 dark:text-white">
          {formatCurrency(item.totalTransferAmount, item.currency)}
        </span>
      ),
    },
    {
      key: 'reinsurers',
      header: t('reinsurance.tables.headers.reinsurers', 'Reinsurers'),
      width: '100px',
      render: (item) => (
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <span className="text-sm text-gray-900 dark:text-white">
            {item.transferDetails.length}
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

  const renderExpandedContent = (item: PortfolioTransfer) => (
    <tr className="bg-gray-50 dark:bg-slate-800/50">
      <td colSpan={9} className="px-6 py-4">
        <div className="space-y-4">
          {/* Reserve Breakdown */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-700 p-3 rounded-lg border border-gray-200 dark:border-slate-600">
              <div className="text-xs text-gray-500 dark:text-gray-400">{t('reinsurance.pages.portfolioTransfers.upr', 'UPR')}</div>
              <div className="font-medium text-gray-900 dark:text-white">
                {formatCurrency(item.unearnedPremiumReserve)}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-700 p-3 rounded-lg border border-gray-200 dark:border-slate-600">
              <div className="text-xs text-gray-500 dark:text-gray-400">{t('reinsurance.pages.portfolioTransfers.osLossReserve', 'O/S Loss Reserve')}</div>
              <div className="font-medium text-gray-900 dark:text-white">
                {formatCurrency(item.outstandingLossReserve)}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-700 p-3 rounded-lg border border-gray-200 dark:border-slate-600">
              <div className="text-xs text-gray-500 dark:text-gray-400">{t('reinsurance.pages.portfolioTransfers.ibnr', 'IBNR')}</div>
              <div className="font-medium text-gray-900 dark:text-white">
                {formatCurrency(item.ibnrReserve)}
              </div>
            </div>
          </div>

          {/* Reinsurer Details */}
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            <ArrowRightLeft className="w-4 h-4 text-cyan-500" />
            {t('reinsurance.pages.portfolioTransfers.reinsurerTransferDetails', 'Reinsurer Transfer Details')}
          </div>
          {item.transferDetails.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-slate-600">
                    <th className="px-3 py-2 text-left text-gray-600 dark:text-gray-400">{t('reinsurance.tables.headers.reinsurer', 'Reinsurer')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.tables.headers.sharePercent', 'Share %')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.pages.portfolioTransfers.upr', 'UPR')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.pages.portfolioTransfers.osLoss', 'O/S Loss')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.pages.portfolioTransfers.ibnr', 'IBNR')}</th>
                    <th className="px-3 py-2 text-right text-gray-600 dark:text-gray-400">{t('reinsurance.common.total', 'Total')}</th>
                  </tr>
                </thead>
                <tbody>
                  {item.transferDetails.map((detail) => (
                    <tr key={detail.id} className="border-b border-gray-100 dark:border-slate-700">
                      <td className="px-3 py-2 font-medium text-gray-900 dark:text-white">{detail.reinsurerName}</td>
                      <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">{detail.sharePercentage}%</td>
                      <td className="px-3 py-2 text-right text-gray-900 dark:text-white">{formatCurrency(detail.unearnedPremiumReserve)}</td>
                      <td className="px-3 py-2 text-right text-gray-900 dark:text-white">{formatCurrency(detail.outstandingLossReserve)}</td>
                      <td className="px-3 py-2 text-right text-gray-900 dark:text-white">{formatCurrency(detail.ibnrReserve)}</td>
                      <td className="px-3 py-2 text-right font-medium text-cyan-600 dark:text-cyan-400">{formatCurrency(detail.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">{t('reinsurance.pages.portfolioTransfers.noTransferDetails', 'No transfer details')}</p>
          )}

          {item.remarks && (
            <div className="text-sm text-gray-600 dark:text-gray-400 bg-cyan-50 dark:bg-cyan-900/20 p-3 rounded-lg">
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
    { label: t('reinsurance.filters.pending', 'Pending'), value: 'pending' },
    { label: t('reinsurance.filters.completed', 'Completed'), value: 'completed' },
    { label: t('reinsurance.filters.cancelled', 'Cancelled'), value: 'cancelled' },
  ];

  const totalUPR = data.data.reduce((sum, p) => sum + p.unearnedPremiumReserve, 0);
  const totalOSL = data.data.reduce((sum, p) => sum + p.outstandingLossReserve, 0);
  const totalIBNR = data.data.reduce((sum, p) => sum + p.ibnrReserve, 0);
  const totalTransfer = data.data.reduce((sum, p) => sum + p.totalTransferAmount, 0);

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.portfolioTransfers.title', 'Portfolio Transfers')}
        subtitle={t('reinsurance.pages.portfolioTransfers.subtitle', 'Manage portfolio transfers between treaties')}
        icon={ArrowRightLeft}
        searchPlaceholder={t('reinsurance.pages.portfolioTransfers.searchPlaceholder', 'Search transfers...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => navigate('/reinsurance/accounting/portfolio-transfers/new')}
        addLabel={t('reinsurance.pages.portfolioTransfers.addNew', 'New Transfer')}
        onRefresh={loadData}
        filterOptions={filterOptions}
        selectedFilter={statusFilter}
        onFilterChange={(val) => setStatusFilter(val as StatusFilter)}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
              <IndianRupee className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                {formatCurrency(totalUPR)}
              </div>
              <div className="text-sm text-blue-600 dark:text-blue-400">{t('reinsurance.pages.portfolioTransfers.uprTransfer', 'UPR Transfer')}</div>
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
                {formatCurrency(totalOSL)}
              </div>
              <div className="text-sm text-amber-600 dark:text-amber-400">{t('reinsurance.pages.portfolioTransfers.osLoss', 'O/S Loss')}</div>
            </div>
          </div>
        </div>
        <div className="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-4 border border-purple-200 dark:border-purple-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/50 rounded-lg">
              <IndianRupee className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-purple-700 dark:text-purple-300">
                {formatCurrency(totalIBNR)}
              </div>
              <div className="text-sm text-purple-600 dark:text-purple-400">{t('reinsurance.pages.portfolioTransfers.ibnr', 'IBNR')}</div>
            </div>
          </div>
        </div>
        <div className="bg-cyan-50 dark:bg-cyan-900/20 rounded-xl p-4 border border-cyan-200 dark:border-cyan-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-100 dark:bg-cyan-900/50 rounded-lg">
              <ArrowRightLeft className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-cyan-700 dark:text-cyan-300">
                {formatCurrency(totalTransfer)}
              </div>
              <div className="text-sm text-cyan-600 dark:text-cyan-400">{t('reinsurance.pages.portfolioTransfers.totalTransfer', 'Total Transfer')}</div>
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
          viewAction<PortfolioTransfer>((item) => navigate(`/reinsurance/accounting/portfolio-transfers/${item.id}`)),
          editAction<PortfolioTransfer>((item) => navigate(`/reinsurance/accounting/portfolio-transfers/${item.id}/edit`)),
        ]}
        expandedRows={expandedRows}
        renderExpandedContent={renderExpandedContent}
        onRowClick={(item) => navigate(`/reinsurance/accounting/portfolio-transfers/${item.id}`)}
        emptyMessage={t('reinsurance.pages.portfolioTransfers.noData', 'No portfolio transfers found')}
      />
    </div>
  );
}

export default PortfolioTransfersPage;
