/**
 * ExportSection - Export knowledge base data
 * Features: Category filter, export options, download results
 */
import React, { useState, useCallback } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { Download, FileJson, Info } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui';
import { Checkbox } from '@/components/ui/form-inputs/Checkbox';
import { Tooltip } from '@/components/ui/Tooltip';
import { toast } from '@/utils/toast';
import { logger } from '@/utils/logger';
import { adminService } from '../../../services/knowledgeBotService';
import { useCategories } from '../../../hooks';
import { formatBytes } from '../../../utils/formatting';
import type { ExportResult } from '../../../types';

export const ExportSection: React.FC = () => {
  const { t } = useTranslation();
  const { data: categories = [] } = useCategories();

  const [exporting, setExporting] = useState(false);
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);
  const [exportOptions, setExportOptions] = useState({
    categorycode: '',
    includecategories: true,
    includeknowledgeunits: true,
    includeembeddings: false,
  });

  const handleExport = useCallback(async () => {
    setExporting(true);
    setExportResult(null);
    try {
      const result = await adminService.exportKnowledgeBase({
        categorycode: exportOptions.categorycode || undefined,
        includecategories: exportOptions.includecategories,
        includeknowledgeunits: exportOptions.includeknowledgeunits,
        includeembeddings: exportOptions.includeembeddings,
      });
      setExportResult(result);
      toast.success(t('knowledgehub.admin.exportSuccess', 'Export completed successfully!'));
    } catch (err) {
      logger.error('Admin', 'Export failed:', err);
      toast.error(t('knowledgehub.admin.exportFailed', 'Failed to export knowledge base'));
    } finally {
      setExporting(false);
    }
  }, [exportOptions, t]);

  const handleDownload = useCallback(() => {
    if (exportResult?.presignedurl) {
      window.open(exportResult.presignedurl, '_blank');
    }
  }, [exportResult]);

  return (
    <Card className="p-6 bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60">
      <div className="flex items-center gap-3 mb-5">
        <div className="p-2.5 bg-emerald-100 dark:bg-emerald-900/40 rounded-xl ring-1 ring-emerald-200/60 dark:ring-emerald-800/40">
          <Download className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t('knowledgehub.admin.export', 'Export Knowledge Base')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t('knowledgehub.admin.exportDesc', 'Download your knowledge base as JSON')}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {/* Category Filter */}
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            {t('knowledgehub.admin.filterByCategory', 'Filter by Category')}
            <span className="text-slate-400 dark:text-slate-500 font-normal ml-1">
              ({t('common.optional', 'optional')})
            </span>
          </label>
          <Select
            value={exportOptions.categorycode}
            onChange={(val) => setExportOptions((o) => ({ ...o, categorycode: val as string }))}
            options={[
              { value: '', label: t('knowledgehub.admin.allCategories', 'All Categories') },
              ...categories.map((c) => ({ value: c.code || c.categorycode || '', label: c.name || c.displayname })),
            ]}
            className="max-w-xs"
          />
        </div>

        {/* Export Options */}
        <div className="flex flex-wrap gap-4">
          <Checkbox
            checked={exportOptions.includecategories}
            onChange={(e) => setExportOptions((o) => ({ ...o, includecategories: e.target.checked }))}
            label={t('knowledgehub.admin.includeCategories', 'Include Categories')}
          />
          <Checkbox
            checked={exportOptions.includeknowledgeunits}
            onChange={(e) =>
              setExportOptions((o) => ({ ...o, includeknowledgeunits: e.target.checked }))
            }
            label={t('knowledgehub.admin.includeUnits', 'Include Knowledge Units')}
          />
          <div className="flex items-center gap-2">
            <Checkbox
              checked={exportOptions.includeembeddings}
              onChange={(e) =>
                setExportOptions((o) => ({ ...o, includeembeddings: e.target.checked }))
              }
              label={t('knowledgehub.admin.includeEmbeddings', 'Include Embeddings')}
            />
            <Tooltip
              content={t(
                'knowledgehub.admin.embeddingsWarning',
                'Including embeddings will significantly increase file size'
              )}
            >
              <Info className="w-4 h-4 text-slate-400 cursor-help" />
            </Tooltip>
          </div>
        </div>

        {/* Export Button */}
        <div className="flex items-center gap-3 pt-2">
          <Button
            onClick={handleExport}
            loading={exporting}
            disabled={!exportOptions.includecategories && !exportOptions.includeknowledgeunits}
            icon={<FileJson className="w-4 h-4" />}
          >
            {t('knowledgehub.admin.exportToJson', 'Export to JSON')}
          </Button>
        </div>

        {/* Export Result */}
        {exportResult && (
          <div className="mt-4 p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/50 rounded-xl">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
                  {t('knowledgehub.admin.exportReady', 'Export Ready')}
                </p>
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  {exportResult.totalcategories} {t('common.categories', 'categories')},{' '}
                  {exportResult.totalknowledgeunits} {t('common.units', 'units')}
                  {exportResult.filesizebytes && ` · ${formatBytes(exportResult.filesizebytes)}`}
                </p>
              </div>
              <Button
                variant="success"
                size="sm"
                onClick={handleDownload}
                icon={<Download className="w-4 h-4" />}
              >
                {t('common.download', 'Download')}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};

export default ExportSection;
