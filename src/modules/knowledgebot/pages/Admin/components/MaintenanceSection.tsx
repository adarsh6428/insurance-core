/**
 * MaintenanceSection - Rebuild embeddings and maintenance tasks
 */
import React, { useState, useCallback, useEffect } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { Settings, RefreshCw, Info, RotateCcw } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui';
import { Input } from '@/components/ui/form-inputs/Input';
import { Checkbox } from '@/components/ui/form-inputs/Checkbox';
import { Tooltip } from '@/components/ui/Tooltip';
import { toast } from '@/utils/toast';
import { logger } from '@/utils/logger';
import { knowledgeService } from '../../../services/knowledgeBotService';
import { useCategories } from '../../../hooks';

export const MaintenanceSection: React.FC = () => {
  const { t } = useTranslation();
  const { data: categories = [] } = useCategories();

  const [rebuilding, setRebuilding] = useState(false);
  const [rebuildCategories, setRebuildCategories] = useState<string[]>([]);
  const [rebuildUnitIds, setRebuildUnitIds] = useState('');
  const [rebuildOnlyMissing, setRebuildOnlyMissing] = useState(true);

  // Content Studio sync mode
  const [syncMode, setSyncMode] = useState(false);
  const [syncModeLoading, setSyncModeLoading] = useState(false);

  // Load sync mode on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const settings = await knowledgeService.getContentSettings();
        setSyncMode(settings.runsynchronously);
      } catch (err) {
        logger.error('Admin', 'Failed to load content settings:', err);
      }
    };
    loadSettings();
  }, []);

  const handleResetCircuitBreakers = useCallback(async () => {
    try {
      await knowledgeService.updateContentSettings(syncMode, true);
      toast.success(t('knowledgehub.admin.circuitBreakerReset', 'Circuit breakers reset - Ollama connections will be retried'));
    } catch (err) {
      logger.error('Admin', 'Failed to reset circuit breakers:', err);
      toast.error(t('knowledgehub.admin.circuitBreakerResetFailed', 'Failed to reset circuit breakers'));
    }
  }, [syncMode, t]);

  const handleSyncModeChange = useCallback(async (enabled: boolean) => {
    setSyncModeLoading(true);
    try {
      await knowledgeService.updateContentSettings(enabled);
      setSyncMode(enabled);
      toast.success(
        enabled
          ? t('knowledgehub.admin.syncModeEnabled', 'Sync mode enabled - Content will generate locally')
          : t('knowledgehub.admin.syncModeDisabled', 'Sync mode disabled - Content will generate via background jobs')
      );
    } catch (err) {
      logger.error('Admin', 'Failed to update sync mode:', err);
      toast.error(t('knowledgehub.admin.syncModeFailed', 'Failed to update sync mode'));
    } finally {
      setSyncModeLoading(false);
    }
  }, [t]);

  const handleRebuildEmbeddings = useCallback(async () => {
    setRebuilding(true);
    try {
      const categoryParam = rebuildCategories.length > 0 ? rebuildCategories.join(',') : undefined;
      const result = await knowledgeService.rebuildEmbeddings(
        categoryParam,
        rebuildUnitIds || undefined,
        rebuildOnlyMissing
      );
      const filterMsg = rebuildUnitIds
        ? ` for unit IDs: ${rebuildUnitIds}`
        : rebuildCategories.length > 0
          ? ` for categories: ${rebuildCategories.join(', ')}`
          : '';
      toast.success(
        t(
          'knowledgehub.admin.rebuildCompleted',
          `Rebuild completed${filterMsg}: ${result.processed}/${result.total} processed, ${result.failed} failed (${result.processingdurationms}ms)`
        )
      );
    } catch (err) {
      logger.error('Admin', 'Rebuild failed:', err);
      toast.error(t('knowledgehub.admin.rebuildFailed', 'Failed to rebuild embeddings'));
    } finally {
      setRebuilding(false);
    }
  }, [rebuildCategories, rebuildUnitIds, rebuildOnlyMissing, t]);

  return (
    <Card className="p-6 bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60">
      <div className="flex items-center gap-3 mb-5">
        <div className="p-2.5 bg-amber-100 dark:bg-amber-900/40 rounded-xl ring-1 ring-amber-200/60 dark:ring-amber-800/40">
          <Settings className="w-5 h-5 text-amber-600 dark:text-amber-400" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t('knowledgehub.admin.maintenance', 'Maintenance')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t('knowledgehub.admin.maintenanceDesc', 'Rebuild embeddings and optimize data')}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {/* Category Filter */}
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            {t('knowledgehub.admin.rebuildCategories', 'Filter by Categories')}
            <span className="text-slate-400 dark:text-slate-500 font-normal ml-1">
              ({t('common.optional', 'optional')})
            </span>
          </label>
          <Select
            value={rebuildCategories.length === 1 ? rebuildCategories[0] : ''}
            onChange={(val) => setRebuildCategories(val ? [val as string] : [])}
            options={[
              { value: '', label: t('knowledgehub.admin.allCategories', 'All Categories') },
              ...categories.map((c) => ({ value: c.code || c.categorycode || '', label: c.name || c.displayname })),
            ]}
            className="max-w-xs"
          />
        </div>

        {/* Unit IDs */}
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            {t('knowledgehub.admin.rebuildUnitIds', 'Specific Unit IDs')}
            <span className="text-slate-400 dark:text-slate-500 font-normal ml-1">
              ({t('common.optional', 'optional')})
            </span>
          </label>
          <Input
            value={rebuildUnitIds}
            onChange={(e) => setRebuildUnitIds(e.target.value)}
            placeholder={t('knowledgehub.admin.unitIdsPlaceholder', 'e.g., 1,2,3 or leave empty for all')}
            className="max-w-xs"
          />
        </div>

        {/* Options */}
        <div className="flex items-center gap-2">
          <Checkbox
            checked={rebuildOnlyMissing}
            onChange={(e) => setRebuildOnlyMissing(e.target.checked)}
            label={t('knowledgehub.admin.onlyMissing', 'Only rebuild missing embeddings')}
          />
          <Tooltip
            content={t(
              'knowledgehub.admin.onlyMissingHelp',
              'When checked, only units without embeddings will be processed. Uncheck to regenerate all.'
            )}
          >
            <Info className="w-4 h-4 text-slate-400 cursor-help" />
          </Tooltip>
        </div>

        {/* Rebuild Button */}
        <div className="flex items-center gap-3 pt-2">
          <Button
            onClick={handleRebuildEmbeddings}
            loading={rebuilding}
            variant="warning"
            icon={<RefreshCw className="w-4 h-4" />}
          >
            {rebuilding
              ? t('knowledgehub.admin.rebuilding', 'Rebuilding...')
              : t('knowledgehub.admin.rebuildEmbeddings', 'Rebuild Embeddings')}
          </Button>
        </div>

        {/* Content Studio Settings Divider */}
        <div className="border-t border-slate-200 dark:border-slate-700 my-6" />

        {/* Content Studio Sync Mode */}
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            {t('knowledgehub.admin.contentStudioSettings', 'Content Studio Settings')}
          </label>
          <div className="flex items-center gap-2">
            <Checkbox
              checked={syncMode}
              onChange={(e) => handleSyncModeChange(e.target.checked)}
              disabled={syncModeLoading}
              label={t('knowledgehub.admin.syncMode', 'Local Content Generation (use local Ollama)')}
            />
            <Tooltip
              content={t(
                'knowledgehub.admin.syncModeHelp',
                'Enable this for demo/development when Ollama runs locally. Disable for production to use Hangfire background jobs.'
              )}
            >
              <Info className="w-4 h-4 text-slate-400 cursor-help" />
            </Tooltip>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <Button
              onClick={handleResetCircuitBreakers}
              variant="outline"
              size="sm"
              icon={<RotateCcw className="w-4 h-4" />}
            >
              {t('knowledgehub.admin.resetCircuitBreakers', 'Reset Ollama Circuit Breakers')}
            </Button>
            <span className="text-xs text-slate-400 dark:text-slate-500">
              {t('knowledgehub.admin.resetCircuitBreakersHelp', 'Clear failure state to retry Ollama connections')}
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default MaintenanceSection;
