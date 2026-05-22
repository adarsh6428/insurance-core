/**
 * Documentation Page - Embedded AI Stack Architecture docs
 * Renders the KnowledgeBot microservice documentation via iframe
 */
import React, { useState, useCallback, useRef } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import {
  BookText,
  RefreshCw,
  ExternalLink,
  Maximize2,
  Minimize2,
  AlertTriangle,
} from 'lucide-react';
import { Breadcrumb, Card } from '@/components/ui';
import { Button } from '@/components/ui/Button';
import { Tooltip } from '@/components/ui/Tooltip';
import { SectionLoader } from '@/components/ui';
import { ErrorBoundary, PageHeader } from '@/modules/knowledgebot/components';
import { useAuthStore } from '@/store';

const DOC_PATH = '/Documentation/KnowledgeBot-AI-Stack-Architecture.html';

/** Resolve the documentation URL from the selected environment's apiUrl */
function useDocUrl(): string {
  const baseUrl = useAuthStore((s) => s.selectedEnvironment?.apiUrl);
  const base = (baseUrl || 'http://localhost:45900').replace(/\/+$/, '');
  return `${base}${DOC_PATH}`;
}

const DocumentationContent: React.FC = () => {
  const { t } = useTranslation();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  const docUrl = useDocUrl();

  const handleLoad = useCallback(() => {
    setIsLoading(false);
    setHasError(false);
  }, []);

  const handleError = useCallback(() => {
    setIsLoading(false);
    setHasError(true);
  }, []);

  const handleRefresh = useCallback(() => {
    setIsLoading(true);
    setHasError(false);
    setIframeKey(k => k + 1);
  }, []);

  const handleOpenExternal = useCallback(() => {
    window.open(docUrl, '_blank', 'noopener,noreferrer');
  }, [docUrl]);

  const handleToggleFullscreen = useCallback(() => {
    setIsFullscreen(prev => !prev);
  }, []);

  return (
    <div className="space-y-4 p-4 md:p-6 animate-fade-in">
      <Breadcrumb
        items={[
          { label: t('knowledgehub.nav.title', 'Knowledge Hub'), href: '/knowledgehub/dashboard' },
          { label: t('knowledgehub.nav.documentation', 'Documentation') },
        ]}
      />

      <PageHeader
        title={t('knowledgehub.docs.title', 'Architecture Documentation')}
        subtitle={t('knowledgehub.docs.subtitle', 'KnowledgeBot AI Stack — system design, APIs, and data flow')}
        icon={<BookText className="w-6 h-6" />}
        gradient="from-cyan-600 to-teal-600"
      />

      {/* Toolbar */}
      <Card className={`bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60 ${isFullscreen ? 'fixed inset-0 z-50 rounded-none border-0 flex flex-col' : ''}`}>
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200/60 dark:border-slate-700/60">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-cyan-100 dark:bg-cyan-900/40 rounded-lg">
              <BookText className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {t('knowledgehub.docs.aiStackTitle', 'KnowledgeBot AI Stack Architecture')}
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 truncate max-w-xs">
                {docUrl}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Tooltip content={t('common.refresh', 'Refresh')}>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRefresh}
                disabled={isLoading}
                icon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
              />
            </Tooltip>
            <Tooltip content={t('knowledgehub.docs.openNewTab', 'Open in new tab')}>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleOpenExternal}
                icon={<ExternalLink className="w-4 h-4" />}
              />
            </Tooltip>
            <Tooltip content={isFullscreen
              ? t('knowledgehub.docs.exitFullscreen', 'Exit fullscreen')
              : t('knowledgehub.docs.fullscreen', 'Fullscreen')
            }>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleToggleFullscreen}
                icon={isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              />
            </Tooltip>
          </div>
        </div>

        {/* Iframe container */}
        <div className={`relative ${isFullscreen ? 'flex-1' : 'h-[calc(100vh-280px)] min-h-[400px]'}`}>
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white dark:bg-slate-900 z-10">
              <SectionLoader size="lg" />
            </div>
          )}

          {hasError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-white dark:bg-slate-900 z-10 gap-4">
              <div className="p-4 bg-amber-100 dark:bg-amber-900/30 rounded-2xl">
                <AlertTriangle className="w-10 h-10 text-amber-500" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {t('knowledgehub.docs.loadFailed', 'Unable to load documentation')}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-sm">
                  {t('knowledgehub.docs.loadFailedDesc', 'Make sure the KnowledgeBot service is running and accessible.')}
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleRefresh} icon={<RefreshCw className="w-4 h-4" />}>
                  {t('common.retry', 'Retry')}
                </Button>
                <Button variant="outline" size="sm" onClick={handleOpenExternal} icon={<ExternalLink className="w-4 h-4" />}>
                  {t('knowledgehub.docs.openDirectly', 'Open directly')}
                </Button>
              </div>
            </div>
          )}

          <iframe
            ref={iframeRef}
            key={iframeKey}
            src={docUrl}
            title={t('knowledgehub.docs.title', 'Architecture Documentation')}
            className="w-full h-full border-0"
            onLoad={handleLoad}
            onError={handleError}
            sandbox="allow-same-origin allow-scripts allow-popups"
          />
        </div>
      </Card>
    </div>
  );
};

const DocumentationPage: React.FC = () => (
  <ErrorBoundary>
    <DocumentationContent />
  </ErrorBoundary>
);

export { DocumentationPage };
export default DocumentationPage;
