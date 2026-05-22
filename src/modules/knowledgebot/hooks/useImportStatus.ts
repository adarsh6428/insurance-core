/**
 * useImportStatus - Polls import status with exponential backoff until terminal state
 * Starts at 2s intervals, backs off to max 15s. Tracks consecutive errors.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { adminService } from '../services/knowledgeBotService';
import { logger } from '@/utils/logger';
import type { ImportResult } from '../types';

interface UseImportStatusReturn {
  importResult: ImportResult | null;
  polling: boolean;
  errorCount: number;
  startPolling: (importId: string) => void;
  stopPolling: () => void;
}

const TERMINAL_STATUSES = ['completed', 'completed_with_errors', 'failed'];
const INITIAL_POLL_INTERVAL = 2000;
const MAX_POLL_INTERVAL = 15000;
const BACKOFF_FACTOR = 1.5;
const MAX_POLL_ATTEMPTS = 200;
const MAX_CONSECUTIVE_ERRORS = 10;

export function useImportStatus(): UseImportStatusReturn {
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [polling, setPolling] = useState(false);
  const [errorCount, setErrorCount] = useState(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const importIdRef = useRef<string | null>(null);
  const attemptCountRef = useRef(0);
  const consecutiveErrorsRef = useRef(0);
  const currentIntervalRef = useRef(INITIAL_POLL_INTERVAL);

  const stopPolling = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setPolling(false);
    importIdRef.current = null;
  }, []);

  const scheduleNextPoll = useCallback((pollFn: () => void) => {
    timeoutRef.current = setTimeout(pollFn, currentIntervalRef.current);
  }, []);

  const poll = useCallback(async () => {
    if (!importIdRef.current) return;

    attemptCountRef.current += 1;
    if (attemptCountRef.current > MAX_POLL_ATTEMPTS) {
      logger.warn('useImportStatus', 'Import polling exceeded max attempts, stopping.');
      stopPolling();
      return;
    }

    try {
      const result = await adminService.getImportStatus(importIdRef.current);
      setImportResult(result);

      // Reset error tracking on success
      consecutiveErrorsRef.current = 0;
      setErrorCount(0);

      // Reset interval to initial on success (responsive when things are working)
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
      logger.error('useImportStatus', `Import status poll failed (${consecutiveErrorsRef.current}/${MAX_CONSECUTIVE_ERRORS}):`, err);

      if (consecutiveErrorsRef.current >= MAX_CONSECUTIVE_ERRORS) {
        logger.warn('useImportStatus', 'Too many consecutive errors, stopping import polling.');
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

  const startPolling = useCallback((importId: string) => {
    // Clean up any existing poll
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    importIdRef.current = importId;
    attemptCountRef.current = 0;
    consecutiveErrorsRef.current = 0;
    currentIntervalRef.current = INITIAL_POLL_INTERVAL;
    setPolling(true);
    setImportResult(null);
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

  return { importResult, polling, errorCount, startPolling, stopPolling };
}
