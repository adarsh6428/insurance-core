/**
 * ImportSection - Import knowledge base data from JSON/CSV
 * Features: File upload, CSV preview, import options, progress tracking
 */
import React, { useState, useCallback } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { Upload, FileJson, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/form-inputs/Checkbox';
import { toast } from '@/utils/toast';
import { logger } from '@/utils/logger';
import { adminService } from '../../../services/knowledgeBotService';
import { useImportStatus } from '../../../hooks';
import { csvToKnowledgeBaseJson, parseCsv } from '../../../utils/csvParser';
import type { ImportResult } from '../../../types';

export const ImportSection: React.FC = () => {
  const { t } = useTranslation();

  const [importing, setImporting] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [importOptions, setImportOptions] = useState({
    overwriteexisting: false,
    importcategories: true,
    importknowledgeunits: true,
    regenerateembeddings: true,
  });
  const [csvPreviewCount, setCsvPreviewCount] = useState<number | null>(null);
  const [csvPreviewHeaders, setCsvPreviewHeaders] = useState<string[]>([]);
  const [csvPreviewRows, setCsvPreviewRows] = useState<Record<string, string>[]>([]);

  const { importResult: polledImportResult, polling: importPolling, startPolling } = useImportStatus();

  // Use polled result if available
  const displayResult = polledImportResult || importResult;

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const isJson = file.name.endsWith('.json');
      const isCsv = file.name.endsWith('.csv');
      if (!isJson && !isCsv) {
        toast.warning(t('knowledgehub.admin.invalidFileType', 'Please select a JSON or CSV file'));
        return;
      }
      setImportFile(file);
      setImportResult(null);
      setCsvPreviewCount(null);
      setCsvPreviewHeaders([]);
      setCsvPreviewRows([]);

      if (isCsv) {
        try {
          const text = await file.text();
          const parsed = parseCsv(text);
          setCsvPreviewCount(parsed.rowCount);
          setCsvPreviewHeaders(parsed.headers);
          setCsvPreviewRows(parsed.rows.slice(0, 5));
        } catch {
          setCsvPreviewCount(null);
        }
      }
    }
  }, [t]);

  const handleImport = useCallback(async () => {
    if (!importFile) {
      toast.warning(t('knowledgehub.admin.selectFileWarning', 'Please select a file to import'));
      return;
    }

    setImporting(true);
    setImportResult(null);
    try {
      let fileToUpload = importFile;

      if (importFile.name.endsWith('.csv')) {
        const csvText = await importFile.text();
        const parsed = parseCsv(csvText);
        const jsonData = csvToKnowledgeBaseJson(parsed.rows);
        const jsonBlob = new Blob([JSON.stringify(jsonData, null, 2)], { type: 'application/json' });
        fileToUpload = new File([jsonBlob], importFile.name.replace('.csv', '.json'), {
          type: 'application/json',
        });
      }

      const result = await adminService.importKnowledgeBaseFile(
        fileToUpload,
        undefined,
        importOptions.overwriteexisting,
        importOptions.importcategories,
        importOptions.importknowledgeunits,
        importOptions.regenerateembeddings
      );
      setImportResult(result);

      if (result.importid && result.status !== 'completed' && result.status !== 'failed') {
        startPolling(result.importid);
      }

      if (result.status === 'completed') {
        toast.success(t('knowledgehub.admin.importSuccess', 'Import completed successfully!'));
      } else if (result.status === 'completed_with_errors') {
        toast.warning(t('knowledgehub.admin.importPartial', 'Import completed with some errors'));
      } else if (result.status === 'failed') {
        toast.error(t('knowledgehub.admin.importFailed', 'Import failed'));
      } else {
        toast.info(t('knowledgehub.admin.importStarted', 'Import started — tracking progress...'));
      }
    } catch (err) {
      logger.error('Admin', 'Import failed:', err);
      toast.error(t('knowledgehub.admin.importError', 'Failed to import knowledge base'));
    } finally {
      setImporting(false);
    }
  }, [importFile, importOptions, startPolling, t]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-emerald-500" />;
      case 'failed':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      case 'processing':
      case 'in_progress':
        return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
      default:
        return <Loader2 className="w-5 h-5 text-slate-400 animate-spin" />;
    }
  };

  return (
    <Card className="p-6 bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60">
      <div className="flex items-center gap-3 mb-5">
        <div className="p-2.5 bg-blue-100 dark:bg-blue-900/40 rounded-xl ring-1 ring-blue-200/60 dark:ring-blue-800/40">
          <Upload className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t('knowledgehub.admin.import', 'Import Knowledge Base')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t('knowledgehub.admin.importDesc', 'Upload JSON or CSV file')}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {/* File Input */}
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            {t('knowledgehub.admin.selectFile', 'Select File')}
          </label>
          <div className="flex items-center gap-3">
            <label className="flex-1 cursor-pointer">
              <input
                type="file"
                accept=".json,.csv"
                onChange={handleFileSelect}
                className="hidden"
              />
              <div className="flex items-center gap-3 px-4 py-3 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl hover:border-blue-400 dark:hover:border-blue-600 transition-colors">
                <FileJson className="w-5 h-5 text-slate-400" />
                <span className="text-sm text-slate-600 dark:text-slate-400">
                  {importFile ? importFile.name : t('knowledgehub.admin.dropFileHere', 'Click to select JSON or CSV file')}
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* CSV Preview */}
        {csvPreviewCount !== null && (
          <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              {t('knowledgehub.admin.csvPreview', 'CSV Preview')} ({csvPreviewCount} {t('common.rows', 'rows')})
            </p>
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    {csvPreviewHeaders.map((h) => (
                      <th key={h} className="px-2 py-1 text-left font-medium text-slate-500 dark:text-slate-400">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {csvPreviewRows.map((row, i) => (
                    <tr key={i} className="border-b border-slate-100 dark:border-slate-800">
                      {csvPreviewHeaders.map((h) => (
                        <td key={h} className="px-2 py-1 text-slate-600 dark:text-slate-400 truncate max-w-[150px]">
                          {row[h]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Import Options */}
        <div className="flex flex-wrap gap-4">
          <Checkbox
            checked={importOptions.importcategories}
            onChange={(e) => setImportOptions((o) => ({ ...o, importcategories: e.target.checked }))}
            label={t('knowledgehub.admin.importCategories', 'Import Categories')}
          />
          <Checkbox
            checked={importOptions.importknowledgeunits}
            onChange={(e) => setImportOptions((o) => ({ ...o, importknowledgeunits: e.target.checked }))}
            label={t('knowledgehub.admin.importUnits', 'Import Knowledge Units')}
          />
          <Checkbox
            checked={importOptions.overwriteexisting}
            onChange={(e) => setImportOptions((o) => ({ ...o, overwriteexisting: e.target.checked }))}
            label={t('knowledgehub.admin.overwriteExisting', 'Overwrite Existing')}
          />
          <Checkbox
            checked={importOptions.regenerateembeddings}
            onChange={(e) => setImportOptions((o) => ({ ...o, regenerateembeddings: e.target.checked }))}
            label={t('knowledgehub.admin.regenerateEmbeddings', 'Regenerate Embeddings')}
          />
        </div>

        {/* Import Button */}
        <div className="flex items-center gap-3 pt-2">
          <Button
            onClick={handleImport}
            loading={importing || importPolling}
            disabled={!importFile}
            icon={<Upload className="w-4 h-4" />}
          >
            {importing ? t('knowledgehub.admin.importing', 'Importing...') : t('knowledgehub.admin.importFile', 'Import File')}
          </Button>
        </div>

        {/* Import Result */}
        {displayResult && (
          <div
            className={`mt-4 p-4 border rounded-xl ${
              displayResult.status === 'completed'
                ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/50'
                : displayResult.status === 'failed'
                  ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800/50'
                  : 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800/50'
            }`}
          >
            <div className="flex items-start gap-3">
              {getStatusIcon(displayResult.status)}
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200 capitalize">
                  {displayResult.status.replace(/_/g, ' ')}
                </p>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 space-y-0.5">
                  {displayResult.categoriesimported !== undefined && (
                    <p>{displayResult.categoriesimported} {t('common.categories', 'categories')} imported</p>
                  )}
                  {displayResult.knowledgeunitsimported !== undefined && (
                    <p>{displayResult.knowledgeunitsimported} {t('common.units', 'units')} imported</p>
                  )}
                  {displayResult.errors && displayResult.errors.length > 0 && (
                    <p className="text-red-600 dark:text-red-400">
                      {displayResult.errors.length} {t('common.errors', 'errors')}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};

export default ImportSection;
