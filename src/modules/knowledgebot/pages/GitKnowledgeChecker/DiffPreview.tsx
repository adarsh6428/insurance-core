import React, { useState } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { ChevronDown, ChevronUp, Copy, Check } from 'lucide-react';

interface DiffPreviewProps {
  diff: string;
  commitSha?: string;
  maxLines?: number;
}

const lineStyle = (line: string): string => {
  if (line.startsWith('+') && !line.startsWith('+++'))
    return 'bg-green-50 text-green-800 dark:bg-green-950/40 dark:text-green-300';
  if (line.startsWith('-') && !line.startsWith('---'))
    return 'bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-300';
  if (line.startsWith('@@'))
    return 'bg-blue-50 text-blue-600 font-semibold dark:bg-blue-950/30 dark:text-blue-400';
  if (line.startsWith('diff --git') || line.startsWith('index '))
    return 'bg-gray-100 text-gray-500 font-mono text-xs dark:bg-slate-800 dark:text-slate-500';
  return 'text-gray-700 dark:text-slate-300';
};

export const DiffPreview: React.FC<DiffPreviewProps> = ({
  diff,
  commitSha,
  maxLines = 50,
}) => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!diff) return null;

  const lines = diff.split('\n');
  const visibleLines = expanded ? lines : lines.slice(0, maxLines);
  const hasMore = lines.length > maxLines;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(diff);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mt-3 border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-gray-50 dark:bg-slate-800/80 border-b border-gray-200 dark:border-slate-700">
        <span className="text-xs font-medium text-gray-600 dark:text-slate-400">
          {t('knowledgehub.gitChecker.diff.title', 'Diff Preview')}
          {commitSha && (
            <span className="ml-2 font-mono text-gray-400 dark:text-slate-500">
              {commitSha.substring(0, 7)}
            </span>
          )}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400 dark:text-slate-500">
            {t('knowledgehub.gitChecker.diff.lines', `${lines.length} line${lines.length !== 1 ? 's' : ''}`, { count: lines.length, plural: lines.length !== 1 ? 's' : '' })}
          </span>
          <button
            onClick={handleCopy}
            className="p-1 rounded hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors"
            title={t('knowledgehub.gitChecker.diff.copyDiff', 'Copy diff')}
            aria-label={t('knowledgehub.gitChecker.diff.copyDiff', 'Copy diff')}
          >
            {copied ? (
              <Check size={12} className="text-green-500 dark:text-green-400" />
            ) : (
              <Copy size={12} className="text-gray-400 dark:text-slate-500" />
            )}
          </button>
        </div>
      </div>

      {/* Diff content */}
      <div className="overflow-x-auto max-h-96 overflow-y-auto">
        <pre className="text-xs leading-5">
          {visibleLines.map((line, i) => (
            <div
              key={i}
              className={`px-3 py-0 ${lineStyle(line)} border-b border-gray-50 dark:border-slate-800`}
            >
              <span className="inline-block w-8 text-right mr-3 text-gray-300 dark:text-slate-600 select-none">
                {i + 1}
              </span>
              {line || ' '}
            </div>
          ))}
        </pre>
      </div>

      {/* Show more/less */}
      {hasMore && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full flex items-center justify-center gap-1 px-3 py-1.5 bg-gray-50 dark:bg-slate-800/80 border-t border-gray-200 dark:border-slate-700 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
        >
          {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          {expanded
            ? t('knowledgehub.gitChecker.diff.showLess', 'Show less')
            : t('knowledgehub.gitChecker.diff.showMore', `Show ${lines.length - maxLines} more lines`, { count: lines.length - maxLines })}
        </button>
      )}
    </div>
  );
};
