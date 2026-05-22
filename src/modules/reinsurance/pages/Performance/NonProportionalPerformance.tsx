/**
 * Non-Proportional Performance Page
 * Displays XOL treaty performance, burning cost, and experience analysis
 */
import { useState } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { Flame, AlertTriangle, IndianRupee, Percent, TrendingUp, Calendar, Shield, Layers } from 'lucide-react';
import { RiPageHeader } from '../shared';

type ViewMode = 'overview' | 'burning_cost' | 'experience';
type TreatyFilter = 'all' | 'cat_xol' | 'risk_xol' | 'stop_loss';

interface XolPerformanceData {
  id: string;
  treatyName: string;
  treatyType: string;
  layer: string;
  capacity: number;
  premium: number;
  roi: number;
  burningCost: number;
  asIfBurningCost: number;
  claimsCount: number;
  claimsAmount: number;
  recoveryRatio: number;
  rateOnLine: number;
}

interface BurningCostData {
  year: string;
  grossPremium: number;
  claimsAmount: number;
  burningCost: number;
  asIfBurningCost: number;
  loadedRate: number;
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
const mockXolPerformance: XolPerformanceData[] = [
  {
    id: 'XOL001',
    treatyName: 'Fire Cat XOL 2024',
    treatyType: 'cat_xol',
    layer: '₹50 Cr xs ₹25 Cr',
    capacity: 500000000,
    premium: 45000000,
    roi: 320,
    burningCost: 2.8,
    asIfBurningCost: 3.2,
    claimsCount: 2,
    claimsAmount: 85000000,
    recoveryRatio: 188.9,
    rateOnLine: 9.0,
  },
  {
    id: 'XOL002',
    treatyName: 'Fire Risk XOL 2024',
    treatyType: 'risk_xol',
    layer: '₹10 Cr xs ₹5 Cr',
    capacity: 100000000,
    premium: 12000000,
    roi: 0,
    burningCost: 1.5,
    asIfBurningCost: 1.8,
    claimsCount: 0,
    claimsAmount: 0,
    recoveryRatio: 0,
    rateOnLine: 12.0,
  },
  {
    id: 'XOL003',
    treatyName: 'Marine Cat XOL 2024',
    treatyType: 'cat_xol',
    layer: '₹25 Cr xs ₹10 Cr',
    capacity: 250000000,
    premium: 28000000,
    roi: 178.6,
    burningCost: 3.5,
    asIfBurningCost: 4.0,
    claimsCount: 1,
    claimsAmount: 50000000,
    recoveryRatio: 178.6,
    rateOnLine: 11.2,
  },
  {
    id: 'XOL004',
    treatyName: 'Motor Stop Loss 2024',
    treatyType: 'stop_loss',
    layer: '20% xs 85% LR',
    capacity: 200000000,
    premium: 18000000,
    roi: 0,
    burningCost: 4.2,
    asIfBurningCost: 4.8,
    claimsCount: 0,
    claimsAmount: 0,
    recoveryRatio: 0,
    rateOnLine: 9.0,
  },
  {
    id: 'XOL005',
    treatyName: 'Engineering Risk XOL 2024',
    treatyType: 'risk_xol',
    layer: '₹15 Cr xs ₹5 Cr',
    capacity: 150000000,
    premium: 15000000,
    roi: 133.3,
    burningCost: 2.2,
    asIfBurningCost: 2.5,
    claimsCount: 1,
    claimsAmount: 20000000,
    recoveryRatio: 133.3,
    rateOnLine: 10.0,
  },
];

const mockBurningCostData: BurningCostData[] = [
  { year: '2019-20', grossPremium: 1200000000, claimsAmount: 42000000, burningCost: 3.5, asIfBurningCost: 4.2, loadedRate: 5.5 },
  { year: '2020-21', grossPremium: 1350000000, claimsAmount: 27000000, burningCost: 2.0, asIfBurningCost: 2.8, loadedRate: 4.0 },
  { year: '2021-22', grossPremium: 1480000000, claimsAmount: 51800000, burningCost: 3.5, asIfBurningCost: 4.0, loadedRate: 5.2 },
  { year: '2022-23', grossPremium: 1620000000, claimsAmount: 32400000, burningCost: 2.0, asIfBurningCost: 2.5, loadedRate: 3.5 },
  { year: '2023-24', grossPremium: 1800000000, claimsAmount: 63000000, burningCost: 3.5, asIfBurningCost: 3.8, loadedRate: 5.0 },
];

export function NonProportionalPerformance() {
  const { t } = useTranslation();
  const [viewMode, setViewMode] = useState<ViewMode>('overview');
  const [treatyFilter, setTreatyFilter] = useState<TreatyFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredData = mockXolPerformance.filter((treaty) => {
    const matchesType = treatyFilter === 'all' || treaty.treatyType === treatyFilter;
    const matchesSearch = treaty.treatyName.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesType && matchesSearch;
  });

  const totalCapacity = filteredData.reduce((sum, t) => sum + t.capacity, 0);
  const totalPremium = filteredData.reduce((sum, t) => sum + t.premium, 0);
  const totalClaims = filteredData.reduce((sum, t) => sum + t.claimsAmount, 0);
  const avgBurningCost = filteredData.length > 0
    ? filteredData.reduce((sum, t) => sum + t.burningCost, 0) / filteredData.length
    : 0;

  const getTreatyTypeLabel = (type: string): { label: string; color: string } => {
    const types: Record<string, { label: string; color: string }> = {
      cat_xol: { label: 'Cat XOL', color: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300' },
      risk_xol: { label: 'Risk XOL', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' },
      stop_loss: { label: 'Stop Loss', color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300' },
    };
    return types[type] || { label: type, color: 'bg-gray-100 text-gray-700' };
  };

  const getRecoveryColor = (ratio: number) => {
    if (ratio === 0) return 'text-gray-500 dark:text-gray-400';
    if (ratio > 100) return 'text-emerald-600 dark:text-emerald-400';
    return 'text-amber-600 dark:text-amber-400';
  };

  const filterOptions = [
    { label: t('reinsurance.filters.all', 'All Types'), value: 'all' },
    { label: t('reinsurance.pages.nonPropPerformance.catXol', 'Cat XOL'), value: 'cat_xol' },
    { label: t('reinsurance.pages.nonPropPerformance.riskXol', 'Risk XOL'), value: 'risk_xol' },
    { label: t('reinsurance.pages.nonPropPerformance.stopLoss', 'Stop Loss'), value: 'stop_loss' },
  ];

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.nonPropPerformance.title', 'Non-Proportional Performance')}
        subtitle={t('reinsurance.pages.nonPropPerformance.subtitle', 'XOL treaty analysis, burning cost, and recovery tracking')}
        icon={Flame}
        searchPlaceholder={t('reinsurance.pages.nonPropPerformance.searchPlaceholder', 'Search XOL treaties...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        filterOptions={filterOptions}
        selectedFilter={treatyFilter}
        onFilterChange={(val) => setTreatyFilter(val as TreatyFilter)}
      />

      {/* View Mode Toggle */}
      <div className="flex gap-2 mb-6">
        {(['overview', 'burning_cost', 'experience'] as ViewMode[]).map((mode) => (
          <button
            key={mode}
            onClick={() => setViewMode(mode)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              viewMode === mode
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-600'
            }`}
          >
            {mode === 'burning_cost' ? 'Burning Cost' : mode.charAt(0).toUpperCase() + mode.slice(1)}
          </button>
        ))}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
              <Layers className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                {formatCurrency(totalCapacity)}
              </div>
              <div className="text-sm text-blue-600 dark:text-blue-400">{t('reinsurance.pages.nonPropPerformance.totalCapacity', 'Total Capacity')}</div>
            </div>
          </div>
        </div>
        <div className="bg-violet-50 dark:bg-violet-900/20 rounded-xl p-4 border border-violet-200 dark:border-violet-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-violet-100 dark:bg-violet-900/50 rounded-lg">
              <IndianRupee className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-violet-700 dark:text-violet-300">
                {formatCurrency(totalPremium)}
              </div>
              <div className="text-sm text-violet-600 dark:text-violet-400">{t('reinsurance.pages.nonPropPerformance.totalPremium', 'Total Premium')}</div>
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
                {avgBurningCost.toFixed(1)}%
              </div>
              <div className="text-sm text-amber-600 dark:text-amber-400">{t('reinsurance.pages.nonPropPerformance.avgBurningCost', 'Avg Burning Cost')}</div>
            </div>
          </div>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 border border-red-200 dark:border-red-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 dark:bg-red-900/50 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-red-700 dark:text-red-300">
                {formatCurrency(totalClaims)}
              </div>
              <div className="text-sm text-red-600 dark:text-red-400">{t('reinsurance.pages.nonPropPerformance.totalRecoveries', 'Total Recoveries')}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Overview Table */}
      {viewMode === 'overview' && (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-slate-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Treaty</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Type</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Layer</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Capacity</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Premium</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">ROL</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Claims</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Recovery</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">ROI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                {filteredData.map((treaty) => {
                  const typeInfo = getTreatyTypeLabel(treaty.treatyType);
                  return (
                    <tr key={treaty.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900 dark:text-white">{treaty.treatyName}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${typeInfo.color}`}>
                          {typeInfo.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-mono text-gray-700 dark:text-gray-300">{treaty.layer}</td>
                      <td className="px-4 py-3 text-sm text-right text-gray-900 dark:text-white">
                        {formatCurrency(treaty.capacity)}
                      </td>
                      <td className="px-4 py-3 text-sm text-right text-gray-900 dark:text-white">
                        {formatCurrency(treaty.premium)}
                      </td>
                      <td className="px-4 py-3 text-sm text-center text-gray-700 dark:text-gray-300">
                        {treaty.rateOnLine.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-sm text-center text-gray-700 dark:text-gray-300">
                        {treaty.claimsCount}
                      </td>
                      <td className={`px-4 py-3 text-sm text-right font-medium ${getRecoveryColor(treaty.recoveryRatio)}`}>
                        {treaty.claimsAmount > 0 ? formatCurrency(treaty.claimsAmount) : '-'}
                      </td>
                      <td className={`px-4 py-3 text-sm text-center font-medium ${getRecoveryColor(treaty.roi)}`}>
                        {treaty.roi > 0 ? `${treaty.roi.toFixed(1)}%` : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Burning Cost Analysis */}
      {viewMode === 'burning_cost' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
            <div className="p-4 border-b border-gray-200 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary-600" />
                <h3 className="font-medium text-gray-900 dark:text-white">5-Year Burning Cost Analysis - Fire Cat XOL</h3>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-slate-700">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Year</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Gross Premium</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Claims Amount</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Burning Cost</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">As-If BC</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Loaded Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                  {mockBurningCostData.map((year) => (
                    <tr key={year.year} className="hover:bg-gray-50 dark:hover:bg-slate-700/50">
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{year.year}</td>
                      <td className="px-4 py-3 text-sm text-right text-gray-900 dark:text-white">
                        {formatCurrency(year.grossPremium)}
                      </td>
                      <td className="px-4 py-3 text-sm text-right text-gray-900 dark:text-white">
                        {formatCurrency(year.claimsAmount)}
                      </td>
                      <td className="px-4 py-3 text-sm text-center text-gray-700 dark:text-gray-300">
                        {year.burningCost.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-sm text-center text-amber-600 dark:text-amber-400">
                        {year.asIfBurningCost.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-sm text-center font-medium text-primary-600 dark:text-primary-400">
                        {year.loadedRate.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-100 dark:bg-slate-700">
                  <tr className="font-medium">
                    <td className="px-4 py-3 text-gray-900 dark:text-white">5-Year Average</td>
                    <td className="px-4 py-3 text-right text-gray-900 dark:text-white">
                      {formatCurrency(mockBurningCostData.reduce((s, y) => s + y.grossPremium, 0) / 5)}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-900 dark:text-white">
                      {formatCurrency(mockBurningCostData.reduce((s, y) => s + y.claimsAmount, 0) / 5)}
                    </td>
                    <td className="px-4 py-3 text-center text-gray-700 dark:text-gray-300">
                      {(mockBurningCostData.reduce((s, y) => s + y.burningCost, 0) / 5).toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-center text-amber-600 dark:text-amber-400">
                      {(mockBurningCostData.reduce((s, y) => s + y.asIfBurningCost, 0) / 5).toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-center font-medium text-primary-600 dark:text-primary-400">
                      {(mockBurningCostData.reduce((s, y) => s + y.loadedRate, 0) / 5).toFixed(1)}%
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Burning Cost Formula Card */}
          <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
            <h4 className="font-medium text-gray-900 dark:text-white mb-4">Burning Cost Calculation</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
              <div className="bg-white dark:bg-slate-700 rounded-lg p-4">
                <div className="text-gray-500 dark:text-gray-400 mb-2">Pure Burning Cost</div>
                <div className="font-mono text-gray-900 dark:text-white">= Claims / Subject Premium</div>
                <div className="mt-2 text-primary-600 dark:text-primary-400 font-medium">Current: 2.9%</div>
              </div>
              <div className="bg-white dark:bg-slate-700 rounded-lg p-4">
                <div className="text-gray-500 dark:text-gray-400 mb-2">As-If Burning Cost</div>
                <div className="font-mono text-gray-900 dark:text-white">= Indexed Claims / Current Premium</div>
                <div className="mt-2 text-amber-600 dark:text-amber-400 font-medium">Current: 3.5%</div>
              </div>
              <div className="bg-white dark:bg-slate-700 rounded-lg p-4">
                <div className="text-gray-500 dark:text-gray-400 mb-2">Loaded Rate</div>
                <div className="font-mono text-gray-900 dark:text-white">= As-If BC × Load Factor</div>
                <div className="mt-2 text-emerald-600 dark:text-emerald-400 font-medium">Recommended: 4.7%</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Experience Analysis */}
      {viewMode === 'experience' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Large Loss Experience */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
              <div className="p-4 border-b border-gray-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                  <h3 className="font-medium text-gray-900 dark:text-white">Large Loss Experience (Last 5 Years)</h3>
                </div>
              </div>
              <div className="p-4 space-y-4">
                {[
                  { date: '15 Mar 2024', event: 'Cyclone Biparjoy', amount: 85000000, treaty: 'Fire Cat XOL' },
                  { date: '22 Jun 2023', event: 'Warehouse Fire - Mumbai', amount: 50000000, treaty: 'Marine Cat XOL' },
                  { date: '08 Oct 2022', event: 'Factory Explosion - Pune', amount: 20000000, treaty: 'Engg Risk XOL' },
                  { date: '18 Aug 2021', event: 'Flood - Chennai', amount: 51800000, treaty: 'Fire Cat XOL' },
                ].map((loss, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-700 rounded-lg">
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">{loss.event}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {loss.date} • {loss.treaty}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium text-red-600 dark:text-red-400">{formatCurrency(loss.amount)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recovery Summary */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
              <div className="p-4 border-b border-gray-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-emerald-500" />
                  <h3 className="font-medium text-gray-900 dark:text-white">Recovery Summary by Treaty Type</h3>
                </div>
              </div>
              <div className="p-4 space-y-4">
                {[
                  { type: 'Cat XOL', premium: 73000000, recovery: 135000000, ratio: 184.9, color: 'red' },
                  { type: 'Risk XOL', premium: 27000000, recovery: 20000000, ratio: 74.1, color: 'blue' },
                  { type: 'Stop Loss', premium: 18000000, recovery: 0, ratio: 0, color: 'purple' },
                ].map((item, idx) => (
                  <div key={idx} className="p-3 bg-gray-50 dark:bg-slate-700 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-gray-900 dark:text-white">{item.type}</span>
                      <span className={`text-sm font-medium ${
                        item.ratio > 100 ? 'text-emerald-600 dark:text-emerald-400' :
                        item.ratio > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-gray-500'
                      }`}>
                        {item.ratio > 0 ? `${item.ratio.toFixed(1)}% ROI` : 'No Claims'}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500 dark:text-gray-400">Premium: {formatCurrency(item.premium)}</span>
                      <span className="text-gray-500 dark:text-gray-400">Recovery: {formatCurrency(item.recovery)}</span>
                    </div>
                    <div className="mt-2 h-2 bg-gray-200 dark:bg-slate-600 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          item.ratio > 100 ? 'bg-emerald-500' : item.ratio > 0 ? 'bg-amber-500' : 'bg-gray-300'
                        }`}
                        style={{ width: `${Math.min(item.ratio, 200) / 2}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Event Frequency Analysis */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-5 h-5 text-primary-600" />
              <h3 className="font-medium text-gray-900 dark:text-white">Event Frequency Analysis</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                { period: '2024-25 YTD', catEvents: 1, riskEvents: 1, total: 2 },
                { period: '2023-24', catEvents: 1, riskEvents: 0, total: 1 },
                { period: '2022-23', catEvents: 0, riskEvents: 1, total: 1 },
                { period: '2021-22', catEvents: 2, riskEvents: 0, total: 2 },
              ].map((period, idx) => (
                <div key={idx} className="bg-gray-50 dark:bg-slate-700 rounded-lg p-4 text-center">
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">{period.period}</div>
                  <div className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{period.total}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    Cat: {period.catEvents} | Risk: {period.riskEvents}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default NonProportionalPerformance;
