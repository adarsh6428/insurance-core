/**
 * Document Validation Service
 * Main entry point - combines all validation modules
 */
import type {
  DocumentValidationResult,
  ValidationStatus,
  ValidationError,
  ValidationWarning,
  ImageQualityResult,
  ExtractionResult,
  VerificationStatus,
  DocumentTypeCode,
  ValidationConfig,
  AuthenticityResult,
} from '@/components/ui/document-validation/types';
import { DEFAULT_VALIDATION_CONFIG } from '@/components/ui/document-validation/types';
import { IMAGE_QUALITY } from './constants';
import { analyzeImageQuality } from './imageQuality';
import { analyzeAuthenticity } from './authenticity';
import { extractTextFromImage } from './ocr';
import { detectDocumentType } from './detection';
import { extractFieldsFromText } from './extraction';

// Re-export modules for direct access
export { analyzeImageQuality, quickBlurCheck } from './imageQuality';
export { analyzeAuthenticity } from './authenticity';
export { extractTextFromImage } from './ocr';
export type { OCRConfig, OCRResult } from './ocr';
export { detectDocumentType } from './detection';
export type { DetectionResult } from './detection';
export { extractFieldsFromText } from './extraction';
export * from './constants';
export * from './utils';
export * from './imagePreprocessor';

// Import duplicate check utilities
import { checkForDuplicate, createUploadInfo } from './utils';
export type { UploadedDocumentInfo, DuplicateCheckResult } from './utils';
export { checkForDuplicate, createUploadInfo };

/**
 * Helper to create consistent result object
 */
const createResult = (
  status: ValidationStatus,
  isValid: boolean,
  errors: ValidationError[],
  warnings: ValidationWarning[],
  imageQuality: ImageQualityResult,
  extraction: ExtractionResult | undefined,
  authenticity: AuthenticityResult | undefined,
  verificationStatus: VerificationStatus,
  startTime: number
): DocumentValidationResult => ({
  status,
  isValid,
  errors,
  warnings,
  imageQuality,
  extraction,
  authenticity,
  verificationStatus,
  validatedAt: new Date(),
  processingTime: Date.now() - startTime,
});

/**
 * Create default image quality result for error cases
 */
const createDefaultImageQuality = (): ImageQualityResult => ({
  overallScore: 0,
  sharpness: 0,
  brightness: 0,
  contrast: 0,
  isBlurry: true,
  hasGlare: false,
  hasNoise: false,
  resolution: { width: 0, height: 0, isAdequate: false },
});

/**
 * Validate file format
 */
const validateFileFormat = (file: File): ValidationError | null => {
  const isImage = file.type.startsWith('image/');
  const isPdf = file.type === 'application/pdf';

  if (!isImage && !isPdf) {
    return {
      code: 'UNKNOWN_ERROR',
      message: 'Unsupported file format. Please upload an image or PDF.',
      severity: 'critical',
      suggestion: 'Use JPG, PNG, or PDF format.',
    };
  }

  return null;
};

/**
 * Analyze image quality and generate errors/warnings
 */
const processImageQuality = (
  quality: ImageQualityResult,
  config: ValidationConfig
): { errors: ValidationError[]; warnings: ValidationWarning[] } => {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  // Check blur
  if (quality.isBlurry) {
    if (quality.sharpness < IMAGE_QUALITY.SHARPNESS.CRITICAL) {
      errors.push({
        code: 'BLUR_DETECTED',
        message: 'Document image is too blurry to process.',
        severity: 'critical',
        suggestion: 'Please retake the photo with better focus and lighting.',
      });
    } else {
      warnings.push({
        code: 'LOW_SHARPNESS',
        message: 'Image quality is below optimal. Text may not be fully readable.',
        suggestion: 'Consider retaking for better results.',
      });
    }
  }

  // Check resolution
  if (!quality.resolution.isAdequate) {
    const { width, height } = quality.resolution;
    const { CRITICAL_RESOLUTION } = IMAGE_QUALITY;

    if (width < CRITICAL_RESOLUTION.width || height < CRITICAL_RESOLUTION.height) {
      errors.push({
        code: 'LOW_RESOLUTION',
        message: 'Image resolution is too low.',
        severity: 'error',
        suggestion: 'Upload a higher resolution image (minimum 640x480).',
      });
    } else {
      warnings.push({
        code: 'LOW_RESOLUTION',
        message: 'Image resolution is below recommended quality.',
        suggestion: 'For best results, use a higher resolution image.',
      });
    }
  }

  // Check glare
  if (quality.hasGlare) {
    warnings.push({
      code: 'GLARE_DETECTED',
      message: 'Glare or overexposed areas detected.',
      suggestion: 'Retake photo avoiding direct light reflection.',
    });
  }

  // Check overall quality threshold
  if (quality.overallScore < config.minQualityScore) {
    if (quality.overallScore < IMAGE_QUALITY.QUALITY_SCORE.CRITICAL) {
      errors.push({
        code: 'TEXT_NOT_READABLE',
        message: 'Document quality is too low for accurate processing.',
        severity: 'error',
        suggestion: 'Please upload a clearer image of the document.',
      });
    }
  }

  return { errors, warnings };
};

/**
 * Process authenticity results and generate errors/warnings
 *
 * Industry approach for photo-based document validation:
 * - Photos inherently have camera noise, lighting variations, compression artifacts
 * - Pixel-level checks (edge/noise) often fail on legitimate photos - use as warnings only
 * - Only flag TAMPERING_DETECTED for clear indicators (sample watermark, specimen text)
 * - Treat uncertain authenticity as informational, not blocking
 */
const processAuthenticityResult = (
  authenticity: AuthenticityResult
): { errors: ValidationError[]; warnings: ValidationWarning[] } => {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  // Check for CLEAR tampering indicators that warrant an error
  const clearTamperingIndicators = authenticity.suspiciousIndicators.filter(indicator =>
    /sample|specimen|watermark|fake|duplicate/i.test(indicator)
  );

  if (clearTamperingIndicators.length > 0) {
    // Only these clear indicators should trigger a tampering error
    errors.push({
      code: 'TAMPERING_DETECTED',
      message: 'Document may be forged or tampered with.',
      severity: 'error',
      suggestion: 'Please provide an original document or contact support.',
    });

    for (const indicator of clearTamperingIndicators) {
      warnings.push({
        code: 'FORGERY_INDICATOR',
        message: indicator,
        suggestion: 'Manual verification required.',
      });
    }
  } else if (!authenticity.isAuthentic || authenticity.authenticityScore < 60) {
    // Pixel-level analysis failures (edge/noise/color) are warnings, not errors
    // Photos of documents often fail these checks due to normal camera artifacts
    warnings.push({
      code: 'AUTHENTICITY_UNCERTAIN',
      message: 'Document authenticity could not be fully verified.',
      suggestion: 'Manual verification is recommended.',
    });

    // Add non-clear indicators as informational warnings
    for (const indicator of authenticity.suspiciousIndicators) {
      if (!clearTamperingIndicators.includes(indicator)) {
        warnings.push({
          code: 'AUTHENTICITY_INFO',
          message: indicator,
          suggestion: 'This may be due to photo quality, not tampering.',
        });
      }
    }
  }

  // Add authenticity warnings from the check itself
  for (const authWarning of authenticity.warnings) {
    if (!warnings.some(w => w.message === authWarning)) {
      warnings.push({
        code: 'AUTHENTICITY_WARNING',
        message: authWarning,
      });
    }
  }

  return { errors, warnings };
};

/**
 * Determine final validation status
 */
const determineFinalStatus = (
  errors: ValidationError[],
  warnings: ValidationWarning[],
  extraction?: ExtractionResult
): { status: ValidationStatus; isValid: boolean; verificationStatus: VerificationStatus } => {
  const criticalErrors = errors.filter(e => e.severity === 'critical');
  const regularErrors = errors.filter(e => e.severity === 'error');

  if (criticalErrors.length > 0) {
    return { status: 'invalid', isValid: false, verificationStatus: 'rejected' };
  }

  if (regularErrors.length > 0) {
    return { status: 'invalid', isValid: false, verificationStatus: 'needs_review' };
  }

  if (warnings.length > 0) {
    return { status: 'warning', isValid: true, verificationStatus: 'needs_review' };
  }

  return {
    status: 'valid',
    isValid: true,
    verificationStatus: extraction && extraction.fields.length > 0 ? 'verified' : 'needs_review',
  };
};

/**
 * Validation options
 */
export interface ValidateDocumentOptions {
  expectedType?: DocumentTypeCode;
  config?: ValidationConfig;
  onProgress?: (progress: number, stage: string) => void;
  /** Previously uploaded documents for duplicate detection */
  previousUploads?: import('./utils').UploadedDocumentInfo[];
}

/**
 * Validate a document file completely
 * Main entry point for document validation
 */
export const validateDocument = async (
  file: File,
  options: ValidateDocumentOptions = {}
): Promise<DocumentValidationResult> => {
  const {
    expectedType,
    config = DEFAULT_VALIDATION_CONFIG,
    onProgress,
    previousUploads = [],
  } = options;
  const startTime = Date.now();
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  let imageQuality: ImageQualityResult = createDefaultImageQuality();
  let extraction: ExtractionResult | undefined;
  let authenticity: AuthenticityResult | undefined;

  // Progress reporting helper
  const reportProgress = (progress: number, stage: string) => {
    onProgress?.(progress, stage);
  };

  try {
    // Step 1: Validate file format (0-5%)
    reportProgress(2, 'Validating file format...');
    const formatError = validateFileFormat(file);
    if (formatError) {
      errors.push(formatError);
      return createResult('invalid', false, errors, warnings, imageQuality, undefined, undefined, 'rejected', startTime);
    }
    reportProgress(5, 'File format valid');

    // Step 2: Analyze image quality (5-15%)
    if (file.type.startsWith('image/')) {
      try {
        reportProgress(8, 'Analyzing image quality...');
        imageQuality = await analyzeImageQuality(file);
        const qualityResults = processImageQuality(imageQuality, config);
        errors.push(...qualityResults.errors);
        warnings.push(...qualityResults.warnings);
        reportProgress(15, 'Quality analysis complete');
      } catch {
        warnings.push({
          code: 'QUALITY_CHECK_FAILED',
          message: 'Could not analyze image quality.',
        });
        reportProgress(15, 'Quality check skipped');
      }
    } else {
      reportProgress(15, 'PDF document detected');
    }

    // Step 3: OCR and text extraction (15-80%)
    // OCR module handles rotation detection automatically
    const criticalErrors = errors.filter(e => e.severity === 'critical');
    if (criticalErrors.length === 0) {
      try {
        reportProgress(18, 'Analyzing document orientation...');
        const ocrResult = await extractTextFromImage(file, {
          expectedDocumentType: expectedType,
          onProgress: (ocrProgress) => {
            // Map OCR progress (0-100) to our range (18-75)
            const mappedProgress = 18 + Math.round(ocrProgress * 0.57);
            reportProgress(mappedProgress, ocrProgress < 50 ? 'Extracting text...' : 'Processing document...');
          },
        });
        reportProgress(78, 'Detecting document type...');
        const detectedType = detectDocumentType(ocrResult.text);

        // Determine which type to use for extraction:
        // - If detection succeeded with good confidence, use detected type
        // - If detection failed but we have expectedType, use expectedType (user knows what they uploaded)
        // - Otherwise use detected type (even if UNKNOWN)
        const extractionType = (detectedType.type === 'UNKNOWN' || detectedType.confidence < 30) && expectedType
          ? expectedType
          : detectedType.type;

        reportProgress(80, 'Extracting fields...');
        const extractedFields = extractFieldsFromText(ocrResult.text, extractionType);

        // Also try expected type extraction if different and we got few fields
        let finalFields = extractedFields;
        if (expectedType && expectedType !== extractionType && extractedFields.length < 3) {
          const expectedTypeFields = extractFieldsFromText(ocrResult.text, expectedType);
          if (expectedTypeFields.length > extractedFields.length) {
            finalFields = expectedTypeFields;
          }
        }

        extraction = {
          documentType: detectedType.type !== 'UNKNOWN' ? detectedType.type : (expectedType || 'UNKNOWN'),
          documentTypeConfidence: detectedType.confidence,
          fields: finalFields,
          rawText: ocrResult.text,
          processingTime: Date.now() - startTime,
        };

        // Check document type match - only warn if we detected a DIFFERENT known type
        if (expectedType && detectedType.type !== expectedType && detectedType.type !== 'UNKNOWN' && detectedType.confidence > 50) {
          errors.push({
            code: 'WRONG_DOCUMENT_TYPE',
            message: `Expected ${expectedType} but detected ${detectedType.type}.`,
            severity: 'error',
            suggestion: `Please upload a valid ${expectedType} document.`,
          });
        }

        // Check if we could extract any meaningful data
        if (finalFields.length === 0) {
          warnings.push({
            code: 'NO_DATA_EXTRACTED',
            message: 'Could not extract data from the document.',
            suggestion: 'Ensure the document is clearly visible and properly aligned.',
          });
        }

        // Check for low confidence extractions
        const lowConfidenceFields = finalFields.filter(f => f.confidence === 'low');
        if (lowConfidenceFields.length > finalFields.length / 2) {
          warnings.push({
            code: 'LOW_EXTRACTION_CONFIDENCE',
            message: 'Some extracted data may be inaccurate.',
            suggestion: 'Please verify the extracted information.',
          });
        }

        // Step 4: Authenticity / Forgery Detection (80-95%)
        reportProgress(82, 'Checking authenticity...');
        try {
          authenticity = await analyzeAuthenticity(file, detectedType.type, ocrResult.text);
          reportProgress(92, 'Authenticity check complete');
          const authResults = processAuthenticityResult(authenticity);
          errors.push(...authResults.errors);
          warnings.push(...authResults.warnings);

          if (import.meta.env.DEV) {
            console.log('Authenticity Check:', {
              isAuthentic: authenticity.isAuthentic,
              score: authenticity.authenticityScore,
              checks: authenticity.checks.map(c => `${c.name}: ${c.passed ? 'PASS' : 'FAIL'} (${c.confidence}%)`),
            });
          }
        } catch {
          warnings.push({
            code: 'AUTHENTICITY_CHECK_FAILED',
            message: 'Could not complete authenticity verification.',
          });
          reportProgress(92, 'Authenticity check skipped');
        }

        // Step 5: Duplicate Detection (92-95%)
        if (previousUploads && previousUploads.length > 0 && finalFields.length > 0) {
          reportProgress(93, 'Checking for duplicates...');
          try {
            const duplicateResult = await checkForDuplicate(
              file,
              finalFields,
              extraction?.documentType || 'UNKNOWN',
              previousUploads
            );

            if (duplicateResult.isDuplicate) {
              errors.push({
                code: 'DUPLICATE_DOCUMENT',
                message: duplicateResult.message || 'This document has already been uploaded.',
                severity: 'error',
                suggestion: duplicateResult.duplicateType === 'exact_file'
                  ? 'Please upload a different document.'
                  : 'A document with this ID number already exists.',
              });
            }
          } catch {
            // Non-critical, continue without duplicate check
          }
        }
      } catch {
        warnings.push({
          code: 'OCR_FAILED',
          message: 'Text extraction encountered issues.',
          suggestion: 'Manual verification may be required.',
        });
        reportProgress(80, 'OCR failed');
      }
    }

    // Determine final status (95-100%)
    reportProgress(95, 'Finalizing results...');
    const { status, isValid, verificationStatus } = determineFinalStatus(errors, warnings, extraction);
    reportProgress(100, 'Validation complete');

    return createResult(status, isValid, errors, warnings, imageQuality, extraction, authenticity, verificationStatus, startTime);
  } catch {
    errors.push({
      code: 'UNKNOWN_ERROR',
      message: 'An unexpected error occurred during validation.',
      severity: 'error',
    });
    reportProgress(100, 'Validation failed');
    return createResult('invalid', false, errors, warnings, imageQuality, extraction, authenticity, 'needs_review', startTime);
  }
};
