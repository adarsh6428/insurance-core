import { useState, useCallback, useRef } from 'react';
import type { MutableRefObject } from 'react';
import { chatService } from '../../services/knowledgeBotService';
import type { UseChatSuggestionsReturn } from './types';
import { DEFAULT_SUGGESTIONS } from './constants';

export function useChatSuggestions(
  sessionIdRef: MutableRefObject<string>
): UseChatSuggestionsReturn {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [followUpSuggestions, setFollowUpSuggestions] = useState<string[]>([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const suggestionsAbortRef = useRef<AbortController | null>(null);

  const loadSuggestions = useCallback(async (category?: string) => {
    suggestionsAbortRef.current?.abort();
    const controller = new AbortController();
    suggestionsAbortRef.current = controller;

    setIsLoadingSuggestions(true);
    try {
      const result = await chatService.getSuggestedQuestions(category, sessionIdRef.current);
      if (!controller.signal.aborted) {
        setSuggestions(result);
      }
    } catch (error: any) {
      if (error?.name !== 'AbortError' && !controller.signal.aborted) {
        setSuggestions(DEFAULT_SUGGESTIONS);
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingSuggestions(false);
      }
    }
  }, [sessionIdRef]);

  const clearSuggestions = useCallback(() => {
    suggestionsAbortRef.current?.abort();
    setSuggestions([]);
    setIsLoadingSuggestions(false);
  }, []);

  return {
    suggestions,
    followUpSuggestions,
    isLoadingSuggestions,
    loadSuggestions,
    clearSuggestions,
    setFollowUpSuggestions,
  };
}
