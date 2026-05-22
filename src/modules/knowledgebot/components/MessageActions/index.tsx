import React from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { Volume2, Square, Copy, Check } from 'lucide-react';
import { clsx } from 'clsx';
import { useChatMessageActions } from '@/modules/knowledgebot/hooks/useChatMessageActions';

interface MessageActionsProps {
  content: string;
  /** Compact mode for widget/inline (smaller text, no labels) */
  compact?: boolean;
  className?: string;
}

export const MessageActions: React.FC<MessageActionsProps> = ({ content, compact = false, className = '' }) => {
  const { t } = useTranslation();
  const { copied, isSpeaking, handleCopy, handleListen, canSpeak } = useChatMessageActions({ content });

  const iconSize = compact ? 'w-3 h-3' : 'w-3.5 h-3.5';

  return (
    <div className={clsx('flex items-center gap-1', className)}>
      {canSpeak && (
        <button
          onClick={handleListen}
          className={clsx(
            'inline-flex items-center gap-1 rounded-md transition-colors',
            compact ? 'p-1' : 'px-2 py-1 text-xs',
            isSpeaking
              ? 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/30'
              : 'text-slate-400 dark:text-slate-500 hover:text-violet-600 dark:hover:text-violet-400 hover:bg-slate-100 dark:hover:bg-slate-700'
          )}
          aria-label={isSpeaking ? t('common.stop', 'Stop') : t('common.listen', 'Listen')}
        >
          {isSpeaking ? <Square className={iconSize} /> : <Volume2 className={iconSize} />}
          {!compact && <span>{isSpeaking ? t('common.stop', 'Stop') : t('common.listen', 'Listen')}</span>}
        </button>
      )}
      <button
        onClick={handleCopy}
        className={clsx(
          'inline-flex items-center gap-1 rounded-md transition-colors',
          compact ? 'p-1' : 'px-2 py-1 text-xs',
          'text-slate-400 dark:text-slate-500 hover:text-violet-600 dark:hover:text-violet-400 hover:bg-slate-100 dark:hover:bg-slate-700'
        )}
        aria-label={t('common.copy', 'Copy')}
      >
        {copied ? <Check className={clsx(iconSize, 'text-emerald-500')} /> : <Copy className={iconSize} />}
        {!compact && <span>{copied ? t('common.copied', 'Copied') : t('common.copy', 'Copy')}</span>}
      </button>
    </div>
  );
};

export default MessageActions;
