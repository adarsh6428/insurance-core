/**
 * BrowseByUnit - Browse content grouped by Knowledge Units
 * Features: Expandable unit cards, content grid, quick actions
 */
import React, { useState, useMemo } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import {
  ChevronDown,
  ChevronRight,
  FileText,
  Plus,
  Eye,
  Trash2,
  Sparkles,
} from 'lucide-react';
import { SectionLoader } from '@/components/ui';
import { Button } from '@/components/ui/Button';
import type {
  ContentStudioListItem,
  KnowledgeUnit,
  ContentType,
} from '../../../../types';
import { CONTENT_TYPE_ICONS, CONTENT_TYPE_COLORS } from '../../constants/contentTypeConfig';

interface BrowseByUnitProps {
  outputs: ContentStudioListItem[];
  units: KnowledgeUnit[];
  isLoading?: boolean;
  onViewContent: (id: number) => void;
  onDeleteContent: (id: number) => void;
  onCreateContent: (unitIds: number[]) => void;
}

interface GroupedContent {
  unit: KnowledgeUnit;
  outputs: ContentStudioListItem[];
}

export const BrowseByUnit: React.FC<BrowseByUnitProps> = ({
  outputs,
  units,
  isLoading,
  onViewContent,
  onDeleteContent,
  onCreateContent,
}) => {
  const { t } = useTranslation();
  const [expandedUnits, setExpandedUnits] = useState<Set<number>>(new Set());

  // Group outputs by knowledge unit
  const groupedByUnit = useMemo(() => {
    const grouped = new Map<number, GroupedContent>();

    // Initialize with all units that have content
    outputs.forEach((output) => {
      output.knowledgeunitids?.forEach((unitId) => {
        if (!grouped.has(unitId)) {
          const unit = units.find((u) => u.id === unitId);
          if (unit) {
            grouped.set(unitId, { unit, outputs: [] });
          }
        }
        grouped.get(unitId)?.outputs.push(output);
      });
    });

    // Sort by unit title
    return Array.from(grouped.values()).sort((a, b) =>
      a.unit.title.localeCompare(b.unit.title)
    );
  }, [outputs, units]);

  const toggleExpanded = (unitId: number) => {
    setExpandedUnits((prev) => {
      const next = new Set(prev);
      if (next.has(unitId)) {
        next.delete(unitId);
      } else {
        next.add(unitId);
      }
      return next;
    });
  };

  const getContentTypeIcon = (type: ContentType) => {
    return CONTENT_TYPE_ICONS[type] || <Sparkles className="w-4 h-4" />;
  };

  const getContentTypeColor = (type: ContentType) => {
    return CONTENT_TYPE_COLORS[type] || CONTENT_TYPE_COLORS.flashcards;
  };

  if (isLoading) {
    return <SectionLoader size="lg" padding="lg" />;
  }

  if (groupedByUnit.length === 0) {
    return (
      <div className="text-center py-12">
        <FileText className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">
          {t('knowledgehub.contentStudio.noContentByUnit', 'No content found')}
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {t(
            'knowledgehub.contentStudio.generateToSeeByUnit',
            'Generate content from your knowledge units to see it here'
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {groupedByUnit.map(({ unit, outputs: unitOutputs }) => {
        const isExpanded = expandedUnits.has(unit.id);
        const completedCount = unitOutputs.filter((o) => o.status === 'completed').length;
        const processingCount = unitOutputs.filter(
          (o) => o.status === 'processing' || o.status === 'queued'
        ).length;

        return (
          <div
            key={unit.id}
            className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-800"
          >
            {/* Unit Header */}
            <button
              onClick={() => toggleExpanded(unit.id)}
              className="w-full p-4 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
            >
              <div className="text-slate-400">
                {isExpanded ? (
                  <ChevronDown className="w-5 h-5" />
                ) : (
                  <ChevronRight className="w-5 h-5" />
                )}
              </div>

              <div className="flex-1 text-left min-w-0">
                <h3 className="font-medium text-slate-700 dark:text-slate-200 truncate">
                  {unit.title}
                </h3>
                {unit.summary && (
                  <p className="text-sm text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {unit.summary}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                {processingCount > 0 && (
                  <span className="px-2 py-1 text-xs bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded-full animate-pulse">
                    {processingCount} {t('knowledgehub.contentStudio.processing', 'processing')}
                  </span>
                )}
                <span className="px-2 py-1 text-xs bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-full">
                  {completedCount}{' '}
                  {completedCount === 1
                    ? t('knowledgehub.contentStudio.item', 'item')
                    : t('knowledgehub.contentStudio.items', 'items')}
                </span>
              </div>
            </button>

            {/* Expanded Content */}
            {isExpanded && (
              <div className="border-t border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-800/50">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {t('knowledgehub.contentStudio.generatedContent', 'Generated Content')}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onCreateContent([unit.id])}
                    className="text-xs"
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    {t('knowledgehub.contentStudio.generate', 'Generate')}
                  </Button>
                </div>

                {unitOutputs.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-4">
                    {t('knowledgehub.contentStudio.noContentYet', 'No content generated yet')}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {unitOutputs.map((output) => {
                      const colors = getContentTypeColor(output.contenttype);
                      return (
                        <div
                          key={output.id}
                          className={`p-3 rounded-lg border ${
                            output.status === 'completed'
                              ? 'border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700'
                              : output.status === 'failed'
                                ? 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20'
                                : 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20'
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <div className={`p-1.5 rounded ${colors.bg}`}>
                              <span className={colors.text}>
                                {getContentTypeIcon(output.contenttype)}
                              </span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                                {output.title ||
                                  t(
                                    `knowledgehub.contentStudio.contentTypes.${output.contenttype}`,
                                    output.contenttype
                                  )}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                                {output.status === 'processing' && (
                                  <span className="inline-flex items-center">
                                    <span className="w-1.5 h-1.5 bg-amber-500 rounded-full mr-1 animate-pulse" />
                                    {output.currentstep || output.status}
                                  </span>
                                )}
                                {output.status === 'queued' && (
                                  <span className="inline-flex items-center">
                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full mr-1" />
                                    {t('knowledgehub.contentStudio.queued', 'Queued')}
                                  </span>
                                )}
                                {output.status === 'completed' && (
                                  <span className="text-emerald-600 dark:text-emerald-400">
                                    {t('knowledgehub.contentStudio.ready', 'Ready')}
                                  </span>
                                )}
                                {output.status === 'failed' && (
                                  <span className="text-red-600 dark:text-red-400">
                                    {t('knowledgehub.contentStudio.failed', 'Failed')}
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>

                          {output.status === 'completed' && (
                            <div className="flex items-center gap-1 mt-2 pt-2 border-t border-slate-100 dark:border-slate-600">
                              <button
                                onClick={() => onViewContent(output.id)}
                                className="flex-1 px-2 py-1 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-600 rounded transition-colors flex items-center justify-center gap-1"
                              >
                                <Eye className="w-3 h-3" />
                                {t('knowledgehub.contentStudio.view', 'View')}
                              </button>
                              <button
                                onClick={() => onDeleteContent(output.id)}
                                className="px-2 py-1 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default BrowseByUnit;
