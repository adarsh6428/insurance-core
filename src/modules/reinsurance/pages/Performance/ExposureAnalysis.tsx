/**
 * Exposure Analysis Page
 * Displays exposure analysis by territory, LOB, and treaty
 */
import { useState } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { BarChart3, MapPin, TrendingUp, Building2, Shield, AlertTriangle, PieChart } from 'lucide-react';
import {
  RiPageHeader,
} from '../shared';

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

// Mock exposure data
const exposureByTerritory = [
  { territory: 'Western India', exposure: 5500000000, retention: 2750000000, cession: 2750000000, pml: 550000000 },
  { territory: 'Northern India', exposure: 4200000000, retention: 2100000000, cession: 2100000000, pml: 420000000 },
  { territory: 'Southern India', exposure: 3800000000, retention: 1900000000, cession: 1900000000, pml: 380000000 },
  { territory: 'Eastern India', exposure: 2500000000, retention: 1250000000, cession: 1250000000, pml: 250000000 },
];

const exposureByLob = [
  { lob: 'Fire', exposure: 8000000000, retention: 4000000000, cession: 4000000000, treaties: 5 },
  { lob: 'Engineering', exposure: 4500000000, retention: 2250000000, cession: 2250000000, treaties: 3 },
  { lob: 'Marine', exposure: 2000000000, retention: 1000000000, cession: 1000000000, treaties: 2 },
  { lob: 'Motor OD', exposure: 1500000000, retention: 750000000, cession: 750000000, treaties: 2 },
];

const topExposures = [
  { insured: 'ABC Industries Pvt Ltd', si: 2500000000, retention: 500000000, cession: 2000000000, territory: 'Western India' },
  { insured: 'XYZ Manufacturing Corp', si: 1800000000, retention: 360000000, cession: 1440000000, territory: 'Northern India' },
  { insured: 'PQR Steel Works', si: 1500000000, retention: 300000000, cession: 1200000000, territory: 'Western India' },
  { insured: 'LMN Power Plants', si: 1200000000, retention: 240000000, cession: 960000000, territory: 'Southern India' },
  { insured: 'DEF Textiles Ltd', si: 1000000000, retention: 200000000, cession: 800000000, territory: 'Eastern India' },
];

type ViewMode = 'territory' | 'lob' | 'top';

export function ExposureAnalysis() {
  const { t } = useTranslation();
  const [viewMode, setViewMode] = useState<ViewMode>('territory');

  const totalExposure = exposureByTerritory.reduce((sum, t) => sum + t.exposure, 0);
  const totalRetention = exposureByTerritory.reduce((sum, t) => sum + t.retention, 0);
  const totalCession = exposureByTerritory.reduce((sum, t) => sum + t.cession, 0);
  const totalPML = exposureByTerritory.reduce((sum, t) => sum + t.pml, 0);

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.exposureAnalysis.title', 'Exposure Analysis')}
        subtitle={t('reinsurance.pages.exposureAnalysis.subtitle', 'Analyze exposure by territory, LOB, and largest risks')}
        icon={BarChart3}
        searchPlaceholder={t('reinsurance.common.search', 'Search...')}
        searchValue=""
        onSearchChange={() => {}}
        onRefresh={() => {}}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
              <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                {formatCurrency(totalExposure)}
              </div>
              <div className="text-sm text-blue-600 dark:text-blue-400">{t('reinsurance.pages.exposureAnalysis.totalExposure', 'Total Exposure')}</div>
            </div>
          </div>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
              <Building2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                {formatCurrency(totalRetention)}
              </div>
              <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.pages.exposureAnalysis.netRetention', 'Net Retention')}</div>
            </div>
          </div>
        </div>
        <div className="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-4 border border-purple-200 dark:border-purple-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/50 rounded-lg">
              <TrendingUp className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-purple-700 dark:text-purple-300">
                {formatCurrency(totalCession)}
              </div>
              <div className="text-sm text-purple-600 dark:text-purple-400">{t('reinsurance.pages.exposureAnalysis.totalCession', 'Total Cession')}</div>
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
                {formatCurrency(totalPML)}
              </div>
              <div className="text-sm text-red-600 dark:text-red-400">{t('reinsurance.pages.exposureAnalysis.estPml', 'Est. PML')}</div>
            </div>
          </div>
        </div>
      </div>

      {/* View Toggle */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setViewMode('territory')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            viewMode === 'territory'
              ? 'bg-primary-100 dark:bg-slate-700 text-primary-700 dark:text-primary-300'
              : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-700'
          }`}
        >
          <MapPin className="w-4 h-4" />
          {t('reinsurance.pages.exposureAnalysis.byTerritory', 'By Territory')}
        </button>
        <button
          onClick={() => setViewMode('lob')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            viewMode === 'lob'
              ? 'bg-primary-100 dark:bg-slate-700 text-primary-700 dark:text-primary-300'
              : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-700'
          }`}
        >
          <PieChart className="w-4 h-4" />
          {t('reinsurance.pages.exposureAnalysis.byLob', 'By LOB')}
        </button>
        <button
          onClick={() => setViewMode('top')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            viewMode === 'top'
              ? 'bg-primary-100 dark:bg-slate-700 text-primary-700 dark:text-primary-300'
              : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-700'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          {t('reinsurance.pages.exposureAnalysis.topExposures', 'Top Exposures')}
        </button>
      </div>

      {/* Data Tables */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
        {viewMode === 'territory' && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-slate-900/50">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">Territory</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700 dark:text-gray-300">Gross Exposure</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700 dark:text-gray-300">Retention</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700 dark:text-gray-300">Cession</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700 dark:text-gray-300">PML</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700 dark:text-gray-300">%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                {exposureByTerritory.map((row, idx) => (
                  <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                          <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        </div>
                        <span className="font-medium text-gray-900 dark:text-white">{row.territory}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-gray-900 dark:text-white">{formatCurrency(row.exposure)}</td>
                    <td className="px-6 py-4 text-right text-emerald-600 dark:text-emerald-400">{formatCurrency(row.retention)}</td>
                    <td className="px-6 py-4 text-right text-purple-600 dark:text-purple-400">{formatCurrency(row.cession)}</td>
                    <td className="px-6 py-4 text-right text-red-600 dark:text-red-400">{formatCurrency(row.pml)}</td>
                    <td className="px-6 py-4 text-right text-gray-500 dark:text-gray-400">
                      {((row.exposure / totalExposure) * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-100 dark:bg-slate-900">
                <tr className="font-bold">
                  <td className="px-6 py-4 text-gray-900 dark:text-white">Total</td>
                  <td className="px-6 py-4 text-right text-gray-900 dark:text-white">{formatCurrency(totalExposure)}</td>
                  <td className="px-6 py-4 text-right text-emerald-600 dark:text-emerald-400">{formatCurrency(totalRetention)}</td>
                  <td className="px-6 py-4 text-right text-purple-600 dark:text-purple-400">{formatCurrency(totalCession)}</td>
                  <td className="px-6 py-4 text-right text-red-600 dark:text-red-400">{formatCurrency(totalPML)}</td>
                  <td className="px-6 py-4 text-right text-gray-500 dark:text-gray-400">100%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {viewMode === 'lob' && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-slate-900/50">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">Line of Business</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700 dark:text-gray-300">Gross Exposure</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700 dark:text-gray-300">Retention</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700 dark:text-gray-300">Cession</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700 dark:text-gray-300">Treaties</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700 dark:text-gray-300">Cession %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                {exposureByLob.map((row, idx) => (
                  <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg">
                          <PieChart className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <span className="font-medium text-gray-900 dark:text-white">{row.lob}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-gray-900 dark:text-white">{formatCurrency(row.exposure)}</td>
                    <td className="px-6 py-4 text-right text-emerald-600 dark:text-emerald-400">{formatCurrency(row.retention)}</td>
                    <td className="px-6 py-4 text-right text-purple-600 dark:text-purple-400">{formatCurrency(row.cession)}</td>
                    <td className="px-6 py-4 text-right text-gray-900 dark:text-white">{row.treaties}</td>
                    <td className="px-6 py-4 text-right text-gray-500 dark:text-gray-400">
                      {((row.cession / row.exposure) * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {viewMode === 'top' && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-slate-900/50">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">#</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">Insured</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">Territory</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700 dark:text-gray-300">Sum Insured</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700 dark:text-gray-300">Retention</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700 dark:text-gray-300">Cession</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                {topExposures.map((row, idx) => (
                  <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                    <td className="px-6 py-4 text-gray-500 dark:text-gray-400">{idx + 1}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                          <Building2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        </div>
                        <span className="font-medium text-gray-900 dark:text-white">{row.insured}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-700 dark:text-gray-300">{row.territory}</td>
                    <td className="px-6 py-4 text-right font-medium text-gray-900 dark:text-white">{formatCurrency(row.si)}</td>
                    <td className="px-6 py-4 text-right text-emerald-600 dark:text-emerald-400">{formatCurrency(row.retention)}</td>
                    <td className="px-6 py-4 text-right text-purple-600 dark:text-purple-400">{formatCurrency(row.cession)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default ExposureAnalysis;
