/**
 * Reinsurance Grading Master Page
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/context/LanguageContext';
import { BarChart3, Package, FolderTree, ChevronDown, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  editAction,
  deleteAction,
} from '../shared';
import type { Column } from '../shared';
import type { Grading, PaginatedResponse } from '@/types/reinsurance';
import { gradingService } from '@/services/reinsurance';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';

const getRiskLevelColor = (level: string) => {
  const colors: Record<string, string> = {
    low: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300',
    medium: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
    high: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300',
    very_high: 'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300',
  };
  return colors[level] || colors.medium;
};

const EMPTY_DATA: PaginatedResponse<Grading> = {
  data: [],
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 0,
};

export function GradingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const { data = EMPTY_DATA, isLoading, refetch } = useQuery({
    queryKey: queryKeys.reinsurance.gradings.list({ page, pageSize, searchTerm }),
    queryFn: () => gradingService.list({ page, pageSize, searchTerm }),
    ...CACHE_TIMES.STATIC,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.reinsurance.gradings.all });

  const toggleRow = (id: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedRows(newExpanded);
  };

  const formatDate = (date?: string) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const columns: Column<Grading>[] = [
    {
      key: 'expand',
      header: '' as string,
      width: '40px',
      render: (item) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleRow(item.id);
          }}
          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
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
      key: 'productName',
      header: t('reinsurance.tables.headers.product', 'Product'),
      sortable: true,
      render: (item) => (
        <div className="flex items-start gap-3">
          <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg shrink-0">
            <BarChart3 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">
              {item.productName}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-0.5">
              <Package className="w-3 h-3" />
              {t('reinsurance.pages.grading.gradesDefined', '{{count}} grades defined', { count: item.grades.length })}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'departmentName',
      header: t('reinsurance.tables.headers.department', 'Department'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <FolderTree className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <span className="text-gray-700 dark:text-gray-300">{item.departmentName}</span>
        </div>
      ),
    },
    {
      key: 'effectiveFrom',
      header: t('reinsurance.tables.headers.effectivePeriod', 'Effective Period'),
      render: (item) => (
        <div className="text-sm text-gray-600 dark:text-gray-400">
          {formatDate(item.effectiveFrom)} - {item.effectiveTo ? formatDate(item.effectiveTo) : t('reinsurance.common.ongoing', 'Ongoing')}
        </div>
      ),
    },
    {
      key: 'grades',
      header: t('reinsurance.pages.grading.gradeSummary', 'Grade Summary'),
      render: (item) => (
        <div className="flex flex-wrap gap-1">
          {item.grades.slice(0, 4).map((grade) => (
            <span
              key={grade.code}
              className={`px-2 py-0.5 text-xs font-bold rounded ${getRiskLevelColor(grade.riskLevel)}`}
            >
              {grade.code}
            </span>
          ))}
          {item.grades.length > 4 && (
            <span className="px-2 py-0.5 text-xs text-gray-500">
              {t('reinsurance.common.plusMore', '+{{count}} more', { count: item.grades.length - 4 })}
            </span>
          )}
        </div>
      ),
    },
  ];

  const renderExpandedContent = (item: Grading) => (
    <tr className="bg-gray-50 dark:bg-gray-800/50">
      <td colSpan={6} className="px-6 py-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {item.grades.map((grade) => (
            <div
              key={grade.code}
              className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <span className={`px-3 py-1 text-sm font-bold rounded ${getRiskLevelColor(grade.riskLevel)}`}>
                  {t('reinsurance.pages.grading.grade', 'Grade')} {grade.code}
                </span>
                {grade.isConfirmed ? (
                  <span className="text-xs text-emerald-600 dark:text-emerald-400">{t('reinsurance.common.confirmed', 'Confirmed')}</span>
                ) : (
                  <span className="text-xs text-amber-600 dark:text-amber-400">{t('common.pending', 'Pending')}</span>
                )}
              </div>
              <div className="space-y-2">
                <div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{t('reinsurance.common.name', 'Name')}</div>
                  <div className="text-sm font-medium text-gray-900 dark:text-white">{grade.name}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{t('reinsurance.pages.grading.retention', 'Retention')}</div>
                  <div className="text-lg font-bold text-primary-600 dark:text-primary-400">
                    {grade.retentionPercentage}%
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{t('reinsurance.pages.grading.riskLevel', 'Risk Level')}</div>
                  <div className="text-sm text-gray-700 dark:text-gray-300 capitalize">
                    {grade.riskLevel.replace('_', ' ')}
                  </div>
                </div>
                {grade.description && (
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{t('reinsurance.common.description', 'Description')}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">{grade.description}</div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </td>
    </tr>
  );

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.grading.title', 'Grading')}
        subtitle={t('reinsurance.pages.grading.subtitle', 'Manage retention grades and risk levels')}
        icon={BarChart3}
        searchPlaceholder={t('reinsurance.pages.grading.searchPlaceholder', 'Search grading...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => navigate('/reinsurance/masters/grading/new')}
        addLabel={t('reinsurance.pages.grading.addNew', 'Add Grading')}
        onRefresh={refetch}
      />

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
          viewAction<Grading>((item) => navigate(`/reinsurance/masters/grading/${item.id}`)),
          editAction<Grading>((item) => navigate(`/reinsurance/masters/grading/${item.id}/edit`)),
          deleteAction<Grading>((item) => {
            if (confirm(t('reinsurance.pages.grading.confirmDelete', 'Are you sure you want to delete grading for {{name}}?', { name: item.productName }))) {
              console.log('Delete:', item.id);
              invalidate();
            }
          }),
        ]}
        onRowClick={(item) => navigate(`/reinsurance/masters/grading/${item.id}`)}
        emptyMessage={t('reinsurance.pages.grading.noData', 'No gradings found')}
        expandedRows={expandedRows}
        renderExpandedContent={renderExpandedContent}
      />
    </div>
  );
}

export default GradingPage;
