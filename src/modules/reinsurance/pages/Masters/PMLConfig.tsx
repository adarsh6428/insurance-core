/**
 * Reinsurance PML Configuration Master Page
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/context/LanguageContext';
import { Calculator, Briefcase, Package, Percent } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RiPageHeader,
  RiDataTable,
  viewAction,
  editAction,
  deleteAction,
} from '../shared';
import type { Column } from '../shared';
import type { PmlConfiguration, PaginatedResponse } from '@/types/reinsurance';
import { pmlConfigurationService } from '@/services/reinsurance';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';

export function PMLConfigPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const EMPTY_DATA: PaginatedResponse<PmlConfiguration> = { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 };

  const { data = EMPTY_DATA, isLoading, refetch } = useQuery({
    queryKey: queryKeys.reinsurance.pmlConfig.list({ page, pageSize, searchTerm }),
    queryFn: () => pmlConfigurationService.list({ page, pageSize, searchTerm }),
    ...CACHE_TIMES.STATIC,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.reinsurance.pmlConfig.all });

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const getPmlColor = (percentage: number) => {
    if (percentage >= 80) return 'text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-900/30';
    if (percentage >= 60) return 'text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30';
    return 'text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30';
  };

  const columns: Column<PmlConfiguration>[] = [
    {
      key: 'productCode',
      header: t('reinsurance.tables.headers.product', 'Product'),
      sortable: true,
      render: (item) => (
        <div className="flex items-start gap-3">
          <div className="p-2 bg-cyan-100 dark:bg-cyan-900/30 rounded-lg shrink-0">
            <Calculator className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white flex items-center gap-2">
              <span className="font-mono text-sm">{item.productCode}</span>
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500">
              {item.productName}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'lobName',
      header: t('reinsurance.tables.headers.lineOfBusiness', 'Line of Business'),
      render: (item) => (
        <div className="flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-gray-400 dark:text-gray-500 dark:text-gray-500" />
          <div>
            <span className="text-gray-700 dark:text-gray-300">{item.lobName}</span>
            <div className="text-xs text-gray-500">({item.lobCode})</div>
          </div>
        </div>
      ),
    },
    {
      key: 'sectionName',
      header: t('reinsurance.tables.headers.section', 'Section'),
      render: (item) => (
        item.sectionName ? (
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-gray-400 dark:text-gray-500 dark:text-gray-500" />
            <div>
              <span className="text-gray-700 dark:text-gray-300">{item.sectionName}</span>
              {item.sectionCode && (
                <div className="text-xs text-gray-500 font-mono">{item.sectionCode}</div>
              )}
            </div>
          </div>
        ) : (
          <span className="text-gray-400 dark:text-gray-500">{t('reinsurance.pages.pmlConfig.allSections', 'All Sections')}</span>
        )
      ),
    },
    {
      key: 'pmlSiPercentage',
      header: t('reinsurance.pages.pmlConfig.pmlPercent', 'PML %'),
      width: '120px',
      render: (item) => (
        <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold ${getPmlColor(item.pmlSiPercentage)}`}>
          <Percent className="w-4 h-4" />
          <span className="text-lg">{item.pmlSiPercentage}</span>
        </div>
      ),
    },
    {
      key: 'financialYear',
      header: t('reinsurance.tables.headers.year', 'Year'),
      width: '100px',
      render: (item) => (
        <span className="font-medium text-gray-900 dark:text-white">
          {item.financialYear}
        </span>
      ),
    },
    {
      key: 'effectivePeriod',
      header: t('reinsurance.tables.headers.effectivePeriod', 'Effective Period'),
      render: (item) => (
        <div className="text-sm text-gray-600 dark:text-gray-400 dark:text-gray-500">
          {formatDate(item.effectiveFrom)} - {item.effectiveTo ? formatDate(item.effectiveTo) : t('reinsurance.common.ongoing', 'Ongoing')}
        </div>
      ),
    },
  ];

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.pmlConfig.title', 'PML Configuration')}
        subtitle={t('reinsurance.pages.pmlConfig.subtitle', 'Configure Probable Maximum Loss percentages by product')}
        icon={Calculator}
        searchPlaceholder={t('reinsurance.pages.pmlConfig.searchPlaceholder', 'Search configurations...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => navigate('/reinsurance/masters/pml-config/new')}
        addLabel={t('reinsurance.pages.pmlConfig.addNew', 'Add Config')}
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
          viewAction<PmlConfiguration>((item) => navigate(`/reinsurance/masters/pml-config/${item.id}`)),
          editAction<PmlConfiguration>((item) => navigate(`/reinsurance/masters/pml-config/${item.id}/edit`)),
          deleteAction<PmlConfiguration>((item) => {
            if (confirm(t('reinsurance.pages.pmlConfig.confirmDelete', 'Are you sure you want to delete PML config for {{name}}?', { name: item.productName }))) {
              console.log('Delete:', item.id);
              invalidate();
            }
          }),
        ]}
        onRowClick={(item) => navigate(`/reinsurance/masters/pml-config/${item.id}`)}
        emptyMessage={t('reinsurance.pages.pmlConfig.noData', 'No PML configurations found')}
      />
    </div>
  );
}

export default PMLConfigPage;
