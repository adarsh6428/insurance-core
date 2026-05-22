/**
 * ReferenceDetailsCard - Generic card displaying parsed reference details
 * Accepts a reference object or JSON string, formats keys using referenceUtils,
 * and renders as a compact info card. Reusable across detail pages.
 */
import React, { useMemo } from 'react';
import { Hash } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { useTranslation } from '@/context/LanguageContext';
import { formatRefKey, parseJsonString } from './utils/referenceUtils';

interface ReferenceDetailsCardProps {
  /** Raw reference data — JSON string, parsed object, or null */
  referenceData: string | Record<string, unknown> | null | undefined;
  /** Optional title override */
  title?: string;
}

export const ReferenceDetailsCard: React.FC<ReferenceDetailsCardProps> = ({
  referenceData,
  title,
}) => {
  const { t } = useTranslation();

  const entries = useMemo(() => {
    if (!referenceData) return [];

    if (typeof referenceData === 'string') {
      const parsed = parseJsonString(referenceData);
      // If parsing produced an object with keys, use key-value display
      if (Object.keys(parsed).length > 0) {
        return Object.entries(parsed)
          .filter(([, val]) => val != null && val !== '' && val !== '{}')
          .map(([key, val]) => ({
            key,
            label: formatRefKey(key),
            value: String(val),
          }));
      }
      // Plain string (non-JSON) — show as single "Reference ID" entry
      const trimmed = referenceData.trim();
      if (trimmed) {
        return [{ key: '_ref', label: 'Reference ID', value: trimmed }];
      }
      return [];
    }

    // Already an object
    return Object.entries(referenceData)
      .filter(([, val]) => val != null && val !== '' && val !== '{}')
      .map(([key, val]) => ({
        key,
        label: formatRefKey(key),
        value: String(val),
      }));
  }, [referenceData]);

  if (entries.length === 0) return null;

  return (
    <Card>
      <div className="flex items-center gap-2 mb-4">
        <Hash className="w-4 h-4 text-slate-400" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          {title || t('serviceRequest.referenceDetails', 'Reference Details')}
        </h3>
      </div>
      <div className="space-y-3">
        {entries.map((entry) => (
          <div
            key={entry.key}
            className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700 last:border-0"
          >
            <span className="text-sm text-slate-500">{entry.label}</span>
            <span className="text-sm font-medium text-slate-800 dark:text-slate-100 font-mono">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
};
