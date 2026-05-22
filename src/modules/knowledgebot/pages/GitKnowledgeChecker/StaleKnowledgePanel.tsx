import React from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { Clock, RefreshCw } from 'lucide-react';
import { Card } from '@/components/ui';
import { Button } from '@/components/ui/Button';
import type { KnowledgeUnit } from '../../types';

interface StaleKnowledgePanelProps {
  units: KnowledgeUnit[];
  isLoading: boolean;
  onRefresh: () => void;
}

export const StaleKnowledgePanel: React.FC<StaleKnowledgePanelProps> = ({
  units,
  isLoading,
  onRefresh,
}) => {
  const { t } = useTranslation();

  if (units.length === 0 && !isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-gray-400 dark:text-slate-500">
        <Clock size={32} className="mb-2" />
        <p className="text-sm">{t('knowledgehub.gitChecker.stale.noStale', 'No stale knowledge units detected')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-slate-300">
          {t('knowledgehub.gitChecker.stale.title', 'Stale Knowledge Units')} ({units.length})
        </h3>
        <Button size="sm" variant="ghost" onClick={onRefresh} className="gap-1">
          <RefreshCw size={14} /> {t('knowledgehub.gitChecker.stale.refresh', 'Refresh')}
        </Button>
      </div>

      {units.map(unit => (
        <Card key={unit.id} className="p-3 border-l-4 border-l-amber-400 dark:border-l-amber-500 dark:bg-slate-800/70 dark:border-slate-700">
          <div className="flex items-start justify-between">
            <div className="min-w-0">
              <h4 className="text-sm font-medium text-gray-900 dark:text-slate-100 truncate">{unit.title}</h4>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">{unit.categorycode}</p>
              <div className="flex items-center gap-2 mt-1">
                <Clock size={12} className="text-amber-500 dark:text-amber-400" />
                <span className="text-xs text-amber-600 dark:text-amber-400">
                  {t('knowledgehub.gitChecker.stale.lastUpdated', 'Last updated:')} {unit.updateddate ? new Date(unit.updateddate).toLocaleDateString() : 'Unknown'}
                </span>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};
