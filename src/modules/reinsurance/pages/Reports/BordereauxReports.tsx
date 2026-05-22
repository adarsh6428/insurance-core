/**
 * Bordereau Reports Page
 * Premium and claims bordereaux generation
 */
import { useState } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { FileText, Download, Calendar, Building2, Send, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { RiPageHeader, RiStatusBadge } from '../shared';

type BordereauType = 'all' | 'premium' | 'claims' | 'commission';
type BordereauStatus = 'all' | 'draft' | 'pending' | 'sent' | 'confirmed';

interface BordereauRecord {
  id: string;
  bordereauNumber: string;
  type: 'premium' | 'claims' | 'commission';
  treatyName: string;
  reinsurerName: string;
  period: string;
  recordCount: number;
  totalAmount: number;
  currency: string;
  status: 'draft' | 'pending' | 'sent' | 'confirmed';
  createdAt: string;
  sentAt?: string;
  confirmedAt?: string;
}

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

// Mock data
const mockBordereaux: BordereauRecord[] = [
  {
    id: 'BDX001',
    bordereauNumber: 'PRM-2024-Q4-001',
    type: 'premium',
    treatyName: 'Fire QS 2024',
    reinsurerName: 'Swiss Re',
    period: 'Oct 2024',
    recordCount: 1245,
    totalAmount: 285000000,
    currency: 'INR',
    status: 'sent',
    createdAt: '2024-11-01',
    sentAt: '2024-11-03',
  },
  {
    id: 'BDX002',
    bordereauNumber: 'CLM-2024-Q4-001',
    type: 'claims',
    treatyName: 'Fire QS 2024',
    reinsurerName: 'Swiss Re',
    period: 'Oct 2024',
    recordCount: 89,
    totalAmount: 128000000,
    currency: 'INR',
    status: 'pending',
    createdAt: '2024-11-02',
  },
  {
    id: 'BDX003',
    bordereauNumber: 'PRM-2024-Q4-002',
    type: 'premium',
    treatyName: 'Marine Surplus 2024',
    reinsurerName: 'Munich Re',
    period: 'Oct 2024',
    recordCount: 892,
    totalAmount: 206000000,
    currency: 'INR',
    status: 'confirmed',
    createdAt: '2024-11-01',
    sentAt: '2024-11-02',
    confirmedAt: '2024-11-05',
  },
  {
    id: 'BDX004',
    bordereauNumber: 'COM-2024-Q4-001',
    type: 'commission',
    treatyName: 'Fire QS 2024',
    reinsurerName: 'Swiss Re',
    period: 'Q3 2024',
    recordCount: 3567,
    totalAmount: 92625000,
    currency: 'INR',
    status: 'confirmed',
    createdAt: '2024-10-05',
    sentAt: '2024-10-06',
    confirmedAt: '2024-10-12',
  },
  {
    id: 'BDX005',
    bordereauNumber: 'PRM-2024-Q4-003',
    type: 'premium',
    treatyName: 'Engineering QS 2024',
    reinsurerName: 'Hannover Re',
    period: 'Oct 2024',
    recordCount: 456,
    totalAmount: 150000000,
    currency: 'INR',
    status: 'draft',
    createdAt: '2024-11-05',
  },
];

export function BordereauxReports() {
  const { t } = useTranslation();
  const [typeFilter, setTypeFilter] = useState<BordereauType>('all');
  const [statusFilter, setStatusFilter] = useState<BordereauStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredBordereaux = mockBordereaux.filter((bdx) => {
    const matchesType = typeFilter === 'all' || bdx.type === typeFilter;
    const matchesStatus = statusFilter === 'all' || bdx.status === statusFilter;
    const matchesSearch = bdx.bordereauNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      bdx.treatyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      bdx.reinsurerName.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesType && matchesStatus && matchesSearch;
  });

  const getTypeLabel = (type: string): { label: string; color: string } => {
    const types: Record<string, { label: string; color: string }> = {
      premium: { label: t('reinsurance.common.premium', 'Premium'), color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' },
      claims: { label: t('reinsurance.common.claims', 'Claims'), color: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300' },
      commission: { label: t('reinsurance.common.commission', 'Commission'), color: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' },
    };
    return types[type] || { label: type, color: 'bg-gray-100 text-gray-700' };
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'draft':
        return <Clock className="w-4 h-4 text-gray-400 dark:text-gray-500" />;
      case 'pending':
        return <AlertCircle className="w-4 h-4 text-amber-500" />;
      case 'sent':
        return <Send className="w-4 h-4 text-blue-500" />;
      case 'confirmed':
        return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      default:
        return null;
    }
  };

  const typeFilterOptions = [
    { label: t('reinsurance.pages.bordereaux.allTypes', 'All Types'), value: 'all' },
    { label: t('reinsurance.common.premium', 'Premium'), value: 'premium' },
    { label: t('reinsurance.common.claims', 'Claims'), value: 'claims' },
    { label: t('reinsurance.common.commission', 'Commission'), value: 'commission' },
  ];

  const draftCount = mockBordereaux.filter(b => b.status === 'draft').length;
  const pendingCount = mockBordereaux.filter(b => b.status === 'pending').length;
  const sentCount = mockBordereaux.filter(b => b.status === 'sent').length;
  const confirmedCount = mockBordereaux.filter(b => b.status === 'confirmed').length;

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.bordereaux.title', 'Bordereaux Reports')}
        subtitle={t('reinsurance.pages.bordereaux.subtitle', 'Generate and manage premium, claims, and commission bordereaux')}
        icon={FileText}
        searchPlaceholder={t('reinsurance.pages.bordereaux.searchPlaceholder', 'Search bordereaux...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => {}}
        addLabel={t('reinsurance.pages.bordereaux.generate', 'Generate Bordereau')}
        filterOptions={typeFilterOptions}
        selectedFilter={typeFilter}
        onFilterChange={(val) => setTypeFilter(val as BordereauType)}
      />

      {/* Status Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <button
          onClick={() => setStatusFilter('draft')}
          className={`rounded-xl p-4 border transition-all ${
            statusFilter === 'draft'
              ? 'bg-gray-100 dark:bg-slate-700 border-primary-500 ring-2 ring-slate-500'
              : 'bg-gray-50 dark:bg-slate-800/50 border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-100 dark:bg-slate-700 rounded-lg">
              <Clock className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            </div>
            <div className="text-left">
              <div className="text-2xl font-bold text-gray-700 dark:text-gray-300">{draftCount}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">{t('reinsurance.filters.draft', 'Draft')}</div>
            </div>
          </div>
        </button>
        <button
          onClick={() => setStatusFilter('pending')}
          className={`rounded-xl p-4 border transition-all ${
            statusFilter === 'pending'
              ? 'bg-amber-100 dark:bg-amber-900/30 border-primary-500 ring-2 ring-slate-500'
              : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 hover:border-amber-300 dark:hover:border-amber-600'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/50 rounded-lg">
              <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="text-left">
              <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">{pendingCount}</div>
              <div className="text-sm text-amber-600 dark:text-amber-400">{t('reinsurance.pages.bordereaux.pendingReview', 'Pending Review')}</div>
            </div>
          </div>
        </button>
        <button
          onClick={() => setStatusFilter('sent')}
          className={`rounded-xl p-4 border transition-all ${
            statusFilter === 'sent'
              ? 'bg-blue-100 dark:bg-blue-900/30 border-primary-500 ring-2 ring-slate-500'
              : 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 hover:border-blue-300 dark:hover:border-blue-600'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
              <Send className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="text-left">
              <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">{sentCount}</div>
              <div className="text-sm text-blue-600 dark:text-blue-400">{t('reinsurance.filters.sent', 'Sent')}</div>
            </div>
          </div>
        </button>
        <button
          onClick={() => setStatusFilter('confirmed')}
          className={`rounded-xl p-4 border transition-all ${
            statusFilter === 'confirmed'
              ? 'bg-emerald-100 dark:bg-emerald-900/30 border-primary-500 ring-2 ring-slate-500'
              : 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 hover:border-emerald-300 dark:hover:border-emerald-600'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="text-left">
              <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{confirmedCount}</div>
              <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.filters.confirmed', 'Confirmed')}</div>
            </div>
          </div>
        </button>
      </div>

      {/* Clear filter button */}
      {statusFilter !== 'all' && (
        <div className="mb-4">
          <button
            onClick={() => setStatusFilter('all')}
            className="text-sm text-primary-600 hover:text-primary-700"
          >
            {t('reinsurance.common.clearStatusFilter', 'Clear status filter')}
          </button>
        </div>
      )}

      {/* Bordereaux Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-slate-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.bordereaux.bordereauNumber', 'Bordereau #')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.type', 'Type')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.treaties.treaty', 'Treaty')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.reinsurer', 'Reinsurer')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.period', 'Period')}</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.bordereaux.records', 'Records')}</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.amount', 'Amount')}</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.status', 'Status')}</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.actions', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
              {filteredBordereaux.map((bdx) => {
                const typeInfo = getTypeLabel(bdx.type);
                return (
                  <tr key={bdx.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50">
                    <td className="px-4 py-3">
                      <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
                        {bdx.bordereauNumber}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${typeInfo.color}`}>
                        {typeInfo.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{bdx.treatyName}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                        <span className="text-sm text-gray-900 dark:text-white">{bdx.reinsurerName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                        <span className="text-sm text-gray-700 dark:text-gray-300">{bdx.period}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-right text-gray-700 dark:text-gray-300">
                      {bdx.recordCount.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-sm text-right font-medium text-gray-900 dark:text-white">
                      {formatCurrency(bdx.totalAmount, bdx.currency)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {getStatusIcon(bdx.status)}
                        <RiStatusBadge status={bdx.status} />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button className="p-1.5 text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-700 rounded transition-colors">
                          <Download className="w-4 h-4" />
                        </button>
                        {bdx.status === 'draft' && (
                          <button className="px-2 py-1 text-xs font-medium text-primary-600 hover:text-primary-700 hover:bg-primary-50 dark:hover:bg-slate-700 rounded transition-colors">
                            {t('reinsurance.common.submit', 'Submit')}
                          </button>
                        )}
                        {bdx.status === 'pending' && (
                          <button className="px-2 py-1 text-xs font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors">
                            {t('reinsurance.common.send', 'Send')}
                          </button>
                        )}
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

export default BordereauxReports;
