/**
 * AuditLogSection - View audit log entries
 */
import React, { useState, useCallback, useEffect } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { ScrollText, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { Card, SectionLoader, Select } from '@/components/ui';
import { Button } from '@/components/ui/Button';
import { toast } from '@/utils/toast';
import { adminService } from '../../../services/knowledgeBotService';
import type { AuditLogEntry } from '../../../types';

const ACTION_OPTIONS = [
  { value: '', label: 'All Actions' },
  { value: 'create', label: 'Create' },
  { value: 'update', label: 'Update' },
  { value: 'delete', label: 'Delete' },
  { value: 'upload', label: 'Upload' },
  { value: 'export', label: 'Export' },
  { value: 'import', label: 'Import' },
];

export const AuditLogSection: React.FC = () => {
  const { t } = useTranslation();

  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());

  const loadAuditLog = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminService.getAuditLog(page, 50, actionFilter || undefined);
      setEntries(data);
    } catch {
      toast.error(t('knowledgehub.admin.auditLoadFailed', 'Failed to load audit log'));
    } finally {
      setLoading(false);
    }
  }, [page, actionFilter, t]);

  useEffect(() => {
    loadAuditLog();
  }, [loadAuditLog]);

  const toggleExpand = useCallback((id: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const getActionColor = (action: string) => {
    switch (action.toLowerCase()) {
      case 'create':
        return 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400';
      case 'update':
        return 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400';
      case 'delete':
        return 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400';
      case 'upload':
        return 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-400';
      case 'export':
      case 'import':
        return 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400';
      default:
        return 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400';
    }
  };

  return (
    <Card className="p-6 bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-slate-100 dark:bg-slate-700 rounded-xl ring-1 ring-slate-200/60 dark:ring-slate-600/40">
            <ScrollText className="w-5 h-5 text-slate-600 dark:text-slate-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t('knowledgehub.admin.auditLog', 'Audit Log')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t('knowledgehub.admin.auditDesc', 'Track all system changes')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={actionFilter}
            onChange={(val) => {
              setActionFilter(val as string);
              setPage(1);
            }}
            options={ACTION_OPTIONS.map((o) => ({
              value: o.value,
              label: t(`knowledgehub.admin.action${o.label}`, o.label),
            }))}
            className="w-36"
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={loadAuditLog}
            disabled={loading}
            icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
          />
        </div>
      </div>

      {loading ? (
        <SectionLoader size="md" />
      ) : entries.length === 0 ? (
        <div className="text-center py-8">
          <ScrollText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t('knowledgehub.admin.auditEmpty', 'No audit entries found')}
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {entries.map((entry) => {
              const isExpanded = expandedIds.has(entry.id);
              return (
                <div
                  key={entry.id}
                  className={`p-3 border rounded-xl transition-colors cursor-pointer ${
                    isExpanded
                      ? 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700'
                      : 'bg-white dark:bg-slate-800/30 border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                  onClick={() => entry.details && toggleExpand(entry.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${getActionColor(entry.action)}`}>
                        {entry.action}
                      </span>
                      <span className="text-sm text-slate-700 dark:text-slate-200">
                        {entry.entitytype}
                        {entry.entityid ? ` #${entry.entityid}` : ''}
                      </span>
                      {entry.username && (
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          by {entry.username}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400 whitespace-nowrap">
                        {new Date(entry.timestamp).toLocaleString()}
                      </span>
                      {entry.details &&
                        (isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        ))}
                    </div>
                  </div>
                  {isExpanded && entry.details && (
                    <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                      <pre className="text-xs text-slate-600 dark:text-slate-400 whitespace-pre-wrap font-mono overflow-x-auto max-h-48">
                        {JSON.stringify(entry.details, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-center gap-3 pt-4 border-t border-slate-200 dark:border-slate-700 mt-4">
            <Button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              variant="outline"
              size="sm"
            >
              {t('common.previous', 'Previous')}
            </Button>
            <span className="px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {t('common.page', 'Page')} {page}
            </span>
            <Button
              onClick={() => setPage((p) => p + 1)}
              disabled={entries.length < 50}
              variant="outline"
              size="sm"
            >
              {t('common.next', 'Next')}
            </Button>
          </div>
        </>
      )}
    </Card>
  );
};

export default AuditLogSection;
