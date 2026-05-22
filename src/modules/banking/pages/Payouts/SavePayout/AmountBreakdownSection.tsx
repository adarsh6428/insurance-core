import React, { useState, useMemo } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { Calculator, ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { FormSection, Select, CurrencyInput } from '@/components/ui';
import { formatCurrency } from '@/constants/currency';
import type { KeywordOption } from '@/services/masterKeywordService';

interface AmountBreakdownSectionProps {
  amountsplit: Record<string, string>;
  onSplitFieldChange: (key: string, value: string) => void;
  onRemoveSplitField: (key: string) => void;
  splitOptions: KeywordOption[];
  payoutAmount: string;
  splitTotal: number;
  showBreakdown: boolean;
  onToggleBreakdown: () => void;
}

export const AmountBreakdownSection: React.FC<AmountBreakdownSectionProps> = ({
  amountsplit,
  onSplitFieldChange,
  onRemoveSplitField,
  splitOptions,
  payoutAmount,
  splitTotal,
  showBreakdown,
  onToggleBreakdown,
}) => {
  const { t } = useTranslation();
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);

  const payoutNum = parseFloat(payoutAmount) || 0;
  const isBalanced = payoutNum > 0 && Math.abs(splitTotal - payoutNum) < 0.01;
  const hasValues = splitTotal > 0;

  // Get keys that have been added (have a value in amountsplit)
  const addedKeys = useMemo(() => Object.keys(amountsplit), [amountsplit]);

  // Filter dropdown to show only options not yet added
  const availableOptions = useMemo(
    () => splitOptions.filter((opt) => !addedKeys.includes(opt.value)),
    [splitOptions, addedKeys]
  );

  // Get label for a split type
  const getLabel = (key: string) => {
    const option = splitOptions.find((opt) => opt.value === key);
    return option?.label || key;
  };

  // Add selected types to breakdown
  const handleAdd = () => {
    if (selectedTypes.length > 0) {
      selectedTypes.forEach((type) => {
        onSplitFieldChange(type, '');
      });
      setSelectedTypes([]);
    }
  };

  // Remove a breakdown item
  const handleRemove = (key: string) => {
    onRemoveSplitField(key);
  };

  return (
    <FormSection
      icon={<Calculator />}
      title={t('payouts.amountBreakdown', 'Amount Breakdown')}
      subtitle={t('payouts.amountBreakdownDesc', 'Split payout amount into components (optional)')}
      theme="primary"
      action={
        <button
          type="button"
          onClick={onToggleBreakdown}
          className="flex items-center gap-1 text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
        >
          {showBreakdown ? (
            <>
              <ChevronUp className="w-4 h-4" />
              {t('common.collapse', 'Collapse')}
            </>
          ) : (
            <>
              <ChevronDown className="w-4 h-4" />
              {t('common.expand', 'Expand')}
            </>
          )}
        </button>
      }
    >
      {showBreakdown && (
        <div className="space-y-4">
          {/* Add new breakdown type */}
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('payouts.selectBreakdownType', 'Select Breakdown Types')}
              </label>
              <Select
                value={selectedTypes}
                onChange={(value) => setSelectedTypes(value as string[])}
                options={availableOptions}
                placeholder={t('payouts.selectTypePlaceholder', 'Select types to add...')}
                size="md"
                multiSelect
                disabled={availableOptions.length === 0}
              />
            </div>
            <button
              type="button"
              onClick={handleAdd}
              disabled={selectedTypes.length === 0}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 disabled:bg-slate-300 dark:disabled:bg-slate-600 text-white rounded-lg transition-colors disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              {t('common.add', 'Add')}
            </button>
          </div>

          {/* Added breakdown items */}
          {addedKeys.length > 0 && (
            <div className="space-y-2">
              {addedKeys.map((key) => (
                <div
                  key={key}
                  className="flex items-center gap-3 p-3 rounded-lg bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 border-l-4 border-l-primary-500"
                >
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-semibold text-primary-700 dark:text-primary-300">
                      {getLabel(key)}
                    </span>
                  </div>
                  <div className="w-40">
                    <CurrencyInput
                      value={amountsplit[key] || ''}
                      onChange={(val) => onSplitFieldChange(key, val)}
                      placeholder="0.00"
                      size="sm"
                      alignRight
                      symbolClassName="text-primary-500 dark:text-primary-400"
                      inputClassName="border-primary-300 dark:border-primary-700 focus:border-primary-500 focus:ring-primary-500/30"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemove(key)}
                    className="p-2 text-primary-400 hover:text-rose-500 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors"
                    title={t('common.remove', 'Remove')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Empty state */}
          {addedKeys.length === 0 && (
            <div className="text-center py-6 text-slate-500 dark:text-slate-400">
              <Calculator className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">{t('payouts.noBreakdownItems', 'No breakdown items added yet')}</p>
              <p className="text-xs mt-1">{t('payouts.selectTypeToAdd', 'Select a type above to add breakdown')}</p>
            </div>
          )}

          {/* Total vs Payout Amount */}
          {addedKeys.length > 0 && (
            <div className={`p-3 rounded-lg border ${
              hasValues && !isBalanced
                ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'
                : 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800'
            }`}>
              <div className="flex items-center justify-between">
                <span className={`text-sm font-medium ${
                  hasValues && !isBalanced
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-emerald-700 dark:text-emerald-300'
                }`}>
                  {t('payouts.splitTotal', 'Split Total')}
                </span>
                <span className={`text-lg font-bold ${
                  hasValues && !isBalanced
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-emerald-700 dark:text-emerald-300'
                }`}>
                  {formatCurrency(splitTotal)}
                </span>
              </div>
              {hasValues && !isBalanced && payoutNum > 0 && (
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                  {t('payouts.splitMismatch', 'Split total must equal payout amount')} ({formatCurrency(payoutNum)})
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </FormSection>
  );
};
