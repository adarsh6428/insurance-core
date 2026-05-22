/**
 * GL Reports Page
 * General Ledger and Journal reports for reinsurance
 */
import { useState } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { BookOpen, Download, Calendar, IndianRupee, FileSpreadsheet, Filter } from 'lucide-react';
import { RiPageHeader } from '../shared';
import { Select } from '@/components/ui';

type ReportType = 'ledger' | 'journal' | 'trial_balance' | 'account_statement';
type PeriodType = 'monthly' | 'quarterly' | 'yearly' | 'custom';

interface GlAccount {
  accountCode: string;
  accountName: string;
  accountType: 'asset' | 'liability' | 'income' | 'expense';
  openingBalance: number;
  debits: number;
  credits: number;
  closingBalance: number;
}

const formatCurrency = (value: number): string => {
  const absValue = Math.abs(value);
  if (absValue >= 10000000) {
    return `₹${(value / 10000000).toFixed(2)} Cr`;
  }
  if (absValue >= 100000) {
    return `₹${(value / 100000).toFixed(2)} L`;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

// Mock GL Accounts
const mockGlAccounts: GlAccount[] = [
  {
    accountCode: '2100',
    accountName: 'Reinsurance Premium Payable',
    accountType: 'liability',
    openingBalance: -450000000,
    debits: 380000000,
    credits: 520000000,
    closingBalance: -590000000,
  },
  {
    accountCode: '1200',
    accountName: 'Reinsurance Claims Receivable',
    accountType: 'asset',
    openingBalance: 280000000,
    debits: 155000000,
    credits: 120000000,
    closingBalance: 315000000,
  },
  {
    accountCode: '1210',
    accountName: 'RI Commission Receivable',
    accountType: 'asset',
    openingBalance: 85000000,
    debits: 92000000,
    credits: 75000000,
    closingBalance: 102000000,
  },
  {
    accountCode: '4100',
    accountName: 'Premium Ceded',
    accountType: 'expense',
    openingBalance: 0,
    debits: 2240000000,
    credits: 0,
    closingBalance: 2240000000,
  },
  {
    accountCode: '5100',
    accountName: 'Claims Recovered',
    accountType: 'income',
    openingBalance: 0,
    debits: 0,
    credits: 1105000000,
    closingBalance: -1105000000,
  },
  {
    accountCode: '5200',
    accountName: 'Commission Earned',
    accountType: 'income',
    openingBalance: 0,
    debits: 0,
    credits: 665000000,
    closingBalance: -665000000,
  },
  {
    accountCode: '2150',
    accountName: 'UPR Reserve',
    accountType: 'liability',
    openingBalance: -2650000000,
    debits: 2650000000,
    credits: 2850000000,
    closingBalance: -2850000000,
  },
  {
    accountCode: '2160',
    accountName: 'Outstanding Loss Reserve',
    accountType: 'liability',
    openingBalance: -1180000000,
    debits: 1180000000,
    credits: 1250000000,
    closingBalance: -1250000000,
  },
];

export function GlReports() {
  const { t } = useTranslation();
  const [reportType, setReportType] = useState<ReportType>('trial_balance');
  const [periodType, setPeriodType] = useState<PeriodType>('monthly');
  const [searchTerm, setSearchTerm] = useState('');
  const [accountTypeFilter, setAccountTypeFilter] = useState<string>('all');

  const filteredAccounts = mockGlAccounts.filter((account) => {
    const matchesSearch = account.accountCode.includes(searchTerm) ||
      account.accountName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = accountTypeFilter === 'all' || account.accountType === accountTypeFilter;
    return matchesSearch && matchesType;
  });

  const totalDebits = filteredAccounts.reduce((sum, a) => sum + a.debits, 0);
  const totalCredits = filteredAccounts.reduce((sum, a) => sum + a.credits, 0);

  const getAccountTypeColor = (type: string) => {
    switch (type) {
      case 'asset':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300';
      case 'liability':
        return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300';
      case 'income':
        return 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300';
      case 'expense':
        return 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300';
      default:
        return 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300';
    }
  };

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.glReports.title', 'GL Reports')}
        subtitle={t('reinsurance.pages.glReports.subtitle', 'General Ledger, Journal, and Trial Balance reports')}
        icon={BookOpen}
        searchPlaceholder={t('reinsurance.pages.glReports.searchPlaceholder', 'Search accounts...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
      />

      {/* Report Type Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {([
          { key: 'trial_balance', label: t('reinsurance.pages.glReports.trialBalance', 'Trial Balance') },
          { key: 'ledger', label: t('reinsurance.pages.glReports.accountLedger', 'Account Ledger') },
          { key: 'journal', label: t('reinsurance.pages.glReports.journalRegister', 'Journal Register') },
          { key: 'account_statement', label: t('reinsurance.pages.glReports.accountStatement', 'Account Statement') },
        ] as { key: ReportType; label: string }[]).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setReportType(tab.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              reportType === tab.key
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-600'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <Select
            value={periodType}
            onChange={(value) => setPeriodType(value as PeriodType)}
            options={[
              { value: 'monthly', label: t('reinsurance.pages.glReports.oct2024', 'Oct 2024') },
              { value: 'quarterly', label: t('reinsurance.pages.glReports.q3_2024', 'Q3 2024') },
              { value: 'yearly', label: t('reinsurance.pages.glReports.fy2024_25', 'FY 2024-25') },
              { value: 'custom', label: t('reinsurance.common.customRange', 'Custom Range') },
            ]}
            size="sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-400 dark:text-gray-500" />
          <Select
            value={accountTypeFilter}
            onChange={(value) => setAccountTypeFilter(value as string)}
            options={[
              { value: 'all', label: t('reinsurance.pages.glReports.allAccountTypes', 'All Account Types') },
              { value: 'asset', label: t('reinsurance.pages.glReports.assets', 'Assets') },
              { value: 'liability', label: t('reinsurance.pages.glReports.liabilities', 'Liabilities') },
              { value: 'income', label: t('reinsurance.pages.glReports.income', 'Income') },
              { value: 'expense', label: t('reinsurance.pages.glReports.expenses', 'Expenses') },
            ]}
            size="sm"
          />
        </div>
        <div className="flex-1" />
        <button className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors">
          <Download className="w-4 h-4" />
          {t('reinsurance.common.export', 'Export')}
        </button>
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
                {formatCurrency(totalDebits)}
              </div>
              <div className="text-sm text-blue-600 dark:text-blue-400">{t('reinsurance.pages.glReports.totalDebits', 'Total Debits')}</div>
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
                {formatCurrency(totalCredits)}
              </div>
              <div className="text-sm text-emerald-600 dark:text-emerald-400">{t('reinsurance.pages.glReports.totalCredits', 'Total Credits')}</div>
            </div>
          </div>
        </div>
        <div className="bg-violet-50 dark:bg-violet-900/20 rounded-xl p-4 border border-violet-200 dark:border-violet-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-violet-100 dark:bg-violet-900/50 rounded-lg">
              <FileSpreadsheet className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-violet-700 dark:text-violet-300">
                {filteredAccounts.length}
              </div>
              <div className="text-sm text-violet-600 dark:text-violet-400">{t('reinsurance.pages.glReports.activeAccounts', 'Active Accounts')}</div>
            </div>
          </div>
        </div>
        <div className={`rounded-xl p-4 border ${
          Math.abs(totalDebits - totalCredits) < 1
            ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800'
            : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              Math.abs(totalDebits - totalCredits) < 1
                ? 'bg-emerald-100 dark:bg-emerald-900/50'
                : 'bg-red-100 dark:bg-red-900/50'
            }`}>
              <BookOpen className={`w-5 h-5 ${
                Math.abs(totalDebits - totalCredits) < 1
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`} />
            </div>
            <div>
              <div className={`text-2xl font-bold ${
                Math.abs(totalDebits - totalCredits) < 1
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-red-700 dark:text-red-300'
              }`}>
                {Math.abs(totalDebits - totalCredits) < 1 ? t('reinsurance.pages.glReports.balanced', 'Balanced') : formatCurrency(totalDebits - totalCredits)}
              </div>
              <div className={`text-sm ${
                Math.abs(totalDebits - totalCredits) < 1
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}>
                {t('reinsurance.pages.glReports.difference', 'Difference')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Trial Balance Table */}
      {reportType === 'trial_balance' && (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary-600" />
              <h3 className="font-medium text-gray-900 dark:text-white">{t('reinsurance.pages.glReports.trialBalanceTitle', 'Trial Balance - October 2024')}</h3>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-slate-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.code', 'Code')}</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.glReports.accountName', 'Account Name')}</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.common.type', 'Type')}</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.glReports.opening', 'Opening')}</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.glReports.debits', 'Debits')}</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.glReports.credits', 'Credits')}</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('reinsurance.pages.glReports.closing', 'Closing')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                {filteredAccounts.map((account) => (
                  <tr key={account.accountCode} className="hover:bg-gray-50 dark:hover:bg-slate-700/50">
                    <td className="px-4 py-3 font-mono text-sm font-medium text-gray-900 dark:text-white">
                      {account.accountCode}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{account.accountName}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize ${getAccountTypeColor(account.accountType)}`}>
                        {account.accountType}
                      </span>
                    </td>
                    <td className={`px-4 py-3 text-sm text-right font-mono ${
                      account.openingBalance >= 0 ? 'text-gray-900 dark:text-white' : 'text-red-600 dark:text-red-400'
                    }`}>
                      {formatCurrency(Math.abs(account.openingBalance))}
                      {account.openingBalance < 0 && ' Cr'}
                    </td>
                    <td className="px-4 py-3 text-sm text-right font-mono text-gray-900 dark:text-white">
                      {account.debits > 0 ? formatCurrency(account.debits) : '-'}
                    </td>
                    <td className="px-4 py-3 text-sm text-right font-mono text-gray-900 dark:text-white">
                      {account.credits > 0 ? formatCurrency(account.credits) : '-'}
                    </td>
                    <td className={`px-4 py-3 text-sm text-right font-mono font-medium ${
                      account.closingBalance >= 0 ? 'text-gray-900 dark:text-white' : 'text-red-600 dark:text-red-400'
                    }`}>
                      {formatCurrency(Math.abs(account.closingBalance))}
                      {account.closingBalance < 0 && ' Cr'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-100 dark:bg-slate-700">
                <tr className="font-medium">
                  <td colSpan={4} className="px-4 py-3 text-right text-gray-900 dark:text-white">{t('reinsurance.common.total', 'Total')}</td>
                  <td className="px-4 py-3 text-right font-mono text-gray-900 dark:text-white">
                    {formatCurrency(totalDebits)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-gray-900 dark:text-white">
                    {formatCurrency(totalCredits)}
                  </td>
                  <td className="px-4 py-3" />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Other report types - placeholder */}
      {reportType !== 'trial_balance' && (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-8 text-center">
          <BookOpen className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            {reportType === 'ledger' && t('reinsurance.pages.glReports.accountLedger', 'Account Ledger')}
            {reportType === 'journal' && t('reinsurance.pages.glReports.journalRegister', 'Journal Register')}
            {reportType === 'account_statement' && t('reinsurance.pages.glReports.accountStatement', 'Account Statement')}
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            {t('reinsurance.pages.glReports.selectAccountPrompt', 'Select an account and period to generate the report')}
          </p>
          <div className="flex justify-center gap-4">
            <Select
              value=""
              onChange={() => {}}
              options={mockGlAccounts.map((a) => ({
                value: a.accountCode,
                label: `${a.accountCode} - ${a.accountName}`,
              }))}
              placeholder={t('reinsurance.pages.glReports.selectAccount', 'Select Account...')}
              size="md"
              className="max-w-xs"
            />
            <button className="btn-primary">
              {t('reinsurance.common.generateReport', 'Generate Report')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default GlReports;
