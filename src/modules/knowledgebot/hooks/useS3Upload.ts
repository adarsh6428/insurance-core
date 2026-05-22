/**
 * useS3Upload - Hook for direct S3 upload via pre-signed URL
 * Uses XMLHttpRequest for real upload progress tracking
 */
import { useState, useCallback } from 'react';
import { knowledgeService } from '../services/knowledgeBotService';
import type { ProcessingStatus, UploadUrlResponse } from '../types';

interface S3UploadState {
  uploading: boolean;
  progress: number;
  sessionId: string | null;
  error: string | null;
}

interface UseS3UploadReturn extends S3UploadState {
  uploadToS3: (file: File, sourcetype: string, categorycode?: string, tags?: string[]) => Promise<ProcessingStatus | null>;
  reset: () => void;
}

export function useS3Upload(): UseS3UploadReturn {
  const [state, setState] = useState<S3UploadState>({
    uploading: false,
    progress: 0,
    sessionId: null,
    error: null,
  });

  const reset = useCallback(() => {
    setState({ uploading: false, progress: 0, sessionId: null, error: null });
  }, []);

  const uploadToS3 = useCallback(async (
    file: File,
    sourcetype: string,
    categorycode?: string,
    tags?: string[]
  ): Promise<ProcessingStatus | null> => {
    setState({ uploading: true, progress: 0, sessionId: null, error: null });

    try {
      // Step 1: Get pre-signed URL
      const urlResponse: UploadUrlResponse = await knowledgeService.getUploadUrl({
        filename: file.name,
        contenttype: file.type || 'application/octet-stream',
        filesizebytes: file.size,
        sourcetype,
        categorycode,
        tags,
      });

      setState(prev => ({ ...prev, sessionId: urlResponse.uploadsessionid, progress: 5 }));

      // Step 2: Upload directly to S3 via XMLHttpRequest for progress tracking
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open(urlResponse.httpmethod || 'PUT', urlResponse.uploadurl);

        // Set required headers
        if (urlResponse.requiredheaders) {
          Object.entries(urlResponse.requiredheaders).forEach(([key, value]) => {
            xhr.setRequestHeader(key, value);
          });
        }
        xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percent = Math.round((event.loaded / event.total) * 80) + 5; // 5-85%
            setState(prev => ({ ...prev, progress: percent }));
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            setState(prev => ({ ...prev, progress: 85 }));
            resolve();
          } else {
            reject(new Error(`S3 upload failed with status ${xhr.status}`));
          }
        };

        xhr.onerror = () => reject(new Error('Network error during S3 upload'));
        xhr.ontimeout = () => reject(new Error('S3 upload timed out'));
        xhr.timeout = 300000; // 5 minutes

        xhr.send(file);
      });

      // Step 3: Confirm upload
      setState(prev => ({ ...prev, progress: 90 }));
      const processingStatus = await knowledgeService.confirmUpload(
        urlResponse.uploadsessionid,
        file.size
      );

      setState(prev => ({ ...prev, progress: 100, uploading: false }));
      return processingStatus;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Upload failed';
      setState(prev => ({ ...prev, uploading: false, error: errorMsg }));
      return null;
    }
  }, []);

  return { ...state, uploadToS3, reset };
}
