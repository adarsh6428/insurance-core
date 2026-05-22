/**
 * ExistingLimitsSection - Display configured limits in edit mode
 */
import React from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { Shield, AlertCircle } from 'lucide-react';
import { FormSection } from '@/components/ui';
import type { FinancialAccountLimit } from '@/types/financialInstruments.types';

// Extended limit type with internal tracking properties
interface DisplayLimit extends FinancialAccountLimit {
  _isPending?: boolean;
  _isExisting?: boolean;
  _hasUpdate?: boolean;
  _tempId?: string;
  reference?: Record<string, unknown>;
}

interface ExistingLimitsSectionProps {
  existingLimits: FinancialAccountLimit[];
  displayLimits: DisplayLimit[];
  hasPendingLimitChanges: boolean;
}

export const ExistingLimitsSection: React.FC<ExistingLimitsSectionProps> = ({
  existingLimits,
  displayLimits,
  hasPendingLimitChanges,
}) => {
  const { t } = useTranslation();

  return (
    <FormSection
      icon={<Shield />}
      title={t('cashDeposits.configuredLimits', 'Configured Limits')}
      subtitle={existingLimits.length > 0
        ? t('cashDeposits.existingLimitsDesc', 'Current limit configurations for this account')
        : t('cashDeposits.noLimitsDesc', 'No limits configured for this account')
      }
      theme="emerald"
      className="animate-fade-in animate-delay-4"
      action={undefined}
    >
      {/* Pending Changes Indicator */}
      {hasPendingLimitChanges && (
        <div className="mb-4 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span className="text-sm font-medium text-amber-700 dark:text-amber-300">
              {t('cashDeposits.pendingLimitChanges', 'You have unsaved limit changes. Click "Update Account" to save them.')}
            </span>
          </div>
        </div>
      )}

      {/* Limits List */}
      {displayLimits.length > 0 ? (
        <div className="space-y-3">
          {displayLimits.map((limit: DisplayLimit, index: number) => {
            const isPending = limit._isPending;
            const hasUpdate = limit._hasUpdate;

            return (
              <div
                key={limit.financialaccountlimitno || limit._tempId || index}
                className={`p-4 rounded-xl border transition-colors ${
                  isPending
                    ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-300 dark:border-primary-700 border-dashed'
                    : hasUpdate
                    ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-300 dark:border-amber-700'
                    : 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-sm font-semibold ${
                      isPending ? 'text-primary-700 dark:text-primary-300' :
                      hasUpdate ? 'text-amber-700 dark:text-amber-300' :
                      'text-emerald-700 dark:text-emerald-300'
                    }`}>
                      {t('cashDeposits.limitConfig', 'Limit Configuration')} #{index + 1}
                    </span>
                    <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                      isPending ? 'bg-primary-100 dark:bg-primary-800 text-primary-700 dark:text-primary-300' :
                      hasUpdate ? 'bg-amber-100 dark:bg-amber-800 text-amber-700 dark:text-amber-300' :
                      'bg-emerald-100 dark:bg-emerald-800 text-emerald-700 dark:text-emerald-300'
                    }`}>
                      {limit.limitutilisationtype || 'TRNS'}
                    </span>
                    {isPending && (
                      <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-primary-100 dark:bg-primary-800 text-primary-700 dark:text-primary-300">
                        {t('common.new', 'New')}
                      </span>
                    )}
                    {hasUpdate && (
                      <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-amber-100 dark:bg-amber-800 text-amber-700 dark:text-amber-300">
                        {t('common.modified', 'Modified')}
                      </span>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-sm">
                  {limit.limitamount !== undefined && (
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">{t('cashDeposits.amount', 'Amount')}:</span>
                      <span className="ml-1 font-medium text-slate-700 dark:text-slate-200">
                        {limit.limitutilisationtype === 'ALIM'
                          ? t('finance.limits.noLimit', 'No Limit')
                          : new Intl.NumberFormat('en-IN', { style: 'currency', currency: limit.currencycode || 'INR' }).format(limit.limitamount)}
                      </span>
                    </div>
                  )}
                  {limit.lob && (
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">{t('cashDeposits.lob', 'LOB')}:</span>
                      <span className="ml-1 font-medium text-slate-700 dark:text-slate-200">{limit.lob}</span>
                    </div>
                  )}
                  {limit.sublob && (
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">{t('cashDeposits.subLob', 'Sub LOB')}:</span>
                      <span className="ml-1 font-medium text-slate-700 dark:text-slate-200">{limit.sublob}</span>
                    </div>
                  )}
                  {limit.productid && (
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">{t('cashDeposits.productId', 'Product')}:</span>
                      <span className="ml-1 font-medium text-slate-700 dark:text-slate-200">{limit.productid}</span>
                    </div>
                  )}
                  {limit.policyid && (
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">{t('cashDeposits.policyId', 'Policy')}:</span>
                      <span className="ml-1 font-medium text-slate-700 dark:text-slate-200">{limit.policyid}</span>
                    </div>
                  )}
                  {limit.startdate && (
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">{t('cashDeposits.startDate', 'Start')}:</span>
                      <span className="ml-1 font-medium text-slate-700 dark:text-slate-200">
                        {new Date(limit.startdate).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                  {limit.enddate && (
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">{t('cashDeposits.endDate', 'End')}:</span>
                      <span className="ml-1 font-medium text-slate-700 dark:text-slate-200">
                        {new Date(limit.enddate).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>
                {/* Show reference if any */}
                {limit.reference && Object.keys(limit.reference).length > 0 && (
                  <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                    <span className="text-xs text-slate-500 dark:text-slate-400">{t('cashDeposits.reference', 'Reference')}:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {Object.entries(limit.reference).map(([key, value]) => (
                        <span key={key} className="px-2 py-0.5 text-xs bg-slate-100 dark:bg-slate-700 rounded text-slate-600 dark:text-slate-300">
                          {key}: {String(value)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-6">
          <Shield className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t('cashDeposits.noLimitsConfigured', 'No limits have been configured for this account')}
          </p>
        </div>
      )}
    </FormSection>
  );
};

export default ExistingLimitsSection;
