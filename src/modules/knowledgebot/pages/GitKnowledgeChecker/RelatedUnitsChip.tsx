import React from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { Link2 } from 'lucide-react';

interface RelatedUnit {
  id: number;
  title: string;
  similarity?: number;
  relationshiptype?: string;
}

interface RelatedUnitsChipProps {
  relatedUnits: RelatedUnit[];
  onNavigate?: (unitId: number) => void;
}

const relationshipColors: Record<string, string> = {
  same_feature: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800',
  depends_on: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800',
  related_to: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-950/40 dark:text-green-300 dark:border-green-800',
  supersedes: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800',
  regulatory_impact: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800',
};

export const RelatedUnitsChip: React.FC<RelatedUnitsChipProps> = ({
  relatedUnits,
  onNavigate,
}) => {
  const { t } = useTranslation();
  if (!relatedUnits || relatedUnits.length === 0) return null;

  return (
    <div className="mt-2">
      <div className="flex items-center gap-1 mb-1">
        <Link2 size={12} className="text-gray-400 dark:text-slate-500" />
        <span className="text-xs font-medium text-gray-500 dark:text-slate-400">
          {t('knowledgehub.gitChecker.card.relatedUnits', 'Related Units')}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {relatedUnits.map((unit) => {
          const colorClass =
            relationshipColors[unit.relationshiptype || 'related_to'] ||
            relationshipColors.related_to;

          return (
            <button
              key={unit.id}
              onClick={() => onNavigate?.(unit.id)}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition-colors hover:opacity-80 ${colorClass}`}
              title={`${unit.relationshiptype || 'related'}: ${unit.title}`}
            >
              <span className="max-w-[160px] truncate">{unit.title}</span>
              {unit.similarity != null && (
                <span className="text-[10px] opacity-60 font-mono">
                  {(unit.similarity * 100).toFixed(0)}%
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
