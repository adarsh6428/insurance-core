/**
 * Alter Cessions Page
 * Displays and manages cession alterations for issued policies
 */
import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { RefreshCcw, FileText, Calendar, ChevronDown, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  editAction,
  RiStatusBadge,
} from '../shared';
import type { Column } from '../shared';
import type { AlterCession, PaginatedResponse } from '@/types/reinsurance';
import { alterCessionService } from '@/services/reinsurance';

type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected';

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

export function AlterCessions() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [data, setData] = useState<PaginatedResponse<AlterCession>>({
    data: [],
    total: 0,
    page: 1,
    pageSize: 10,
    totalPages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await alterCessionService.list({
        page,
        pageSize,
        searchTerm,
      });

      if (statusFilter !== 'all') {
        result.data = result.data.filter((a) => a.status === statusFilter);
        result.total = result.data.length;
      }

      setData(result);
    } catch (error) {
      console.error('Failed to load alter cessions:', error);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, searchTerm, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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

  const columns: Column<AlterCession>[] = [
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
      key: 'alterCode',
      header: t('reinsurance.pages.alterCessions.alterCode', 'Alter Code'),
      width: '140px',
      sortable: true,
      render: (item) => (
        <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
          {item.alterCode}
        </span>
      ),
    },
    {
      key: 'policy',
      header: t('reinsurance.pages.alterCessions.policyInsured', 'Policy / Insured'),
      sortable: true,
      render: (item) => (
        <div className="flex items-start gap-3">
          <div className="p-2 bg-cyan-100 dark:bg-cyan-900/30 rounded-lg shrink-0">
            <FileText className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">
              {item.policyNumber}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {item.insuredName}
            </div>
            {item.endorsementNumber && (
              <div className="text-xs text-cyan-600 dark:text-cyan-400">
                {t('reinsurance.pages.alterCessions.end', 'End')}: {item.endorsementNumber}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'product',
      header: t('reinsurance.common.product', 'Product'),
      render: (item) => (
        <div>
          <div className="text-sm font-medium text-gray-900 dark:text-white">
            {item.productName}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {item.departmentName}
          </div>
        </div>
      ),
    },
    {
      key: 'siChange',
      header: t('reinsurance.pages.alterCessions.siChange', 'SI Change'),
      render: (item) => (
        <div className="text-sm">
          <div className="text-gray-500 dark:text-gray-400">
            {formatCurrency(item.previousSumInsured, item.currency)}
          </div>
          <div className="font-medium text-gray-900 dark:text-white flex items-center gap-1">
            → {formatCurrency(item.sumInsured, item.currency)}
          </div>
        </div>
      ),
    },
    {
      key: 'retentionChange',
      header: t('reinsurance.common.retention', 'Retention'),
      render: (item) => (
        <div className="text-sm">
          <div className="text-red-600 dark:text-red-400 line-through">
            {formatCurrency(item.previousRetention, item.currency)}
          </div>
          <div className="font-medium text-emerald-600 dark:text-emerald-400">
            {formatCurrency(item.newRetention, item.currency)}
          </div>
        </div>
      ),
    },
    {
      key: 'effectiveFrom',
      header: t('reinsurance.common.effectiveFrom', 'Effective From'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <span className="text-sm text-gray-900 dark:text-white">
            {new Date(item.effectiveFrom).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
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

  const renderExpandedContent = (item: AlterCession) => (
    <tr className="bg-gray-50 dark:bg-slate-800/50">
      <td colSpan={9} className="px-6 py-4">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            <RefreshCcw className="w-4 h-4 text-cyan-500" />
            {t('reinsurance.pages.alterCessions.cessionChanges', 'Cession Changes')}
          </div>
          {item.cessionDetails.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {item.cessionDetails.map((detail) => (
                <div
                  key={detail.id}
                  className="p-4 bg-white dark:bg-slate-700 rounded-lg border border-gray-200 dark:border-slate-600"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-medium text-gray-900 dark:text-white">
                      {detail.treatyName}
                    </span>
                    <span className="text-xs font-mono bg-gray-100 dark:bg-slate-600 px-2 py-1 rounded">
                      {detail.treatyCode}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="text-gray-500 dark:text-gray-400">{t('reinsurance.common.previous', 'Previous')}</div>
                      <div className="font-medium text-gray-900 dark:text-white">
                        {detail.previousCessionPercent}% / {formatCurrency(detail.previousCessionAmount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-500 dark:text-gray-400">{t('reinsurance.common.new', 'New')}</div>
                      <div className="font-medium text-emerald-600 dark:text-emerald-400">
                        {detail.newCessionPercent}% / {formatCurrency(detail.newCessionAmount)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">{t('reinsurance.pages.alterCessions.noCessionDetails', 'No cession details available')}</p>
          )}
          {item.reasonDescription && (
            <div className="text-sm text-gray-600 dark:text-gray-400 bg-cyan-50 dark:bg-cyan-900/20 p-3 rounded-lg">
              <span className="font-medium">{t('reinsurance.common.reason', 'Reason')}: </span>
              {item.reasonDescription}
            </div>
          )}
        </div>
      </td>
    </tr>
  );

  const filterOptions = [
    { label: t('reinsurance.filters.all', 'All'), value: 'all' },
    { label: t('reinsurance.status.pending', 'Pending'), value: 'pending' },
    { label: t('reinsurance.status.approved', 'Approved'), value: 'approved' },
    { label: t('reinsurance.status.rejected', 'Rejected'), value: 'rejected' },
  ];

  const pendingCount = data.data.filter(a => a.status === 'pending').length;
  const approvedCount = data.data.filter(a => a.status === 'approved').length;

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.alterCessions.title', 'Alter Cessions')}
        subtitle={t('reinsurance.pages.alterCessions.subtitle', 'Manage cession alterations for issued policies')}
        icon={RefreshCcw}
        searchPlaceholder={t('reinsurance.pages.alterCessions.searchPlaceholder', 'Search alter cessions...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => navigate('/reinsurance/underwriting/alter-cession/new')}
        addLabel={t('reinsurance.pages.alterCessions.newAlteration', 'New Alteration')}
        onRefresh={loadData}
        filterOptions={filterOptions}
        selectedFilter={statusFilter}
        onFilterChange={(val) => setStatusFilter(val as StatusFilter)}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-lg">
              <RefreshCcw className="w-5 h-5 text-slate-600 dark:text-slate-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-700 dark:text-slate-300">{data.total}</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">{t('reinsurance.pages.alterCessions.totalAlterations', 'Total Alterations')}</div>
            </div>
          </div>
        </div>
        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 border border-amber-200 dark:border-amber-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/50 rounded-lg">
              <RefreshCcw className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">{pendingCount}</div>
              <div className="text-sm text-amber-600 dark:text-amber-400">{t('reinsurance.pages.alterCessions.pendingApproval', 'Pending Approval')}</div>
            </div>
          </div>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
              <RefreshCcw className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{approvedCount}</div>
              <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.status.approved', 'Approved')}</div>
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
          viewAction<AlterCession>((item) => navigate(`/reinsurance/underwriting/alter-cession/${item.id}`)),
          editAction<AlterCession>((item) => navigate(`/reinsurance/underwriting/alter-cession/${item.id}/edit`)),
        ]}
        expandedRows={expandedRows}
        renderExpandedContent={renderExpandedContent}
        emptyMessage={t('reinsurance.pages.alterCessions.noAlterCessions', 'No alter cessions found')}
      />
    </div>
  );
}

export default AlterCessions;
