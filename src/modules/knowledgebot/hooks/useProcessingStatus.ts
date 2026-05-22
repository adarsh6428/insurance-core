/**
 * useProcessingStatus - Polls processing status after file upload until terminal state
 * Starts at 2s intervals, backs off to max 15s on errors.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { knowledgeService } from '../services/knowledgeBotService';
import { logger } from '@/utils/logger';
import type { ProcessingStatus } from '../types';

interface UseProcessingStatusReturn {
  status: ProcessingStatus | null;
  polling: boolean;
  errorCount: number;
  startPolling: (processingId: number) => void;
  stopPolling: () => void;
}

const TERMINAL_STATUSES = ['completed', 'failed'];
const INITIAL_POLL_INTERVAL = 2000;
const MAX_POLL_INTERVAL = 15000;
const BACKOFF_FACTOR = 1.5;
const MAX_POLL_ATTEMPTS = 200;
const MAX_CONSECUTIVE_ERRORS = 10;

export function useProcessingStatus(): UseProcessingStatusReturn {
  const [status, setStatus] = useState<ProcessingStatus | null>(null);
  const [polling, setPolling] = useState(false);
  const [errorCount, setErrorCount] = useState(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const processingIdRef = useRef<number | null>(null);
  const attemptCountRef = useRef(0);
  const consecutiveErrorsRef = useRef(0);
  const currentIntervalRef = useRef(INITIAL_POLL_INTERVAL);

  const stopPolling = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setPolling(false);
    processingIdRef.current = null;
  }, []);

  const scheduleNextPoll = useCallback((pollFn: () => void) => {
    timeoutRef.current = setTimeout(pollFn, currentIntervalRef.current);
  }, []);

  const poll = useCallback(async () => {
    if (processingIdRef.current === null) return;

    attemptCountRef.current += 1;
    if (attemptCountRef.current > MAX_POLL_ATTEMPTS) {
      logger.warn('useProcessingStatus', 'Processing status polling exceeded max attempts, stopping.');
      stopPolling();
      return;
    }

    try {
      const result = await knowledgeService.getProcessingStatus(processingIdRef.current);
      setStatus(result);

      // Reset error tracking on success
      consecutiveErrorsRef.current = 0;
      setErrorCount(0);

      // Reset interval to initial on success
      currentIntervalRef.current = INITIAL_POLL_INTERVAL;

      if (TERMINAL_STATUSES.includes(result.status)) {
        stopPolling();
        return;
      }

      // Schedule next poll
      scheduleNextPoll(poll);
    } catch (err) {
      consecutiveErrorsRef.current += 1;
      setErrorCount(consecutiveErrorsRef.current);
      logger.error('useProcessingStatus', `Processing status poll failed (${consecutiveErrorsRef.current}/${MAX_CONSECUTIVE_ERRORS}):`, err);

      if (consecutiveErrorsRef.current >= MAX_CONSECUTIVE_ERRORS) {
        logger.warn('useProcessingStatus', 'Too many consecutive errors, stopping processing status polling.');
        stopPolling();
        return;
      }

      // Exponential backoff on errors
      currentIntervalRef.current = Math.min(
        currentIntervalRef.current * BACKOFF_FACTOR,
        MAX_POLL_INTERVAL
      );
      scheduleNextPoll(poll);
    }
  }, [stopPolling, scheduleNextPoll]);

  const startPolling = useCallback((processingId: number) => {
    // Clean up any existing poll
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    processingIdRef.current = processingId;
    attemptCountRef.current = 0;
    consecutiveErrorsRef.current = 0;
    currentIntervalRef.current = INITIAL_POLL_INTERVAL;
    setPolling(true);
    setStatus(null);
    setErrorCount(0);

    // Initial fetch
    poll();
  }, [poll]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return { status, polling, errorCount, startPolling, stopPolling };
}
