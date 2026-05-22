/**
 * Document Type Detection Module
 * Detects document type from OCR text content
 */
import type { DocumentTypeCode } from '@/components/ui/document-validation/types';
import { DOCUMENT_PATTERNS, DOCUMENT_DETECTION } from './constants';

/**
 * Document type detection result
 */
export interface DetectionResult {
  type: DocumentTypeCode;
  confidence: number;
}

/**
 * Detect document type from text content
 */
export const detectDocumentType = (text: string): DetectionResult => {
  const lowerText = text.toLowerCase();
  const scores: Record<DocumentTypeCode, number> = {
    AADHAAR: 0,
    PAN: 0,
    DRIVING_LICENSE: 0,
    PASSPORT: 0,
    VOTER_ID: 0,
    GST_CERTIFICATE: 0,
    UTILITY_BILL: 0,
    BANK_STATEMENT: 0,
    UNKNOWN: 0,
  };

  // Check keywords and patterns for each document type
  for (const [docType, patterns] of Object.entries(DOCUMENT_PATTERNS) as [DocumentTypeCode, typeof DOCUMENT_PATTERNS.AADHAAR][]) {
    if (docType === 'UNKNOWN') continue;

    // Keyword matching
    for (const keyword of patterns.keywords) {
      if (lowerText.includes(keyword.toLowerCase())) {
        scores[docType] += DOCUMENT_DETECTION.KEYWORD_SCORE;
      }
    }

    // Pattern matching
    for (const pattern of patterns.patterns) {
      if (pattern.test(text)) {
        scores[docType] += DOCUMENT_DETECTION.PATTERN_SCORE;
      }
    }
  }

  // Find highest scoring type
  let maxScore = 0;
  let detectedType: DocumentTypeCode = 'UNKNOWN';

  for (const [docType, score] of Object.entries(scores) as [DocumentTypeCode, number][]) {
    if (score > maxScore) {
      maxScore = score;
      detectedType = docType;
    }
  }

  // Calculate confidence (normalized)
  const confidence = Math.min(100, Math.round((maxScore / DOCUMENT_DETECTION.MAX_POSSIBLE_SCORE) * 100));

  return {
    type: maxScore >= DOCUMENT_DETECTION.MIN_DETECTION_SCORE ? detectedType : 'UNKNOWN',
    confidence: maxScore >= DOCUMENT_DETECTION.MIN_DETECTION_SCORE ? confidence : 0,
  };
};

/**
 * Check if detected type matches expected type
 */
export const isDocumentTypeMatch = (
  detected: DocumentTypeCode,
  expected?: DocumentTypeCode
): boolean => {
  if (!expected) return true;
  if (detected === 'UNKNOWN') return true; // Unknown should not fail
  return detected === expected;
};
