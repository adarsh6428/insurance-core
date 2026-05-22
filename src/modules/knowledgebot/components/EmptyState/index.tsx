/**
 * EmptyState - Reusable empty state component with illustration
 * Shows helpful message and CTA when no data is available
 */
import React from 'react';
import { LucideIcon, FileQuestion, FolderOpen, Search, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useTranslation } from '@/context/LanguageContext';

type EmptyStateVariant = 'default' | 'search' | 'upload' | 'folder';

interface EmptyStateProps {
  variant?: EmptyStateVariant;
  icon?: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  className?: string;
}

const variantIcons: Record<EmptyStateVariant, LucideIcon> = {
  default: FileQuestion,
  search: Search,
  upload: Upload,
  folder: FolderOpen,
};

const variantColors: Record<EmptyStateVariant, string> = {
  default: 'text-slate-400 bg-slate-100 dark:bg-slate-800',
  search: 'text-blue-400 bg-blue-50 dark:bg-blue-900/20',
  upload: 'text-amber-400 bg-amber-50 dark:bg-amber-900/20',
  folder: 'text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20',
};

export const EmptyState: React.FC<EmptyStateProps> = ({
  variant = 'default',
  icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  className = '',
}) => {
  const Icon = icon || variantIcons[variant];
  const colorClass = variantColors[variant];

  return (
    <div
      className={`flex flex-col items-center justify-center py-12 px-6 text-center ${className}`}
      role="status"
      aria-label={title}
    >
      {/* Illustration */}
      <div className={`p-6 rounded-full ${colorClass} mb-6`}>
        <Icon className="w-12 h-12" aria-hidden="true" />
      </div>

      {/* Title */}
      <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">
        {title}
      </h3>

      {/* Description */}
      {description && (
        <p className="text-slate-500 dark:text-slate-400 max-w-md mb-6">
          {description}
        </p>
      )}

      {/* Actions */}
      {(actionLabel || secondaryActionLabel) && (
        <div className="flex items-center gap-3">
          {secondaryActionLabel && onSecondaryAction && (
            <Button variant="outline" onClick={onSecondaryAction}>
              {secondaryActionLabel}
            </Button>
          )}
          {actionLabel && onAction && (
            <Button variant="primary" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

// Pre-configured empty states with i18n support
export const NoKnowledgeUnitsState: React.FC<{ onAdd?: () => void }> = ({ onAdd }) => {
  const { t } = useTranslation();
  return (
    <EmptyState
      variant="folder"
      title={t('knowledgehub.emptyState.noUnits.title', 'No knowledge units yet')}
      description={t('knowledgehub.emptyState.noUnits.description', 'Start building your knowledge base by adding your first knowledge unit. You can add documents, text content, or upload files.')}
      actionLabel={t('knowledgehub.emptyState.noUnits.action', 'Add Knowledge Unit')}
      onAction={onAdd}
    />
  );
};

export const NoSearchResultsState: React.FC<{ query: string; onClear?: () => void }> = ({
  query,
  onClear,
}) => {
  const { t } = useTranslation();
  return (
    <EmptyState
      variant="search"
      title={t('knowledgehub.emptyState.noResults.title', 'No results found')}
      description={t('knowledgehub.emptyState.noResults.description', `We couldn't find any knowledge units matching "{{query}}". Try adjusting your search terms or filters.`, { query })}
      actionLabel={t('knowledgehub.emptyState.noResults.action', 'Clear Search')}
      onAction={onClear}
    />
  );
};

export const NoCategoriesState: React.FC<{ onAdd?: () => void }> = ({ onAdd }) => {
  const { t } = useTranslation();
  return (
    <EmptyState
      variant="folder"
      title={t('knowledgehub.emptyState.noCategories.title', 'No categories yet')}
      description={t('knowledgehub.emptyState.noCategories.description', 'Create categories to organize your knowledge units. Categories help users find relevant information faster.')}
      actionLabel={t('knowledgehub.emptyState.noCategories.action', 'Add Category')}
      onAction={onAdd}
    />
  );
};

export const NoFilesSelectedState: React.FC<{ onSelect?: () => void }> = ({ onSelect }) => {
  const { t } = useTranslation();
  return (
    <EmptyState
      variant="upload"
      title={t('knowledgehub.emptyState.noFiles.title', 'No files selected')}
      description={t('knowledgehub.emptyState.noFiles.description', 'Drag and drop files here or click to browse. Supported formats: PDF, DOC, DOCX, TXT, MD, MP3, WAV, MP4.')}
      actionLabel={t('knowledgehub.emptyState.noFiles.action', 'Select Files')}
      onAction={onSelect}
    />
  );
};

export default EmptyState;
