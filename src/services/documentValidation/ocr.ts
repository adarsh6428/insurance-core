/**
 * OCR Module
 * Tesseract.js wrapper for text extraction from document images
 * Uses smart preprocessing for rotated documents
 */
import Tesseract from 'tesseract.js';
import { OCR_CONFIG } from './constants';
import {
  preprocessImageForOCR,
  validateDocumentPatterns,
  rotateImageToBlob,
} from './imagePreprocessor';

/**
 * OCR configuration options
 */
export interface OCRConfig {
  /** Languages to use for OCR (default: 'eng+hin' for English and Hindi) */
  language?: string;
  /** Progress callback (0-100) */
  onProgress?: (progress: number) => void;
  /** Expected document type for smarter rotation detection */
  expectedDocumentType?: string;
  /** Skip rotation detection (use original orientation) */
  skipRotationDetection?: boolean;
}

/**
 * OCR extraction result
 */
export interface OCRResult {
  text: string;
  confidence: number;
  /** Rotation applied to get best result (0, 90, 180, 270) */
  rotationApplied: number;
}

/**
 * Run Tesseract OCR on an image URL
 * Suppresses Tesseract WASM parameter warnings
 */
const runTesseract = async (
  imageUrl: string,
  language: string,
  onProgress?: (progress: number) => void
): Promise<{ text: string; confidence: number }> => {
  // Suppress Tesseract WASM warnings temporarily
  const originalWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    const msg = String(args[0] || '');
    // Filter out Tesseract parameter warnings
    if (!msg.includes('Parameter not found:')) {
      originalWarn.apply(console, args);
    }
  };

  try {
    const result = await Tesseract.recognize(imageUrl, language, {
      logger: (m) => {
        if (onProgress && m.status === 'recognizing text') {
          // Map Tesseract progress (0-1) to our range (0-100)
          onProgress(Math.round(m.progress * 100));
        }
      },
    });

    return {
      text: (result.data.text || '').trim(),
      confidence: Math.round(result.data.confidence || 0),
    };
  } finally {
    // Restore original console.warn
    console.warn = originalWarn;
  }
};

/**
 * Rotations to try if initial OCR doesn't find document patterns
 */
const ROTATION_ATTEMPTS = [90, 180, 270] as const;

/**
 * Extract text from image using Tesseract.js OCR
 *
 * Smart rotation detection:
 * 1. If image is portrait (ID cards are landscape), auto-rotate first
 * 2. Run OCR and validate document patterns
 * 3. If patterns not found, try other rotations
 */
export const extractTextFromImage = async (
  file: File,
  config?: OCRConfig
): Promise<OCRResult> => {
  const language = config?.language || OCR_CONFIG.DEFAULT_LANGUAGE;
  const skipRotation = config?.skipRotationDetection || false;

  try {
    // Step 1: Smart preprocessing - rotate portrait images for ID cards
    config?.onProgress?.(5);

    let processedUrl: string;
    let initialRotation = 0;

    if (!skipRotation && file.type.startsWith('image/')) {
      try {
        const preprocessed = await preprocessImageForOCR(file, config?.expectedDocumentType);
        processedUrl = preprocessed.blobUrl;
        initialRotation = preprocessed.rotationApplied;

        if (import.meta.env.DEV && initialRotation !== 0) {
          console.log(`Pre-rotated image by ${initialRotation}° (portrait → landscape)`);
        }
      } catch {
        // Preprocessing failed, use original
        processedUrl = URL.createObjectURL(file);
      }
    } else {
      processedUrl = URL.createObjectURL(file);
    }

    config?.onProgress?.(15);

    // Step 2: Run OCR on preprocessed image
    try {
      const result = await runTesseract(processedUrl, language, (progress) => {
        // Map OCR progress (0-100) to our range (15-70)
        config?.onProgress?.(15 + Math.round(progress * 0.55));
      });

      URL.revokeObjectURL(processedUrl);

      if (import.meta.env.DEV) {
        console.log(`OCR @ ${initialRotation}°: ${result.confidence}% confidence, ${result.text.length} chars`);
      }

      // Step 3: Validate document patterns
      config?.onProgress?.(72);
      const validation = validateDocumentPatterns(result.text, config?.expectedDocumentType);

      if (validation.isValid || skipRotation) {
        config?.onProgress?.(100);

        if (import.meta.env.DEV) {
          console.log(`Document validated: ${validation.matchedType || 'generic'} (${validation.confidence}% pattern confidence)`);
        }

        return {
          text: result.text,
          confidence: result.confidence,
          rotationApplied: initialRotation,
        };
      }

      // Step 4: If patterns not found, try other rotations
      if (import.meta.env.DEV) {
        console.log('Document patterns not found, trying other rotations...');
      }

      let bestResult = {
        text: result.text,
        confidence: result.confidence,
        rotation: initialRotation,
        patternScore: validation.confidence,
      };

      // Calculate remaining rotations to try (excluding the one we already tried)
      const rotationsToTry = ROTATION_ATTEMPTS.filter(r => {
        const effectiveRotation = (initialRotation + r) % 360;
        return effectiveRotation !== 0; // Skip if we'd end up at 0 (which we might have started with)
      });

      const progressPerRotation = 25 / (rotationsToTry.length || 1);

      for (let i = 0; i < rotationsToTry.length; i++) {
        const additionalRotation = rotationsToTry[i];
        const totalRotation = (initialRotation + additionalRotation) % 360;
        const baseProgress = 75 + i * progressPerRotation;

        config?.onProgress?.(Math.round(baseProgress));

        try {
          // Rotate from original file
          const { blob } = await rotateImageToBlob(file, totalRotation);
          const rotatedUrl = URL.createObjectURL(blob);

          const rotatedResult = await runTesseract(rotatedUrl, language);
          URL.revokeObjectURL(rotatedUrl);

          const rotatedValidation = validateDocumentPatterns(
            rotatedResult.text,
            config?.expectedDocumentType
          );

          if (import.meta.env.DEV) {
            console.log(`OCR @ ${totalRotation}°: ${rotatedResult.confidence}% OCR, ` +
              `${rotatedValidation.confidence}% pattern match`);
          }

          // Compare using pattern score primarily, OCR confidence secondarily
          const currentScore = bestResult.patternScore * 2 + bestResult.confidence;
          const newScore = rotatedValidation.confidence * 2 + rotatedResult.confidence;

          if (newScore > currentScore) {
            bestResult = {
              text: rotatedResult.text,
              confidence: rotatedResult.confidence,
              rotation: totalRotation,
              patternScore: rotatedValidation.confidence,
            };

            // If we found a good match, stop trying
            if (rotatedValidation.confidence >= 70) {
              if (import.meta.env.DEV) {
                console.log(`Good pattern match found at ${totalRotation}°, stopping`);
              }
              break;
            }
          }
        } catch {
          // Rotation failed, continue with next
        }
      }

      config?.onProgress?.(100);

      if (import.meta.env.DEV) {
        console.log(`=== OCR Complete ===`);
        console.log(`Best: ${bestResult.rotation}° rotation, ${bestResult.confidence}% OCR, ` +
          `${bestResult.patternScore}% pattern`);
      }

      return {
        text: bestResult.text,
        confidence: bestResult.confidence,
        rotationApplied: bestResult.rotation,
      };

    } catch (ocrError) {
      URL.revokeObjectURL(processedUrl);
      throw ocrError;
    }
  } catch {
    return {
      text: '',
      confidence: 0,
      rotationApplied: 0,
    };
  }
};

/**
 * Extract text from multiple images (batch processing)
 */
export const extractTextFromImages = async (
  files: File[],
  config?: OCRConfig
): Promise<OCRResult[]> => {
  const results: OCRResult[] = [];
  const totalFiles = files.length;

  for (let i = 0; i < totalFiles; i++) {
    const file = files[i];
    const baseProgress = (i / totalFiles) * 100;
    const progressRange = 100 / totalFiles;

    const result = await extractTextFromImage(file, {
      ...config,
      onProgress: (progress) => {
        const overallProgress = baseProgress + (progress / 100) * progressRange;
        config?.onProgress?.(Math.round(overallProgress));
      },
    });

    results.push(result);
  }

  return results;
};
