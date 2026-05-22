/**
 * Treaty Performance Page
 * Displays proportional treaty performance metrics and analysis
 */
import { useState } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { TrendingUp, Calendar, IndianRupee, Percent, BarChart3, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { RiPageHeader } from '../shared';

type ViewMode = 'summary' | 'quarterly' | 'yearly';
type TreatyType = 'all' | 'quota_share' | 'surplus' | 'facultative';

interface TreatyPerformanceData {
  id: string;
  treatyName: string;
  treatyType: string;
  reinsurer: string;
  cedingCommission: number;
  profitCommission: number;
  lossRatio: number;
  combinedRatio: number;
  premiumCeded: number;
  claimsPaid: number;
  netResult: number;
  trend: 'up' | 'down' | 'stable';
}

interface QuarterlyData {
  quarter: string;
  premiumCeded: number;
  claimsPaid: number;
  lossRatio: number;
  netResult: number;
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
const mockTreatyPerformance: TreatyPerformanceData[] = [
  {
    id: 'TP001',
    treatyName: 'Fire QS 2024',
    treatyType: 'quota_share',
    reinsurer: 'Swiss Re',
    cedingCommission: 32.5,
    profitCommission: 15.0,
    lossRatio: 45.2,
    combinedRatio: 78.5,
    premiumCeded: 850000000,
    claimsPaid: 384200000,
    netResult: 182700000,
    trend: 'up',
  },
  {
    id: 'TP002',
    treatyName: 'Marine Surplus 2024',
    treatyType: 'surplus',
    reinsurer: 'Munich Re',
    cedingCommission: 28.0,
    profitCommission: 12.5,
    lossRatio: 52.8,
    combinedRatio: 85.3,
    premiumCeded: 620000000,
    claimsPaid: 327360000,
    netResult: 91120000,
    trend: 'stable',
  },
  {
    id: 'TP003',
    treatyName: 'Engineering QS 2024',
    treatyType: 'quota_share',
    reinsurer: 'Hannover Re',
    cedingCommission: 30.0,
    profitCommission: 10.0,
    lossRatio: 68.5,
    combinedRatio: 102.5,
    premiumCeded: 450000000,
    claimsPaid: 308250000,
    netResult: -11250000,
    trend: 'down',
  },
  {
    id: 'TP004',
    treatyName: 'Motor Fac Obligatory 2024',
    treatyType: 'facultative',
    reinsurer: 'SCOR',
    cedingCommission: 25.0,
    profitCommission: 8.0,
    lossRatio: 58.2,
    combinedRatio: 88.7,
    premiumCeded: 320000000,
    claimsPaid: 186240000,
    netResult: 36160000,
    trend: 'up',
  },
];

const mockQuarterlyData: QuarterlyData[] = [
  { quarter: 'Q1 2024', premiumCeded: 560000000, claimsPaid: 285000000, lossRatio: 50.9, netResult: 78400000 },
  { quarter: 'Q2 2024', premiumCeded: 580000000, claimsPaid: 310000000, lossRatio: 53.4, netResult: 69600000 },
  { quarter: 'Q3 2024', premiumCeded: 550000000, claimsPaid: 275000000, lossRatio: 50.0, netResult: 82500000 },
  { quarter: 'Q4 2024', premiumCeded: 550000000, claimsPaid: 336050000, lossRatio: 61.1, netResult: 68230000 },
];

export function TreatyPerformance() {
  const { t } = useTranslation();
  const [viewMode, setViewMode] = useState<ViewMode>('summary');
  const [treatyTypeFilter, setTreatyTypeFilter] = useState<TreatyType>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredData = mockTreatyPerformance.filter((treaty) => {
    const matchesType = treatyTypeFilter === 'all' || treaty.treatyType === treatyTypeFilter;
    const matchesSearch = treaty.treatyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treaty.reinsurer.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesType && matchesSearch;
  });

  const totalPremiumCeded = filteredData.reduce((sum, t) => sum + t.premiumCeded, 0);
  const totalClaimsPaid = filteredData.reduce((sum, t) => sum + t.claimsPaid, 0);
  const totalNetResult = filteredData.reduce((sum, t) => sum + t.netResult, 0);
  const avgLossRatio = totalPremiumCeded > 0 ? (totalClaimsPaid / totalPremiumCeded) * 100 : 0;

  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    if (trend === 'up') return <ArrowUpRight className="w-4 h-4 text-emerald-500" />;
    if (trend === 'down') return <ArrowDownRight className="w-4 h-4 text-red-500" />;
    return <span className="w-4 h-4 text-gray-400 dark:text-gray-500">—</span>;
  };

  const getLossRatioColor = (ratio: number) => {
    if (ratio < 50) return 'text-emerald-600 dark:text-emerald-400';
    if (ratio < 70) return 'text-amber-600 dark:text-amber-400';
    return 'text-red-600 dark:text-red-400';
  };

  const treatyTypeOptions = [
    { label: t('reinsurance.filters.all', 'All Types'), value: 'all' },
    { label: t('reinsurance.pages.treatyPerformance.quotaShare', 'Quota Share'), value: 'quota_share' },
    { label: t('reinsurance.pages.treatyPerformance.surplus', 'Surplus'), value: 'surplus' },
    { label: t('reinsurance.pages.treatyPerformance.facultative', 'Facultative'), value: 'facultative' },
  ];

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.treatyPerformance.title', 'Treaty Performance')}
        subtitle={t('reinsurance.pages.treatyPerformance.subtitle', 'Analyze proportional treaty results and profitability')}
        icon={TrendingUp}
        searchPlaceholder={t('reinsurance.pages.treatyPerformance.searchPlaceholder', 'Search treaties...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        filterOptions={treatyTypeOptions}
        selectedFilter={treatyTypeFilter}
        onFilterChange={(val) => setTreatyTypeFilter(val as TreatyType)}
      />

      {/* View Mode Toggle */}
      <div className="flex gap-2 mb-6">
        {(['summary', 'quarterly', 'yearly'] as ViewMode[]).map((mode) => (
          <button
            key={mode}
            onClick={() => setViewMode(mode)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              viewMode === mode
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-600'
            }`}
          >
            {mode.charAt(0).toUpperCase() + mode.slice(1)}
          </button>
        ))}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
              <IndianRupee className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                {formatCurrency(totalPremiumCeded)}
              </div>
              <div className="text-sm text-blue-600 dark:text-blue-400">{t('reinsurance.pages.treatyPerformance.premiumCeded', 'Premium Ceded')}</div>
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
                {formatCurrency(totalClaimsPaid)}
              </div>
              <div className="text-sm text-red-600 dark:text-red-400">{t('reinsurance.pages.treatyPerformance.claimsPaid', 'Claims Paid')}</div>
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
                {avgLossRatio.toFixed(1)}%
              </div>
              <div className="text-sm text-amber-600 dark:text-amber-400">{t('reinsurance.pages.treatyPerformance.avgLossRatio', 'Avg Loss Ratio')}</div>
            </div>
          </div>
        </div>
        <div className={`rounded-xl p-4 border ${
          totalNetResult >= 0
            ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800'
            : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              totalNetResult >= 0
                ? 'bg-emerald-100 dark:bg-emerald-900/50'
                : 'bg-red-100 dark:bg-red-900/50'
            }`}>
              <BarChart3 className={`w-5 h-5 ${
                totalNetResult >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`} />
            </div>
            <div>
              <div className={`text-2xl font-bold ${
                totalNetResult >= 0
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-red-700 dark:text-red-300'
              }`}>
                {formatCurrency(Math.abs(totalNetResult))}
              </div>
              <div className={`text-sm ${
                totalNetResult >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}>
                {totalNetResult >= 0 ? t('reinsurance.pages.treatyPerformance.netProfit', 'Net Profit') : t('reinsurance.pages.treatyPerformance.netLoss', 'Net Loss')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Treaty Performance Table or Quarterly View */}
      {viewMode === 'summary' && (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-slate-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Treaty</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Reinsurer</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Premium Ceded</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Claims Paid</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Loss Ratio</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Combined</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Net Result</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                {filteredData.map((treaty) => (
                  <tr key={treaty.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900 dark:text-white">{treaty.treatyName}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                        {treaty.treatyType.replace('_', ' ')}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{treaty.reinsurer}</td>
                    <td className="px-4 py-3 text-sm text-right text-gray-900 dark:text-white">
                      {formatCurrency(treaty.premiumCeded)}
                    </td>
                    <td className="px-4 py-3 text-sm text-right text-gray-900 dark:text-white">
                      {formatCurrency(treaty.claimsPaid)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`font-medium ${getLossRatioColor(treaty.lossRatio)}`}>
                        {treaty.lossRatio.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`font-medium ${getLossRatioColor(treaty.combinedRatio)}`}>
                        {treaty.combinedRatio.toFixed(1)}%
                      </span>
                    </td>
                    <td className={`px-4 py-3 text-sm text-right font-medium ${
                      treaty.netResult >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                    }`}>
                      {treaty.netResult >= 0 ? '+' : ''}{formatCurrency(treaty.netResult)}
                    </td>
                    <td className="px-4 py-3 text-center">{getTrendIcon(treaty.trend)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {viewMode === 'quarterly' && (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary-600" />
              <h3 className="font-medium text-gray-900 dark:text-white">Quarterly Performance - FY 2024-25</h3>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-slate-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Quarter</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Premium Ceded</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Claims Paid</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Loss Ratio</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Net Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                {mockQuarterlyData.map((q) => (
                  <tr key={q.quarter} className="hover:bg-gray-50 dark:hover:bg-slate-700/50">
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{q.quarter}</td>
                    <td className="px-4 py-3 text-sm text-right text-gray-900 dark:text-white">
                      {formatCurrency(q.premiumCeded)}
                    </td>
                    <td className="px-4 py-3 text-sm text-right text-gray-900 dark:text-white">
                      {formatCurrency(q.claimsPaid)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`font-medium ${getLossRatioColor(q.lossRatio)}`}>
                        {q.lossRatio.toFixed(1)}%
                      </span>
                    </td>
                    <td className={`px-4 py-3 text-sm text-right font-medium ${
                      q.netResult >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                    }`}>
                      {q.netResult >= 0 ? '+' : ''}{formatCurrency(q.netResult)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-100 dark:bg-slate-700">
                <tr className="font-medium">
                  <td className="px-4 py-3 text-gray-900 dark:text-white">Total FY 2024-25</td>
                  <td className="px-4 py-3 text-right text-gray-900 dark:text-white">
                    {formatCurrency(mockQuarterlyData.reduce((s, q) => s + q.premiumCeded, 0))}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-900 dark:text-white">
                    {formatCurrency(mockQuarterlyData.reduce((s, q) => s + q.claimsPaid, 0))}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={getLossRatioColor(53.9)}>53.9%</span>
                  </td>
                  <td className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400">
                    +{formatCurrency(mockQuarterlyData.reduce((s, q) => s + q.netResult, 0))}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {viewMode === 'yearly' && (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5 text-primary-600" />
            <h3 className="font-medium text-gray-900 dark:text-white">Yearly Comparison</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { year: 'FY 2022-23', premium: 1850000000, claims: 1017500000, lossRatio: 55.0, netResult: 222000000 },
              { year: 'FY 2023-24', premium: 2100000000, claims: 1113000000, lossRatio: 53.0, netResult: 273000000 },
              { year: 'FY 2024-25', premium: 2240000000, claims: 1206050000, lossRatio: 53.8, netResult: 298730000 },
            ].map((year) => (
              <div key={year.year} className="bg-gray-50 dark:bg-slate-700 rounded-lg p-4">
                <div className="font-medium text-gray-900 dark:text-white mb-3">{year.year}</div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Premium Ceded</span>
                    <span className="text-gray-900 dark:text-white">{formatCurrency(year.premium)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Claims Paid</span>
                    <span className="text-gray-900 dark:text-white">{formatCurrency(year.claims)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Loss Ratio</span>
                    <span className={getLossRatioColor(year.lossRatio)}>{year.lossRatio}%</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-gray-200 dark:border-slate-600">
                    <span className="text-gray-500 dark:text-gray-400">Net Result</span>
                    <span className="font-medium text-emerald-600 dark:text-emerald-400">
                      +{formatCurrency(year.netResult)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default TreatyPerformance;
