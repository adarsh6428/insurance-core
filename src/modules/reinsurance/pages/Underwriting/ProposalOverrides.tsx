/**
 * Proposal Overrides Page
 * Displays and manages proposal-level cession overrides
 */
import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { AlertTriangle, FileEdit, IndianRupee, ChevronDown, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  editAction,
  RiStatusBadge,
} from '../shared';
import type { Column } from '../shared';
import type { ProposalOverride, PaginatedResponse } from '@/types/reinsurance';
import { proposalOverrideService } from '@/services/reinsurance';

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

const getReasonLabel = (reason: string): string => {
  const labels: Record<string, string> = {
    high_risk: 'High Risk',
    large_si: 'Large SI',
    special_cover: 'Special Cover',
    manual: 'Manual',
    accumulation: 'Accumulation',
  };
  return labels[reason] || reason;
};

const getReasonColor = (reason: string): string => {
  const colors: Record<string, string> = {
    high_risk: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300',
    large_si: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
    special_cover: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300',
    manual: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
    accumulation: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300',
  };
  return colors[reason] || 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300';
};

export function ProposalOverrides() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [data, setData] = useState<PaginatedResponse<ProposalOverride>>({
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
      const result = await proposalOverrideService.list({
        page,
        pageSize,
        searchTerm,
      });

      // Apply status filter
      if (statusFilter !== 'all') {
        result.data = result.data.filter((p) => p.status === statusFilter);
        result.total = result.data.length;
      }

      setData(result);
    } catch (error) {
      console.error('Failed to load proposal overrides:', error);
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

  const columns: Column<ProposalOverride>[] = [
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
      key: 'overrideCode',
      header: t('reinsurance.pages.proposalOverrides.overrideCode', 'Override Code'),
      width: '140px',
      sortable: true,
      render: (item) => (
        <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
          {item.overrideCode}
        </span>
      ),
    },
    {
      key: 'proposal',
      header: t('reinsurance.pages.proposalOverrides.proposalInsured', 'Proposal / Insured'),
      sortable: true,
      render: (item) => (
        <div className="flex items-start gap-3">
          <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg shrink-0">
            <FileEdit className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">
              {item.proposalNumber}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {item.insuredName}
            </div>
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
      key: 'retention',
      header: t('reinsurance.pages.proposalOverrides.retentionChange', 'Retention Change'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <div className="text-sm">
            <div className="flex items-center gap-1 text-red-600 dark:text-red-400 line-through">
              {item.retentionBasis === 'percentage'
                ? `${item.originalRetention}%`
                : formatCurrency(item.originalRetention, item.currency)}
            </div>
            <div className="flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
              {item.retentionBasis === 'percentage'
                ? `${item.overrideRetention}%`
                : formatCurrency(item.overrideRetention, item.currency)}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'overrideReason',
      header: t('reinsurance.common.reason', 'Reason'),
      render: (item) => (
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${getReasonColor(item.overrideReason)}`}>
          {getReasonLabel(item.overrideReason)}
        </span>
      ),
    },
    {
      key: 'requestedDate',
      header: t('reinsurance.pages.proposalOverrides.requested', 'Requested'),
      render: (item) => (
        <div className="text-sm">
          <div className="text-gray-900 dark:text-white">
            {new Date(item.requestedDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            by {item.requestedBy}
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

  const renderExpandedContent = (item: ProposalOverride) => (
    <tr className="bg-gray-50 dark:bg-slate-800/50">
      <td colSpan={9} className="px-6 py-4">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            {t('reinsurance.pages.proposalOverrides.cessionDetails', 'Cession Details')}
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
                      <div className="text-gray-500 dark:text-gray-400">{t('reinsurance.pages.proposalOverrides.original', 'Original')}</div>
                      <div className="font-medium text-gray-900 dark:text-white">
                        {detail.originalCessionPercent}% / {formatCurrency(detail.originalCessionAmount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-500 dark:text-gray-400">{t('reinsurance.pages.proposalOverrides.override', 'Override')}</div>
                      <div className="font-medium text-emerald-600 dark:text-emerald-400">
                        {detail.overrideCessionPercent}% / {formatCurrency(detail.overrideCessionAmount)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">{t('reinsurance.pages.proposalOverrides.noCessionDetails', 'No cession details available')}</p>
          )}
          {item.reasonDescription && (
            <div className="text-sm text-gray-600 dark:text-gray-400 bg-amber-50 dark:bg-amber-900/20 p-3 rounded-lg">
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

  // Summary stats
  const pendingCount = data.data.filter(p => p.status === 'pending').length;
  const approvedCount = data.data.filter(p => p.status === 'approved').length;
  const totalSIOverride = data.data.reduce((sum, p) => sum + (p.originalRetention - p.overrideRetention), 0);

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.proposalOverrides.title', 'Proposal Overrides')}
        subtitle={t('reinsurance.pages.proposalOverrides.subtitle', 'Manage cession overrides for proposals before policy issuance')}
        icon={FileEdit}
        searchPlaceholder={t('reinsurance.pages.proposalOverrides.searchPlaceholder', 'Search overrides...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => navigate('/reinsurance/underwriting/proposal-override/new')}
        addLabel={t('reinsurance.pages.proposalOverrides.newOverride', 'New Override')}
        onRefresh={loadData}
        filterOptions={filterOptions}
        selectedFilter={statusFilter}
        onFilterChange={(val) => setStatusFilter(val as StatusFilter)}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 border border-amber-200 dark:border-amber-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/50 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">{pendingCount}</div>
              <div className="text-sm text-amber-600 dark:text-amber-400">{t('reinsurance.pages.proposalOverrides.pendingApproval', 'Pending Approval')}</div>
            </div>
          </div>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
              <FileEdit className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{approvedCount}</div>
              <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.status.approved', 'Approved')}</div>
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
                {formatCurrency(totalSIOverride)}
              </div>
              <div className="text-sm text-blue-600 dark:text-blue-400">{t('reinsurance.pages.proposalOverrides.retentionReduced', 'Retention Reduced')}</div>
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
          viewAction<ProposalOverride>((item) => navigate(`/reinsurance/underwriting/proposal-override/${item.id}`)),
          editAction<ProposalOverride>((item) => navigate(`/reinsurance/underwriting/proposal-override/${item.id}/edit`)),
        ]}
        expandedRows={expandedRows}
        renderExpandedContent={renderExpandedContent}
        emptyMessage={t('reinsurance.pages.proposalOverrides.noOverrides', 'No proposal overrides found')}
      />
    </div>
  );
}

export default ProposalOverrides;
