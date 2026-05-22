/**
 * Accounting Reports Page
 * Financial and accounting reports for reinsurance
 */
import { useState } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { Calculator, FileSpreadsheet, Download, Calendar, IndianRupee, TrendingUp, Clock } from 'lucide-react';
import { RiPageHeader } from '../shared';

type ReportCategory = 'all' | 'reserves' | 'settlements' | 'reconciliation' | 'provisioning';

interface ReportDefinition {
  id: string;
  name: string;
  description: string;
  category: ReportCategory;
  frequency: string;
  lastRun?: string;
  status: 'ready' | 'scheduled' | 'running';
}

const formatCurrency = (value: number): string => {
  if (value >= 10000000) {
    return `₹${(value / 10000000).toFixed(2)} Cr`;
  }
  if (value >= 100000) {
    return `₹${(value / 100000).toFixed(2)} L`;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const reportDefinitions: ReportDefinition[] = [
  {
    id: 'AR001',
    name: 'UPR (Unearned Premium Reserve)',
    description: 'Monthly UPR calculation by treaty',
    category: 'reserves',
    frequency: 'Monthly',
    lastRun: '2024-10-01',
    status: 'ready',
  },
  {
    id: 'AR002',
    name: 'Outstanding Loss Reserve',
    description: 'O/S loss provisions by treaty and reinsurer',
    category: 'reserves',
    frequency: 'Monthly',
    lastRun: '2024-10-01',
    status: 'ready',
  },
  {
    id: 'AR003',
    name: 'IBNR Provision',
    description: 'Incurred But Not Reported claims provision',
    category: 'reserves',
    frequency: 'Quarterly',
    lastRun: '2024-09-30',
    status: 'ready',
  },
  {
    id: 'AR004',
    name: 'Settlement Summary',
    description: 'Summary of all RI settlements (paid/received)',
    category: 'settlements',
    frequency: 'Monthly',
    lastRun: '2024-10-02',
    status: 'ready',
  },
  {
    id: 'AR005',
    name: 'Aging Analysis',
    description: 'Receivables/payables aging by entity',
    category: 'settlements',
    frequency: 'Weekly',
    lastRun: '2024-10-05',
    status: 'ready',
  },
  {
    id: 'AR006',
    name: 'Bank Reconciliation',
    description: 'RI receipts vs bank credits reconciliation',
    category: 'reconciliation',
    frequency: 'Daily',
    lastRun: '2024-10-06',
    status: 'ready',
  },
  {
    id: 'AR007',
    name: 'Premium vs SOA Reconciliation',
    description: 'Premium bordereau vs SOA matching report',
    category: 'reconciliation',
    frequency: 'Monthly',
    lastRun: '2024-10-01',
    status: 'ready',
  },
  {
    id: 'AR008',
    name: 'Technical Provision Summary',
    description: 'All technical provisions consolidated view',
    category: 'provisioning',
    frequency: 'Quarterly',
    lastRun: '2024-09-30',
    status: 'ready',
  },
];

// Summary data
const accountingSummary = {
  totalUPR: 2850000000,
  totalOSLoss: 1250000000,
  totalIBNR: 450000000,
  netReceivable: 320000000,
  netPayable: 180000000,
  pendingSettlements: 88000000,
};

export function AccountingReports() {
  const { t } = useTranslation();
  const [categoryFilter, setCategoryFilter] = useState<ReportCategory>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredReports = reportDefinitions.filter((report) => {
    const matchesCategory = categoryFilter === 'all' || report.category === categoryFilter;
    const matchesSearch = report.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const getCategoryLabel = (category: ReportCategory): { label: string; color: string } => {
    const categories: Record<ReportCategory, { label: string; color: string }> = {
      all: { label: t('reinsurance.filters.all', 'All'), color: 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300' },
      reserves: { label: t('reinsurance.pages.accountingReports.reserves', 'Reserves'), color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' },
      settlements: { label: t('reinsurance.pages.settlements.title', 'Settlements'), color: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' },
      reconciliation: { label: t('reinsurance.pages.accountingReports.reconciliation', 'Reconciliation'), color: 'bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300' },
      provisioning: { label: t('reinsurance.pages.accountingReports.provisioning', 'Provisioning'), color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300' },
    };
    return categories[category];
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ready':
        return 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300';
      case 'scheduled':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300';
      case 'running':
        return 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300';
      default:
        return 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300';
    }
  };

  const filterOptions = [
    { label: t('reinsurance.pages.accountingReports.allCategories', 'All Categories'), value: 'all' },
    { label: t('reinsurance.pages.accountingReports.reserves', 'Reserves'), value: 'reserves' },
    { label: t('reinsurance.pages.settlements.title', 'Settlements'), value: 'settlements' },
    { label: t('reinsurance.pages.accountingReports.reconciliation', 'Reconciliation'), value: 'reconciliation' },
    { label: t('reinsurance.pages.accountingReports.provisioning', 'Provisioning'), value: 'provisioning' },
  ];

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.accountingReports.title', 'Accounting Reports')}
        subtitle={t('reinsurance.pages.accountingReports.subtitle', 'Financial reports, reserves, and reconciliations')}
        icon={Calculator}
        searchPlaceholder={t('reinsurance.pages.accountingReports.searchPlaceholder', 'Search reports...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        filterOptions={filterOptions}
        selectedFilter={categoryFilter}
        onFilterChange={(val) => setCategoryFilter(val as ReportCategory)}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
          <div className="text-xs text-blue-600 dark:text-blue-400 mb-1">{t('reinsurance.pages.accountingReports.totalUPR', 'Total UPR')}</div>
          <div className="text-lg font-bold text-blue-700 dark:text-blue-300">
            {formatCurrency(accountingSummary.totalUPR)}
          </div>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 border border-red-200 dark:border-red-800">
          <div className="text-xs text-red-600 dark:text-red-400 mb-1">{t('reinsurance.pages.accountingReports.osLossReserve', 'O/S Loss Reserve')}</div>
          <div className="text-lg font-bold text-red-700 dark:text-red-300">
            {formatCurrency(accountingSummary.totalOSLoss)}
          </div>
        </div>
        <div className="bg-violet-50 dark:bg-violet-900/20 rounded-xl p-4 border border-violet-200 dark:border-violet-800">
          <div className="text-xs text-violet-600 dark:text-violet-400 mb-1">{t('reinsurance.pages.accountingReports.ibnrProvision', 'IBNR Provision')}</div>
          <div className="text-lg font-bold text-violet-700 dark:text-violet-300">
            {formatCurrency(accountingSummary.totalIBNR)}
          </div>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
          <div className="text-xs text-emerald-600 dark:text-emerald-400 mb-1">{t('reinsurance.pages.accountingReports.netReceivable', 'Net Receivable')}</div>
          <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
            {formatCurrency(accountingSummary.netReceivable)}
          </div>
        </div>
        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 border border-amber-200 dark:border-amber-800">
          <div className="text-xs text-amber-600 dark:text-amber-400 mb-1">{t('reinsurance.pages.accountingReports.netPayable', 'Net Payable')}</div>
          <div className="text-lg font-bold text-amber-700 dark:text-amber-300">
            {formatCurrency(accountingSummary.netPayable)}
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
          <div className="text-xs text-slate-600 dark:text-slate-400 mb-1">{t('reinsurance.pages.accountingReports.pendingSettlement', 'Pending Settlement')}</div>
          <div className="text-lg font-bold text-slate-700 dark:text-slate-300">
            {formatCurrency(accountingSummary.pendingSettlements)}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <button className="flex items-center gap-3 p-4 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-600 transition-colors text-left">
          <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
            <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">{t('reinsurance.pages.accountingReports.reserveMovement', 'Reserve Movement')}</div>
            <div className="text-xs text-gray-500 dark:text-gray-400">{t('reinsurance.pages.accountingReports.monthOnMonthAnalysis', 'Month-on-month analysis')}</div>
          </div>
        </button>
        <button className="flex items-center gap-3 p-4 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-600 transition-colors text-left">
          <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg">
            <IndianRupee className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">{t('reinsurance.pages.accountingReports.cashFlowStatement', 'Cash Flow Statement')}</div>
            <div className="text-xs text-gray-500 dark:text-gray-400">{t('reinsurance.pages.accountingReports.riCashMovements', 'RI cash movements')}</div>
          </div>
        </button>
        <button className="flex items-center gap-3 p-4 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-600 transition-colors text-left">
          <div className="p-2 bg-violet-100 dark:bg-violet-900/30 rounded-lg">
            <FileSpreadsheet className="w-5 h-5 text-violet-600 dark:text-violet-400" />
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">{t('reinsurance.pages.glReports.trialBalance', 'Trial Balance')}</div>
            <div className="text-xs text-gray-500 dark:text-gray-400">{t('reinsurance.pages.accountingReports.riAccountsBalance', 'RI accounts balance')}</div>
          </div>
        </button>
        <button className="flex items-center gap-3 p-4 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-600 transition-colors text-left">
          <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
            <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white">{t('reinsurance.pages.accountingReports.overdueAnalysis', 'Overdue Analysis')}</div>
            <div className="text-xs text-gray-500 dark:text-gray-400">{t('reinsurance.pages.accountingReports.agingBracketsReport', 'Aging brackets report')}</div>
          </div>
        </button>
      </div>

      {/* Report List */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary-600" />
            <h3 className="font-medium text-gray-900 dark:text-white">{t('reinsurance.pages.accountingReports.availableReports', 'Available Reports')}</h3>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-slate-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.accountingReports.reportName', 'Report Name')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.category', 'Category')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.frequency', 'Frequency')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.accountingReports.lastRun', 'Last Run')}</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.status', 'Status')}</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.actions', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
              {filteredReports.map((report) => {
                const categoryInfo = getCategoryLabel(report.category);
                return (
                  <tr key={report.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900 dark:text-white">{report.name}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{report.description}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${categoryInfo.color}`}>
                        {categoryInfo.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{report.frequency}</td>
                    <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                      {report.lastRun ? new Date(report.lastRun).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${getStatusBadge(report.status)}`}>
                        {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button className="px-3 py-1.5 text-xs font-medium text-primary-600 hover:text-primary-700 hover:bg-primary-50 dark:hover:bg-slate-700 rounded transition-colors">
                          {t('reinsurance.common.generate', 'Generate')}
                        </button>
                        <button className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-slate-700 rounded transition-colors">
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AccountingReports;
