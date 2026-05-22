/**
 * DynamicSectionDisplay - Dynamically renders section fields from ProductConfig
 * Used in ApplicationDetail for read-only display of quote data
 */
import React, { useMemo } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { clsx } from 'clsx';
import { Loader2 } from 'lucide-react';
import { useProductConfigQuery } from '@/hooks/queries/useProductConfigQuery';
import { getSectionFields } from '@/services/productConfig/fieldUtils';
import type { ProductKeyword } from '@/services/productConfig/types';

interface DynamicSectionDisplayProps {
  /** Product ID for fetching config */
  productId: number;
  /** LOB code */
  lob: string;
  /** SubLOB code */
  sublob: string;
  /** Section name(s) to display */
  sectionNames: string | string[];
  /** Raw input data from quotation */
  inputData: Record<string, unknown>;
  /** Optional custom render for field value */
  renderValue?: (field: ProductKeyword, value: unknown) => React.ReactNode;
  /** Number of columns (default 2) */
  columns?: 1 | 2 | 3;
  /** Show loading state */
  showLoading?: boolean;
}

/**
 * Format value for display based on field type
 */
function formatFieldValue(field: ProductKeyword, value: unknown, displayValues: Record<string, string>): string {
  if (value === null || value === undefined || value === '') {
    return '-';
  }

  // For List/Select fields, try to get display value
  if (field.keywordtype === 'List') {
    // Check if we have a DISPLAY_ version
    if (displayValues[field.keyword]) {
      return displayValues[field.keyword];
    }
    // Y/N fields
    if (value === 'Y' || value === 'YES' || value === true) return 'Yes';
    if (value === 'N' || value === 'NO' || value === false) return 'No';
  }

  // Currency formatting
  if (field.keywordtype === 'Currency' || field.keyword.includes('VALUE') || field.keyword.includes('AMOUNT')) {
    const num = Number(value);
    if (!isNaN(num)) {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(num);
    }
  }

  // Number formatting
  if (field.keywordtype === 'Number' || field.keywordtype === 'Integer') {
    const num = Number(value);
    if (!isNaN(num)) {
      return new Intl.NumberFormat('en-IN').format(num);
    }
  }

  return String(value);
}

/**
 * InfoItem component for displaying field label and value
 */
const InfoItem: React.FC<{
  label: string;
  value: React.ReactNode;
  fullWidth?: boolean;
}> = ({ label, value, fullWidth }) => (
  <div className={clsx('group', fullWidth && 'sm:col-span-2 lg:col-span-3')}>
    <div className="flex items-center gap-2 mb-1.5">
      <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
        {label}
      </span>
    </div>
    <div className="text-base font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
      {value || <span className="text-slate-300 dark:text-slate-600">—</span>}
    </div>
  </div>
);

export const DynamicSectionDisplay: React.FC<DynamicSectionDisplayProps> = ({
  productId,
  lob,
  sublob,
  sectionNames,
  inputData,
  renderValue,
  columns = 2,
  showLoading = true,
}) => {
  const { t } = useTranslation();

  // Fetch product config
  const { data: config, isLoading, isError } = useProductConfigQuery({
    productId,
    lob,
    sublob,
  });

  // Get section fields from config
  const fields = useMemo(() => {
    if (!config) return [];
    return getSectionFields(config, sectionNames, {
      excludeRepeaters: true,
      excludeOutputs: true,
    });
  }, [config, sectionNames]);

  // Build display values map (for DISPLAY_ prefixed values)
  const displayValues = useMemo(() => {
    const map: Record<string, string> = {};
    Object.keys(inputData).forEach((key) => {
      if (key.startsWith('DISPLAY_')) {
        const fieldKey = key.replace('DISPLAY_', '');
        map[fieldKey] = String(inputData[key] || '');
      }
    });
    return map;
  }, [inputData]);

  // Loading state
  if (isLoading && showLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-5 h-5 animate-spin text-primary-500" />
        <span className="ml-2 text-sm text-slate-500 dark:text-slate-400">
          {t('common.loading', 'Loading...')}
        </span>
      </div>
    );
  }

  // Error state - silently fail, don't block UI
  if (isError || !config) {
    return null;
  }

  // No fields found
  if (fields.length === 0) {
    return null;
  }

  // Grid columns class
  const gridCols = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  }[columns];

  return (
    <div className={clsx('grid gap-5', gridCols)}>
      {fields.map((field) => {
        const value = inputData[field.keyword];

        // Skip empty values in display mode
        if (value === null || value === undefined || value === '') {
          return null;
        }

        // Custom render if provided
        if (renderValue) {
          const customValue = renderValue(field, value);
          if (customValue !== undefined) {
            return (
              <InfoItem
                key={field.keyword}
                label={field.keywordcaption}
                value={customValue}
                fullWidth={field.keywordtype === 'String' && (field.maxlength || 0) > 100}
              />
            );
          }
        }

        // Default formatting
        const displayValue = formatFieldValue(field, value, displayValues);
        const isLongText = field.keywordtype === 'String' && (field.maxlength || 0) > 100;

        return (
          <InfoItem
            key={field.keyword}
            label={field.keywordcaption}
            value={displayValue}
            fullWidth={isLongText}
          />
        );
      })}
    </div>
  );
};

export default DynamicSectionDisplay;
