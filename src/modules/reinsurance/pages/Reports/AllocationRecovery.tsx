/**
 * Allocation & Recovery Reports Page
 * Premium allocation and claims recovery reports
 */
import { useState } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { PieChart, IndianRupee, Download, Calendar, ArrowUpRight, ArrowDownRight, Percent } from 'lucide-react';
import { RiPageHeader } from '../shared';

type ReportView = 'allocation' | 'recovery' | 'analysis';
type PeriodFilter = 'monthly' | 'quarterly' | 'yearly';

interface AllocationData {
  treatyName: string;
  treatyType: string;
  grossPremium: number;
  cededPremium: number;
  retainedPremium: number;
  cessionRatio: number;
  commission: number;
}

interface RecoveryData {
  treatyName: string;
  treatyType: string;
  grossClaims: number;
  recoveredAmount: number;
  pendingRecovery: number;
  recoveryRatio: number;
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

// Mock data
const mockAllocationData: AllocationData[] = [
  {
    treatyName: 'Fire QS 2024',
    treatyType: 'Quota Share',
    grossPremium: 2500000000,
    cededPremium: 850000000,
    retainedPremium: 1650000000,
    cessionRatio: 34,
    commission: 276250000,
  },
  {
    treatyName: 'Marine Surplus 2024',
    treatyType: 'Surplus',
    grossPremium: 1800000000,
    cededPremium: 620000000,
    retainedPremium: 1180000000,
    cessionRatio: 34.4,
    commission: 173600000,
  },
  {
    treatyName: 'Engineering QS 2024',
    treatyType: 'Quota Share',
    grossPremium: 1200000000,
    cededPremium: 450000000,
    retainedPremium: 750000000,
    cessionRatio: 37.5,
    commission: 135000000,
  },
  {
    treatyName: 'Motor Fac Obligatory 2024',
    treatyType: 'Facultative',
    grossPremium: 800000000,
    cededPremium: 320000000,
    retainedPremium: 480000000,
    cessionRatio: 40,
    commission: 80000000,
  },
];

const mockRecoveryData: RecoveryData[] = [
  {
    treatyName: 'Fire QS 2024',
    treatyType: 'Quota Share',
    grossClaims: 1130000000,
    recoveredAmount: 384200000,
    pendingRecovery: 45000000,
    recoveryRatio: 34,
  },
  {
    treatyName: 'Marine Surplus 2024',
    treatyType: 'Surplus',
    grossClaims: 950000000,
    recoveredAmount: 327360000,
    pendingRecovery: 28000000,
    recoveryRatio: 34.5,
  },
  {
    treatyName: 'Fire Cat XOL 2024',
    treatyType: 'Cat XOL',
    grossClaims: 250000000,
    recoveredAmount: 85000000,
    pendingRecovery: 0,
    recoveryRatio: 34,
  },
  {
    treatyName: 'Engineering QS 2024',
    treatyType: 'Quota Share',
    grossClaims: 820000000,
    recoveredAmount: 308250000,
    pendingRecovery: 15000000,
    recoveryRatio: 37.5,
  },
];

export function AllocationRecovery() {
  const { t } = useTranslation();
  const [viewMode, setViewMode] = useState<ReportView>('allocation');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('quarterly');
  const [searchTerm, setSearchTerm] = useState('');

  const totalGrossPremium = mockAllocationData.reduce((sum, a) => sum + a.grossPremium, 0);
  const totalCededPremium = mockAllocationData.reduce((sum, a) => sum + a.cededPremium, 0);
  const totalRetainedPremium = mockAllocationData.reduce((sum, a) => sum + a.retainedPremium, 0);
  const totalCommission = mockAllocationData.reduce((sum, a) => sum + a.commission, 0);

  const totalGrossClaims = mockRecoveryData.reduce((sum, r) => sum + r.grossClaims, 0);
  const totalRecovered = mockRecoveryData.reduce((sum, r) => sum + r.recoveredAmount, 0);
  const totalPending = mockRecoveryData.reduce((sum, r) => sum + r.pendingRecovery, 0);

  const filterOptions = [
    { label: t('reinsurance.filters.monthly', 'Monthly'), value: 'monthly' },
    { label: t('reinsurance.filters.quarterly', 'Quarterly'), value: 'quarterly' },
    { label: t('reinsurance.filters.yearly', 'Yearly'), value: 'yearly' },
  ];

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.allocationRecovery.title', 'Allocation & Recovery')}
        subtitle={t('reinsurance.pages.allocationRecovery.subtitle', 'Premium allocation and claims recovery analysis')}
        icon={PieChart}
        searchPlaceholder={t('reinsurance.pages.treaties.searchPlaceholder', 'Search treaties...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        filterOptions={filterOptions}
        selectedFilter={periodFilter}
        onFilterChange={(val) => setPeriodFilter(val as PeriodFilter)}
      />

      {/* View Mode Toggle */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex gap-2">
          {([
            { key: 'allocation', label: t('reinsurance.pages.allocationRecovery.allocation', 'Allocation') },
            { key: 'recovery', label: t('reinsurance.pages.allocationRecovery.recovery', 'Recovery') },
            { key: 'analysis', label: t('reinsurance.pages.allocationRecovery.analysis', 'Analysis') },
          ] as { key: ReportView; label: string }[]).map((mode) => (
            <button
              key={mode.key}
              onClick={() => setViewMode(mode.key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                viewMode === mode.key
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-600'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors">
          <Download className="w-4 h-4" />
          {t('reinsurance.common.exportReport', 'Export Report')}
        </button>
      </div>

      {/* Allocation View */}
      {viewMode === 'allocation' && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
                  <IndianRupee className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                    {formatCurrency(totalGrossPremium)}
                  </div>
                  <div className="text-sm text-blue-600 dark:text-blue-400">{t('reinsurance.pages.allocationRecovery.grossPremium', 'Gross Premium')}</div>
                </div>
              </div>
            </div>
            <div className="bg-violet-50 dark:bg-violet-900/20 rounded-xl p-4 border border-violet-200 dark:border-violet-800">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-violet-100 dark:bg-violet-900/50 rounded-lg">
                  <ArrowUpRight className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-violet-700 dark:text-violet-300">
                    {formatCurrency(totalCededPremium)}
                  </div>
                  <div className="text-sm text-violet-600 dark:text-violet-400">{t('reinsurance.pages.allocationRecovery.cededPremium', 'Ceded Premium')}</div>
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
                    {formatCurrency(totalRetainedPremium)}
                  </div>
                  <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.pages.allocationRecovery.netRetention', 'Net Retention')}</div>
                </div>
              </div>
            </div>
            <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 border border-amber-200 dark:border-amber-800">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-100 dark:bg-amber-900/50 rounded-lg">
                  <Percent className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">
                    {formatCurrency(totalCommission)}
                  </div>
                  <div className="text-sm text-amber-600 dark:text-amber-400">{t('reinsurance.pages.allocationRecovery.commissionEarned', 'Commission Earned')}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Allocation Table */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
            <div className="p-4 border-b border-gray-200 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary-600" />
                <h3 className="font-medium text-gray-900 dark:text-white">{t('reinsurance.pages.allocationRecovery.premiumAllocation', 'Premium Allocation')} - Q4 2024</h3>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-slate-700">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.treaties.treaty', 'Treaty')}</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.type', 'Type')}</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.allocationRecovery.grossPremium', 'Gross Premium')}</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.allocationRecovery.ceded', 'Ceded')}</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.allocationRecovery.retained', 'Retained')}</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.allocationRecovery.cessionPercent', 'Cession %')}</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.commission', 'Commission')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                  {mockAllocationData.map((item, idx) => (
                    <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-slate-700/50">
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{item.treatyName}</td>
                      <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{item.treatyType}</td>
                      <td className="px-4 py-3 text-sm text-right text-gray-900 dark:text-white">
                        {formatCurrency(item.grossPremium)}
                      </td>
                      <td className="px-4 py-3 text-sm text-right text-violet-600 dark:text-violet-400">
                        {formatCurrency(item.cededPremium)}
                      </td>
                      <td className="px-4 py-3 text-sm text-right text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(item.retainedPremium)}
                      </td>
                      <td className="px-4 py-3 text-sm text-center text-gray-700 dark:text-gray-300">
                        {item.cessionRatio.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-sm text-right text-amber-600 dark:text-amber-400">
                        {formatCurrency(item.commission)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-100 dark:bg-slate-700">
                  <tr className="font-medium">
                    <td colSpan={2} className="px-4 py-3 text-gray-900 dark:text-white">{t('reinsurance.common.total', 'Total')}</td>
                    <td className="px-4 py-3 text-right text-gray-900 dark:text-white">{formatCurrency(totalGrossPremium)}</td>
                    <td className="px-4 py-3 text-right text-violet-600 dark:text-violet-400">{formatCurrency(totalCededPremium)}</td>
                    <td className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400">{formatCurrency(totalRetainedPremium)}</td>
                    <td className="px-4 py-3 text-center text-gray-700 dark:text-gray-300">
                      {((totalCededPremium / totalGrossPremium) * 100).toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right text-amber-600 dark:text-amber-400">{formatCurrency(totalCommission)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Recovery View */}
      {viewMode === 'recovery' && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
            <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 border border-red-200 dark:border-red-800">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-100 dark:bg-red-900/50 rounded-lg">
                  <IndianRupee className="w-5 h-5 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-red-700 dark:text-red-300">
                    {formatCurrency(totalGrossClaims)}
                  </div>
                  <div className="text-sm text-red-600 dark:text-red-400">{t('reinsurance.pages.allocationRecovery.grossClaims', 'Gross Claims')}</div>
                </div>
              </div>
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
                  <ArrowDownRight className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                    {formatCurrency(totalRecovered)}
                  </div>
                  <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.pages.allocationRecovery.recovered', 'Recovered')}</div>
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
                    {formatCurrency(totalPending)}
                  </div>
                  <div className="text-sm text-amber-600 dark:text-amber-400">{t('reinsurance.pages.allocationRecovery.pendingRecovery', 'Pending Recovery')}</div>
                </div>
              </div>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
                  <Percent className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                    {((totalRecovered / totalGrossClaims) * 100).toFixed(1)}%
                  </div>
                  <div className="text-sm text-blue-600 dark:text-blue-400">{t('reinsurance.pages.allocationRecovery.recoveryRatio', 'Recovery Ratio')}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Recovery Table */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
            <div className="p-4 border-b border-gray-200 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary-600" />
                <h3 className="font-medium text-gray-900 dark:text-white">{t('reinsurance.pages.allocationRecovery.claimsRecovery', 'Claims Recovery')} - Q4 2024</h3>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-slate-700">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.treaties.treaty', 'Treaty')}</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.type', 'Type')}</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.allocationRecovery.grossClaims', 'Gross Claims')}</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.allocationRecovery.recovered', 'Recovered')}</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.filters.pending', 'Pending')}</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.allocationRecovery.recoveryPercent', 'Recovery %')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                  {mockRecoveryData.map((item, idx) => (
                    <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-slate-700/50">
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{item.treatyName}</td>
                      <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{item.treatyType}</td>
                      <td className="px-4 py-3 text-sm text-right text-red-600 dark:text-red-400">
                        {formatCurrency(item.grossClaims)}
                      </td>
                      <td className="px-4 py-3 text-sm text-right text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(item.recoveredAmount)}
                      </td>
                      <td className="px-4 py-3 text-sm text-right text-amber-600 dark:text-amber-400">
                        {item.pendingRecovery > 0 ? formatCurrency(item.pendingRecovery) : '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-center text-gray-700 dark:text-gray-300">
                        {item.recoveryRatio.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-100 dark:bg-slate-700">
                  <tr className="font-medium">
                    <td colSpan={2} className="px-4 py-3 text-gray-900 dark:text-white">{t('reinsurance.common.total', 'Total')}</td>
                    <td className="px-4 py-3 text-right text-red-600 dark:text-red-400">{formatCurrency(totalGrossClaims)}</td>
                    <td className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400">{formatCurrency(totalRecovered)}</td>
                    <td className="px-4 py-3 text-right text-amber-600 dark:text-amber-400">{formatCurrency(totalPending)}</td>
                    <td className="px-4 py-3 text-center text-gray-700 dark:text-gray-300">
                      {((totalRecovered / totalGrossClaims) * 100).toFixed(1)}%
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Analysis View */}
      {viewMode === 'analysis' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Cession vs Retention */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
            <h3 className="font-medium text-gray-900 dark:text-white mb-4">{t('reinsurance.pages.allocationRecovery.premiumDistribution', 'Premium Distribution')}</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500 dark:text-gray-400">{t('reinsurance.pages.allocationRecovery.grossPremium', 'Gross Premium')}</span>
                <span className="font-medium text-gray-900 dark:text-white">{formatCurrency(totalGrossPremium)}</span>
              </div>
              <div className="h-4 bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden flex">
                <div
                  className="bg-violet-500 h-full"
                  style={{ width: `${(totalCededPremium / totalGrossPremium) * 100}%` }}
                />
                <div
                  className="bg-emerald-500 h-full"
                  style={{ width: `${(totalRetainedPremium / totalGrossPremium) * 100}%` }}
                />
              </div>
              <div className="flex justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-violet-500" />
                  <span className="text-gray-600 dark:text-gray-400">{t('reinsurance.pages.allocationRecovery.ceded', 'Ceded')}: {((totalCededPremium / totalGrossPremium) * 100).toFixed(1)}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-emerald-500" />
                  <span className="text-gray-600 dark:text-gray-400">{t('reinsurance.pages.allocationRecovery.retained', 'Retained')}: {((totalRetainedPremium / totalGrossPremium) * 100).toFixed(1)}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Claims vs Recovery */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
            <h3 className="font-medium text-gray-900 dark:text-white mb-4">{t('reinsurance.pages.allocationRecovery.claimsAndRecovery', 'Claims & Recovery')}</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500 dark:text-gray-400">{t('reinsurance.pages.allocationRecovery.grossClaims', 'Gross Claims')}</span>
                <span className="font-medium text-gray-900 dark:text-white">{formatCurrency(totalGrossClaims)}</span>
              </div>
              <div className="h-4 bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden flex">
                <div
                  className="bg-emerald-500 h-full"
                  style={{ width: `${(totalRecovered / totalGrossClaims) * 100}%` }}
                />
                <div
                  className="bg-amber-500 h-full"
                  style={{ width: `${(totalPending / totalGrossClaims) * 100}%` }}
                />
              </div>
              <div className="flex justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-emerald-500" />
                  <span className="text-gray-600 dark:text-gray-400">{t('reinsurance.pages.allocationRecovery.recovered', 'Recovered')}: {((totalRecovered / totalGrossClaims) * 100).toFixed(1)}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-amber-500" />
                  <span className="text-gray-600 dark:text-gray-400">{t('reinsurance.filters.pending', 'Pending')}: {((totalPending / totalGrossClaims) * 100).toFixed(1)}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Commission Analysis */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
            <h3 className="font-medium text-gray-900 dark:text-white mb-4">{t('reinsurance.pages.allocationRecovery.commissionByTreaty', 'Commission by Treaty')}</h3>
            <div className="space-y-3">
              {mockAllocationData.map((item, idx) => (
                <div key={idx}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-700 dark:text-gray-300">{item.treatyName}</span>
                    <span className="text-amber-600 dark:text-amber-400">{formatCurrency(item.commission)}</span>
                  </div>
                  <div className="h-2 bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className="bg-amber-500 h-full rounded-full"
                      style={{ width: `${(item.commission / totalCommission) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Net Position Summary */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
            <h3 className="font-medium text-gray-900 dark:text-white mb-4">{t('reinsurance.pages.allocationRecovery.netPosition', 'Net Position')}</h3>
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 dark:bg-slate-700 rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-600 dark:text-gray-400">{t('reinsurance.pages.allocationRecovery.premiumCeded', 'Premium Ceded')}</span>
                  <span className="font-medium text-violet-600 dark:text-violet-400">{formatCurrency(totalCededPremium)}</span>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-600 dark:text-gray-400">{t('reinsurance.pages.allocationRecovery.lessCommission', 'Less: Commission')}</span>
                  <span className="font-medium text-amber-600 dark:text-amber-400">-{formatCurrency(totalCommission)}</span>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-600 dark:text-gray-400">{t('reinsurance.pages.allocationRecovery.lessClaimsRecovered', 'Less: Claims Recovered')}</span>
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">-{formatCurrency(totalRecovered)}</span>
                </div>
                <div className="border-t border-gray-200 dark:border-slate-600 pt-2 mt-2">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-gray-900 dark:text-white">{t('reinsurance.pages.allocationRecovery.netPayableToRI', 'Net Payable to RI')}</span>
                    <span className="font-bold text-primary-600 dark:text-primary-400">
                      {formatCurrency(totalCededPremium - totalCommission - totalRecovered)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AllocationRecovery;
