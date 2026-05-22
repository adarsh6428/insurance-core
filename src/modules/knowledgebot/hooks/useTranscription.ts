/**
 * useTranscription - Hook for fetching transcription data
 */
import { useQuery } from '@tanstack/react-query';
import { transcriptionService } from '../services/knowledgeBotService';

export function useTranscription(id?: number, uid?: string, enabled = true) {
  return useQuery({
    queryKey: ['transcription', id, uid],
    queryFn: () => transcriptionService.getTranscription(id, uid),
    enabled: enabled && (!!id || !!uid),
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: 1,
  });
}
