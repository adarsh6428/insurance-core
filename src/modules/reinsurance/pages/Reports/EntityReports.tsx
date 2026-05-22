/**
 * Entity Reports Page
 * Reports by reinsurer, broker, and cedant
 */
import { useState } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { Building2, FileText, Download, Calendar, Eye } from 'lucide-react';
import { RiPageHeader } from '../shared';
import { Select } from '@/components/ui';

type EntityType = 'all' | 'reinsurer' | 'broker' | 'cedant';
type ReportType = 'statement' | 'premium' | 'claims' | 'commission' | 'balance';

interface EntityReportConfig {
  id: string;
  name: string;
  description: string;
  entityType: EntityType;
  reportType: ReportType;
  frequency: string;
  lastGenerated?: string;
  formats: string[];
}

interface GeneratedReport {
  id: string;
  reportName: string;
  entityName: string;
  period: string;
  generatedAt: string;
  generatedBy: string;
  format: string;
  size: string;
}

const reportConfigs: EntityReportConfig[] = [
  {
    id: 'ER001',
    name: 'Reinsurer Statement of Account',
    description: 'Detailed SOA with premium, claims, commissions, and balance',
    entityType: 'reinsurer',
    reportType: 'statement',
    frequency: 'Quarterly',
    formats: ['PDF', 'Excel'],
  },
  {
    id: 'ER002',
    name: 'Broker Commission Statement',
    description: 'Commission payable/receivable summary by broker',
    entityType: 'broker',
    reportType: 'commission',
    frequency: 'Monthly',
    formats: ['PDF', 'Excel'],
  },
  {
    id: 'ER003',
    name: 'Premium Cession Report',
    description: 'Premium ceded by treaty and reinsurer',
    entityType: 'reinsurer',
    reportType: 'premium',
    frequency: 'Monthly',
    formats: ['Excel', 'CSV'],
  },
  {
    id: 'ER004',
    name: 'Claims Recovery Report',
    description: 'Claims recovered from each reinsurer',
    entityType: 'reinsurer',
    reportType: 'claims',
    frequency: 'Monthly',
    formats: ['PDF', 'Excel'],
  },
  {
    id: 'ER005',
    name: 'Outstanding Balance Report',
    description: 'Current receivable/payable position with each entity',
    entityType: 'all',
    reportType: 'balance',
    frequency: 'On Demand',
    formats: ['PDF', 'Excel'],
  },
  {
    id: 'ER006',
    name: 'Cedant Premium Report',
    description: 'Inward premium from cedants (for retrocessions)',
    entityType: 'cedant',
    reportType: 'premium',
    frequency: 'Quarterly',
    formats: ['Excel'],
  },
];

const recentReports: GeneratedReport[] = [
  {
    id: 'GR001',
    reportName: 'Reinsurer Statement of Account',
    entityName: 'Swiss Re',
    period: 'Q3 2024',
    generatedAt: '2024-10-05 14:30',
    generatedBy: 'Rahul Sharma',
    format: 'PDF',
    size: '2.4 MB',
  },
  {
    id: 'GR002',
    reportName: 'Broker Commission Statement',
    entityName: 'Willis Towers Watson',
    period: 'Sep 2024',
    generatedAt: '2024-10-03 11:15',
    generatedBy: 'Priya Patel',
    format: 'Excel',
    size: '1.1 MB',
  },
  {
    id: 'GR003',
    reportName: 'Claims Recovery Report',
    entityName: 'Munich Re',
    period: 'Q3 2024',
    generatedAt: '2024-10-02 09:45',
    generatedBy: 'Amit Kumar',
    format: 'PDF',
    size: '856 KB',
  },
  {
    id: 'GR004',
    reportName: 'Outstanding Balance Report',
    entityName: 'All Entities',
    period: 'As of 01-Oct-2024',
    generatedAt: '2024-10-01 16:00',
    generatedBy: 'System',
    format: 'Excel',
    size: '3.2 MB',
  },
];

export function EntityReports() {
  const { t } = useTranslation();
  const [entityFilter, setEntityFilter] = useState<EntityType>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedReport, setSelectedReport] = useState<string | null>(null);

  const filteredConfigs = reportConfigs.filter((config) => {
    const matchesEntity = entityFilter === 'all' || config.entityType === entityFilter || config.entityType === 'all';
    const matchesSearch = config.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      config.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesEntity && matchesSearch;
  });

  const getEntityTypeLabel = (type: EntityType): { label: string; color: string } => {
    const types: Record<EntityType, { label: string; color: string }> = {
      all: { label: t('reinsurance.pages.entityReports.allEntities', 'All Entities'), color: 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300' },
      reinsurer: { label: t('reinsurance.common.reinsurer', 'Reinsurer'), color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' },
      broker: { label: t('reinsurance.common.broker', 'Broker'), color: 'bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300' },
      cedant: { label: t('reinsurance.pages.entityReports.cedant', 'Cedant'), color: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' },
    };
    return types[type];
  };

  const getReportTypeIcon = (type: ReportType) => {
    switch (type) {
      case 'statement': return 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400';
      case 'premium': return 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400';
      case 'claims': return 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400';
      case 'commission': return 'bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400';
      case 'balance': return 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400';
      default: return 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400';
    }
  };

  const filterOptions = [
    { label: t('reinsurance.pages.entityReports.allEntities', 'All Entities'), value: 'all' },
    { label: t('reinsurance.common.reinsurer', 'Reinsurer'), value: 'reinsurer' },
    { label: t('reinsurance.common.broker', 'Broker'), value: 'broker' },
    { label: t('reinsurance.pages.entityReports.cedant', 'Cedant'), value: 'cedant' },
  ];

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.entityReports.title', 'Entity Reports')}
        subtitle={t('reinsurance.pages.entityReports.subtitle', 'Generate reports by reinsurer, broker, and cedant')}
        icon={Building2}
        searchPlaceholder={t('reinsurance.pages.entityReports.searchPlaceholder', 'Search reports...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        filterOptions={filterOptions}
        selectedFilter={entityFilter}
        onFilterChange={(val) => setEntityFilter(val as EntityType)}
      />

      {/* Report Configurations */}
      <div className="mb-8">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">{t('reinsurance.pages.entityReports.availableReports', 'Available Reports')}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredConfigs.map((config) => {
            const entityInfo = getEntityTypeLabel(config.entityType);
            return (
              <div
                key={config.id}
                className={`bg-white dark:bg-slate-800 rounded-xl border p-4 cursor-pointer transition-all ${
                  selectedReport === config.id
                    ? 'border-primary-500 ring-2 ring-primary-500-20'
                    : 'border-gray-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-600'
                }`}
                onClick={() => setSelectedReport(selectedReport === config.id ? null : config.id)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className={`p-2 rounded-lg ${getReportTypeIcon(config.reportType)}`}>
                    <FileText className="w-5 h-5" />
                  </div>
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${entityInfo.color}`}>
                    {entityInfo.label}
                  </span>
                </div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-1">{config.name}</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">{config.description}</p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500 dark:text-gray-400">{config.frequency}</span>
                  <div className="flex gap-1">
                    {config.formats.map((format) => (
                      <span key={format} className="px-2 py-0.5 bg-gray-100 dark:bg-slate-700 rounded text-gray-600 dark:text-gray-400">
                        {format}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Generate Panel (shown when selected) */}
                {selectedReport === config.id && (
                  <div className="mt-4 pt-4 border-t border-gray-200 dark:border-slate-700">
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">{t('reinsurance.pages.entityReports.selectEntity', 'Select Entity')}</label>
                        <Select
                          value=""
                          onChange={() => {}}
                          options={[
                            { value: 'all', label: 'All' },
                            { value: 'swiss-re', label: 'Swiss Re' },
                            { value: 'munich-re', label: 'Munich Re' },
                            { value: 'hannover-re', label: 'Hannover Re' },
                          ]}
                          placeholder={t('reinsurance.pages.entityReports.selectEntity', 'Select Entity')}
                          size="sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">{t('reinsurance.common.period', 'Period')}</label>
                        <Select
                          value=""
                          onChange={() => {}}
                          options={[
                            { value: 'q4-2024', label: 'Q4 2024' },
                            { value: 'q3-2024', label: 'Q3 2024' },
                            { value: 'q2-2024', label: 'Q2 2024' },
                            { value: 'fy-2024-25', label: 'FY 2024-25' },
                          ]}
                          placeholder={t('reinsurance.pages.entityReports.selectPeriod', 'Select Period')}
                          size="sm"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button className="flex-1 btn-primary text-sm py-2">
                          <Download className="w-4 h-4 mr-1" />
                          {t('reinsurance.common.generate', 'Generate')}
                        </button>
                        <button className="px-3 py-2 bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors">
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Recently Generated Reports */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary-600" />
              <h3 className="font-medium text-gray-900 dark:text-white">{t('reinsurance.pages.entityReports.recentlyGenerated', 'Recently Generated')}</h3>
            </div>
            <button className="text-sm text-primary-600 hover:text-primary-700">{t('reinsurance.common.viewAll', 'View All')}</button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-slate-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.report', 'Report')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.entity', 'Entity')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.period', 'Period')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.entityReports.generated', 'Generated')}</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.format', 'Format')}</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.size', 'Size')}</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.actions', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
              {recentReports.map((report) => (
                <tr key={report.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900 dark:text-white">{report.reportName}</div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{report.entityName}</td>
                  <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{report.period}</td>
                  <td className="px-4 py-3">
                    <div className="text-sm text-gray-900 dark:text-white">{report.generatedAt}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{report.generatedBy}</div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="px-2 py-1 text-xs font-medium bg-gray-100 dark:bg-slate-700 rounded text-gray-700 dark:text-gray-300">
                      {report.format}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-gray-500 dark:text-gray-400">{report.size}</td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button className="p-1.5 text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-700 rounded transition-colors">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button className="p-1.5 text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-700 rounded transition-colors">
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default EntityReports;
