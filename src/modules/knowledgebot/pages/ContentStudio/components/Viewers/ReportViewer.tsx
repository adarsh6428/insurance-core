/**
 * ReportViewer - PDF report viewer with download option
 * Features: Embedded PDF viewer, download button
 */
import React from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { AlertTriangle, Download } from 'lucide-react';

interface ReportViewerProps {
  s3url?: string;
}

export const ReportViewer: React.FC<ReportViewerProps> = ({ s3url }) => {
  const { t } = useTranslation();

  if (!s3url) {
    return (
      <div className="p-10 text-center bg-slate-100 dark:bg-slate-800 rounded-xl">
        <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
        <p className="text-slate-500">
          {t('knowledgehub.contentStudio.reportNotReady', 'Report is not available yet.')}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* PDF Viewer */}
      <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
        <iframe
          src={`${s3url}#toolbar=1&navpanes=0`}
          className="w-full h-[500px]"
          title="Report PDF"
        />
      </div>

      {/* Download option */}
      <div className="flex justify-center">
        <a
          href={s3url}
          download
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg transition-colors"
        >
          <Download className="w-4 h-4" />
          {t('knowledgehub.contentStudio.downloadReport', 'Download Report')}
        </a>
      </div>
    </div>
  );
};

export default ReportViewer;
