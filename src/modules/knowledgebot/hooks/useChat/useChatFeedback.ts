import { useEffect, useCallback, useRef } from 'react';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import { chatService } from '../../services/knowledgeBotService';
import { logger } from '@/utils/logger';
import type { ChatMessage } from '../../types';
import type { UseChatFeedbackReturn } from './types';
import { FEEDBACK_DEBOUNCE_MS, FEEDBACK_FLUSH_INTERVAL_MS, FEEDBACK_FLUSH_THRESHOLD } from './constants';

export function useChatFeedback(
  messagesRef: MutableRefObject<ChatMessage[]>,
  setMessages: Dispatch<SetStateAction<ChatMessage[]>>
): UseChatFeedbackReturn {
  const feedbackQueueRef = useRef<Array<{ chathistoryid: number; feedback: 'helpful' | 'not_helpful' }>>([]);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feedbackIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const flushFeedbackQueueSync = useCallback(() => {
    const queue = [...feedbackQueueRef.current];
    feedbackQueueRef.current = [];
    queue.forEach(item => {
      chatService.submitFeedback(item.chathistoryid, item.feedback).catch(() => {});
    });
  }, []);

  const flushFeedbackQueue = useCallback(async () => {
    const queue = [...feedbackQueueRef.current];
    feedbackQueueRef.current = [];
    for (const item of queue) {
      try {
        await chatService.submitFeedback(item.chathistoryid, item.feedback);
      } catch (error) {
        logger.error('useChat', 'Failed to submit feedback:', error);
      }
    }
  }, []);

  // Periodic flush interval + cleanup on unmount
  useEffect(() => {
    feedbackIntervalRef.current = setInterval(() => {
      if (feedbackQueueRef.current.length > 0) {
        flushFeedbackQueue();
      }
    }, FEEDBACK_FLUSH_INTERVAL_MS);

    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      if (feedbackIntervalRef.current) clearInterval(feedbackIntervalRef.current);
      flushFeedbackQueueSync();
    };
  }, [flushFeedbackQueue, flushFeedbackQueueSync]);

  const handleFeedback = useCallback((messageId: string, isHelpful: boolean) => {
    const message = messagesRef.current.find(m => m.id === messageId);
    if (!message?.chathistoryid) return;

    setMessages(prev => prev.map(m =>
      m.id === messageId ? { ...m, feedbackSubmitted: true } : m
    ));

    feedbackQueueRef.current.push({
      chathistoryid: message.chathistoryid,
      feedback: isHelpful ? 'helpful' : 'not_helpful',
    });

    if (feedbackQueueRef.current.length >= FEEDBACK_FLUSH_THRESHOLD) {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      flushFeedbackQueue();
      return;
    }

    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(flushFeedbackQueue, FEEDBACK_DEBOUNCE_MS);
  }, [messagesRef, setMessages, flushFeedbackQueue]);

  return { handleFeedback };
}
