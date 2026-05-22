/**
 * BrowseByCategory - Browse content grouped by Categories
 * Features: Category cards with content previews, expandable sections
 */
import React, { useState, useMemo } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import {
  ChevronDown,
  ChevronRight,
  FolderOpen,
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
  Category,
  ContentType,
} from '../../../../types';
import { CONTENT_TYPE_ICONS, CONTENT_TYPE_COLORS } from '../../constants/contentTypeConfig';

interface BrowseByCategoryProps {
  outputs: ContentStudioListItem[];
  units: KnowledgeUnit[];
  categories: Category[];
  isLoading?: boolean;
  onViewContent: (id: number) => void;
  onDeleteContent: (id: number) => void;
  onCreateContent: (categoryCode: string) => void;
}

interface GroupedContent {
  category: Category;
  outputs: ContentStudioListItem[];
  unitCount: number;
}

export const BrowseByCategory: React.FC<BrowseByCategoryProps> = ({
  outputs,
  units,
  categories,
  isLoading,
  onViewContent,
  onDeleteContent,
  onCreateContent,
}) => {
  const { t } = useTranslation();
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  // Group outputs by category
  const groupedByCategory = useMemo(() => {
    const grouped = new Map<string, GroupedContent>();

    outputs.forEach((output) => {
      // Get category from output directly or from linked units
      let categoryCode = output.categorycode;

      if (!categoryCode && output.knowledgeunitids?.length) {
        const unit = units.find((u) => output.knowledgeunitids?.includes(u.id));
        categoryCode = unit?.categorycode;
      }

      if (categoryCode) {
        if (!grouped.has(categoryCode)) {
          const category = categories.find(
            (c) => c.code === categoryCode || c.categorycode === categoryCode
          );
          if (category) {
            const categoryUnits = units.filter((u) => u.categorycode === categoryCode);
            grouped.set(categoryCode, {
              category,
              outputs: [],
              unitCount: categoryUnits.length,
            });
          }
        }
        const entry = grouped.get(categoryCode);
        if (entry && !entry.outputs.some((o) => o.id === output.id)) {
          entry.outputs.push(output);
        }
      }
    });

    // Sort by category name
    return Array.from(grouped.values()).sort((a, b) =>
      (a.category.displayname || a.category.name).localeCompare(
        b.category.displayname || b.category.name
      )
    );
  }, [outputs, units, categories]);

  const toggleExpanded = (categoryCode: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryCode)) {
        next.delete(categoryCode);
      } else {
        next.add(categoryCode);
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

  // Group content by type within a category
  const getContentByType = (outputs: ContentStudioListItem[]) => {
    const byType = new Map<ContentType, ContentStudioListItem[]>();
    outputs.forEach((output) => {
      if (!byType.has(output.contenttype)) {
        byType.set(output.contenttype, []);
      }
      byType.get(output.contenttype)?.push(output);
    });
    return byType;
  };

  if (isLoading) {
    return <SectionLoader size="lg" padding="lg" />;
  }

  if (groupedByCategory.length === 0) {
    return (
      <div className="text-center py-12">
        <FolderOpen className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">
          {t('knowledgehub.contentStudio.noContentByCategory', 'No content found')}
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {t(
            'knowledgehub.contentStudio.generateToSeeByCategory',
            'Generate content from your categories to see it here'
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {groupedByCategory.map(({ category, outputs: categoryOutputs, unitCount }) => {
        const isExpanded = expandedCategories.has(category.code);
        const completedCount = categoryOutputs.filter((o) => o.status === 'completed').length;
        const contentByType = getContentByType(categoryOutputs);
        const categoryCode = category.code || (category as any).categorycode;

        return (
          <div
            key={categoryCode}
            className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-800"
          >
            {/* Category Header */}
            <button
              onClick={() => toggleExpanded(categoryCode)}
              className="w-full p-4 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
            >
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center ${!category.color ? 'bg-slate-200 dark:bg-slate-700' : ''}`}
                style={category.color ? { backgroundColor: `${category.color}20` } : undefined}
              >
                {category.icon ? (
                  <span className="text-xl">{category.icon}</span>
                ) : (
                  <FolderOpen
                    className={`w-5 h-5 ${!category.color ? 'text-slate-500 dark:text-slate-400' : ''}`}
                    style={category.color ? { color: category.color } : undefined}
                  />
                )}
              </div>

              <div className="flex-1 text-left min-w-0">
                <h3 className="font-medium text-slate-700 dark:text-slate-200">
                  {category.displayname || category.name}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {unitCount}{' '}
                  {unitCount === 1
                    ? t('knowledgehub.contentStudio.unit', 'unit')
                    : t('knowledgehub.contentStudio.units', 'units')}{' '}
                  &bull; {completedCount}{' '}
                  {completedCount === 1
                    ? t('knowledgehub.contentStudio.contentItem', 'content item')
                    : t('knowledgehub.contentStudio.contentItems', 'content items')}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {/* Content type badges */}
                <div className="hidden sm:flex items-center gap-1">
                  {Array.from(contentByType.entries())
                    .slice(0, 4)
                    .map(([type, items]) => {
                      const colors = getContentTypeColor(type);
                      return (
                        <span
                          key={type}
                          className={`px-2 py-0.5 text-xs rounded-full ${colors.bg} ${colors.text}`}
                        >
                          {items.length}
                        </span>
                      );
                    })}
                </div>
                <div className="text-slate-400">
                  {isExpanded ? (
                    <ChevronDown className="w-5 h-5" />
                  ) : (
                    <ChevronRight className="w-5 h-5" />
                  )}
                </div>
              </div>
            </button>

            {/* Expanded Content */}
            {isExpanded && (
              <div className="border-t border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-800/50">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {t('knowledgehub.contentStudio.contentByType', 'Content by Type')}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onCreateContent(categoryCode)}
                    className="text-xs"
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    {t('knowledgehub.contentStudio.generateForCategory', 'Generate for Category')}
                  </Button>
                </div>

                {categoryOutputs.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-4">
                    {t('knowledgehub.contentStudio.noContentYet', 'No content generated yet')}
                  </p>
                ) : (
                  <div className="space-y-4">
                    {Array.from(contentByType.entries()).map(([type, items]) => {
                      const colors = getContentTypeColor(type);
                      return (
                        <div key={type}>
                          <div className="flex items-center gap-2 mb-2">
                            <span className={`p-1 rounded ${colors.bg}`}>
                              <span className={colors.text}>{getContentTypeIcon(type)}</span>
                            </span>
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                              {t(
                                `knowledgehub.contentStudio.contentTypes.${type}`,
                                type.replace('_', ' ')
                              )}
                            </span>
                            <span className="text-xs text-slate-400">({items.length})</span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 ml-7">
                            {items.map((output) => (
                              <div
                                key={output.id}
                                className={`p-2 rounded-lg border ${
                                  output.status === 'completed'
                                    ? 'border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700'
                                    : output.status === 'failed'
                                      ? 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20'
                                      : 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm text-slate-700 dark:text-slate-200 truncate">
                                      {output.title || `${type} #${output.id}`}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                      {output.status === 'completed' ? (
                                        <span className="text-emerald-600 dark:text-emerald-400">
                                          {t('knowledgehub.contentStudio.ready', 'Ready')}
                                        </span>
                                      ) : output.status === 'processing' ? (
                                        <span className="inline-flex items-center text-amber-600 dark:text-amber-400">
                                          <span className="w-1 h-1 bg-amber-500 rounded-full mr-1 animate-pulse" />
                                          {output.currentstep || 'Processing'}
                                        </span>
                                      ) : output.status === 'failed' ? (
                                        <span className="text-red-600 dark:text-red-400">
                                          {t('knowledgehub.contentStudio.failed', 'Failed')}
                                        </span>
                                      ) : (
                                        <span className="text-slate-400">
                                          {t('knowledgehub.contentStudio.queued', 'Queued')}
                                        </span>
                                      )}
                                    </p>
                                  </div>

                                  {output.status === 'completed' && (
                                    <div className="flex items-center gap-1 ml-2">
                                      <button
                                        onClick={() => onViewContent(output.id)}
                                        className="p-1 text-slate-500 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                                        title={t('knowledgehub.contentStudio.view', 'View')}
                                      >
                                        <Eye className="w-4 h-4" />
                                      </button>
                                      <button
                                        onClick={() => onDeleteContent(output.id)}
                                        className="p-1 text-slate-400 hover:text-red-500 transition-colors"
                                        title={t('knowledgehub.contentStudio.delete', 'Delete')}
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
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

export default BrowseByCategory;
