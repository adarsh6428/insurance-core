/**
 * Document Validation Utilities
 * Common helper functions for text cleaning and extraction
 */
import { SUSPICIOUS_PATTERNS } from './constants';

// ============================================================================
// Duplicate Detection
// ============================================================================

/**
 * Generate a hash of file content for duplicate detection
 * Uses SHA-256 via SubtleCrypto API
 */
export const generateFileHash = async (file: File): Promise<string> => {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

/**
 * Extract document ID from extracted fields for content-based duplicate detection
 */
export const extractDocumentId = (fields: Array<{ key: string; value: string }>): string | null => {
  // Priority order for document IDs
  const idKeys = ['aadhaarNumber', 'panNumber', 'licenseNumber', 'passportNumber', 'epicNumber', 'gstin', 'vid'];

  for (const key of idKeys) {
    const field = fields.find(f => f.key === key);
    if (field?.value) {
      // Normalize: remove spaces, dashes, convert to uppercase
      return field.value.replace(/[\s\-]/g, '').toUpperCase();
    }
  }
  return null;
};

/**
 * Duplicate check result
 */
export interface DuplicateCheckResult {
  isDuplicate: boolean;
  duplicateType: 'none' | 'exact_file' | 'same_document_id';
  matchedDocumentType?: string;
  message?: string;
}

/**
 * Previously uploaded document info for duplicate checking
 */
export interface UploadedDocumentInfo {
  fileHash: string;
  documentId: string | null;
  documentType: string;
  fileName: string;
}

/**
 * Check if document is a duplicate of previously uploaded documents
 */
export const checkForDuplicate = async (
  file: File,
  extractedFields: Array<{ key: string; value: string }>,
  _documentType: string,
  previousUploads: UploadedDocumentInfo[]
): Promise<DuplicateCheckResult> => {
  // 1. Check file hash (exact duplicate)
  const fileHash = await generateFileHash(file);
  const exactMatch = previousUploads.find(doc => doc.fileHash === fileHash);

  if (exactMatch) {
    return {
      isDuplicate: true,
      duplicateType: 'exact_file',
      matchedDocumentType: exactMatch.documentType,
      message: `This exact file was already uploaded as ${exactMatch.documentType}`,
    };
  }

  // 2. Check document ID (same document, different scan)
  const documentId = extractDocumentId(extractedFields);
  if (documentId) {
    const idMatch = previousUploads.find(doc => doc.documentId === documentId);
    if (idMatch) {
      return {
        isDuplicate: true,
        duplicateType: 'same_document_id',
        matchedDocumentType: idMatch.documentType,
        message: `A document with this ID number was already uploaded as ${idMatch.documentType}`,
      };
    }
  }

  return {
    isDuplicate: false,
    duplicateType: 'none',
  };
};

/**
 * Create upload info for storing after successful validation
 */
export const createUploadInfo = async (
  file: File,
  extractedFields: Array<{ key: string; value: string }>,
  documentType: string
): Promise<UploadedDocumentInfo> => {
  return {
    fileHash: await generateFileHash(file),
    documentId: extractDocumentId(extractedFields),
    documentType,
    fileName: file.name,
  };
};

// ============================================================================
// Text Cleaning Utilities
// ============================================================================

/**
 * Clean OCR text by removing noise and artifacts
 */
export const cleanOCRText = (text: string): string => {
  return text
    .replace(/[^\w\s@./\-:,()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Clean a name string - remove OCR artifacts and trailing single chars
 */
export const cleanName = (name: string): string => {
  let cleaned = name
    .replace(/[^A-Za-z\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Remove trailing/leading single letters (OCR noise)
  cleaned = cleaned.replace(/\s+[A-Za-z]$/i, '').trim();
  cleaned = cleaned.replace(/^[A-Za-z]\s+/i, '').trim();

  // Remove noise words
  const noiseWords = SUSPICIOUS_PATTERNS.NAME_NOISE_WORDS as readonly string[];
  const words = cleaned.split(' ').filter(w =>
    w.length >= 2 && !noiseWords.includes(w.toLowerCase())
  );
  cleaned = words.join(' ');

  return cleaned.toUpperCase();
};

/**
 * Clean address - normalize and format
 */
export const cleanAddress = (address: string): string => {
  return address
    .replace(/\n+/g, ', ')
    .replace(/,\s*,/g, ',')
    .replace(/\s+/g, ' ')
    .replace(/^[,\s]+|[,\s]+$/g, '')
    .trim();
};

// ============================================================================
// Date Extraction
// ============================================================================

/**
 * Extract date from text in various formats common in Indian documents
 */
export const extractDate = (text: string): string | null => {
  const datePatterns = [
    /(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/,
    /(\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2})/,
    /(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})/i,
    /(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2}),?\s+(\d{4})/i,
    /(?:Year\s*of\s*Birth|YOB)[:\s]*(\d{4})/i,
  ];

  for (const pattern of datePatterns) {
    const match = text.match(pattern);
    if (match) return match[1];
  }
  return null;
};

/**
 * Extract all dates from text
 */
export const extractAllDates = (text: string): string[] => {
  const dates: string[] = [];
  const patterns = [
    /\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4}/g,
    /\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2}/g,
    /\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}/gi,
  ];

  for (const pattern of patterns) {
    const matches = text.match(pattern);
    if (matches) dates.push(...matches);
  }
  return [...new Set(dates)];
};

// ============================================================================
// Field Extraction Helpers
// ============================================================================

/**
 * Extract gender from text (handles Hindi and English)
 */
export const extractGender = (text: string): string | null => {
  if (/\b(female|महिला|f)\b/i.test(text)) return 'Female';
  if (/\b(male|पुरुष|m)\b/i.test(text)) return 'Male';
  return null;
};

/**
 * Extract pincode from text (Indian 6-digit pincode)
 */
export const extractPincode = (text: string): string | null => {
  const pincodeMatch = text.match(/\b(\d{6})\b/);
  if (pincodeMatch && pincodeMatch[1][0] !== '0') {
    return pincodeMatch[1];
  }
  return null;
};

/**
 * Common OCR garbage patterns that look like names but aren't
 * These match the ENTIRE cleaned name string
 */
const OCR_GARBAGE_PATTERNS = [
  /^[SWAM\s]+$/i,
  /^[AW\s]+$/i,
  /^[ILSE\s]+$/i,
  /^[FEET\s]+$/i,
  /^[HRA\s]+$/i,
  /^[SAL\s]+$/i,
  /^[EE\s]+$/i,
  /^[A-Z]{1,2}\s+[A-Z]{1,2}$/i, // Two very short words like "AW EE"
  /^([A-Z]{2}\s+){2,}[A-Z]{2,4}$/i, // Multiple 2-letter words + short word: "QR WH BA ETRE"
  // OCR-garbled header text from Indian ID documents
  /GOV[E]?[MN]{1,2}ENT/i,       // GOVERNMENT, GOVEMMENT, GOVNMENT
  /OFINDIA|OFINGIA/i,           // OF INDIA garbled
  /INCOM[E]?\s*TAX/i,           // INCOME TAX
  /DEPART[MN]?ENT/i,            // DEPARTMENT
  /IDENTIF/i,                   // IDENTIFICATION
  /AUTHOR[I]?TY/i,              // AUTHORITY
  /UNIQUE/i,                    // UNIQUE
  /AADHAAR|ADHAAR|AADHAR/i,     // Aadhaar variations
  /UIDAI/i,                     // UIDAI
  /PERMANENT|ACCOUNT/i,         // PAN card headers
  /REPUBLIC/i,                  // REPUBLIC OF INDIA
];

/**
 * Document header words that should never appear in a person's name
 * These are template/label words from ID documents
 */
const BLOCKED_NAME_WORDS = new Set([
  'GOVERNMENT', 'INDIA', 'UNIQUE', 'IDENTIFICATION', 'AUTHORITY',
  'UIDAI', 'AADHAAR', 'PERMANENT', 'ACCOUNT', 'DEPARTMENT', 'TAX',
  'ADDRESS', 'VID', 'DOB', 'MALE', 'FEMALE', 'REPUBLIC', 'MINISTRY',
  'ELECTION', 'COMMISSION', 'TRANSPORT', 'PASSPORT', 'DRIVING', 'LICENSE',
]);

/**
 * Check if a short word (2-3 chars) looks like a valid name part
 * Valid: common prefixes/suffixes like "RAJ", "DEV", "LAL", "JI"
 * Invalid: random letter combos like "AOE", "QR", "SE", "CS"
 */
const isValidShortNamePart = (word: string): boolean => {
  const upper = word.toUpperCase();

  // For 2-char words, ONLY allow known valid initials/titles
  // Be very strict - most 2-char combos are garbage
  if (upper.length === 2) {
    const validTwoChar = new Set([
      'MR', 'DR', 'MS', 'JI', 'MD', 'SK', 'AK', 'PK', 'RK', 'VK',
    ]);
    return validTwoChar.has(upper);
  }

  // For 3-char words, check known valid parts first
  const validThreeChar = new Set([
    'RAJ', 'DEV', 'LAL', 'RAM', 'JHA', 'DAS', 'ROY', 'SEN', 'ALI',
    'DEB', 'PAL', 'BAL', 'MAL', 'RAO', 'SAH', 'JHA', 'LAL', 'TEJ',
  ]);

  if (validThreeChar.has(upper)) return true;

  // Reject unusual patterns
  // All vowels: AOE, EIA, etc.
  if (/^[AEIOU]+$/.test(upper)) return false;

  // All same letter repeated: AAA, BBB
  if (/^(.)\1+$/.test(upper)) return false;

  // Very unusual consonant-only: QRX, ZWX, etc.
  if (/^[BCDFGHJKLMNPQRSTVWXYZ]+$/.test(upper)) return false;

  // Must have at least one vowel for 3-char words
  const hasVowel = /[AEIOU]/.test(upper);
  if (!hasVowel) return false;

  // Must have at least one common consonant
  const hasCommonConsonant = /[BCDFGHJKLMNPRSTVW]/.test(upper);
  if (!hasCommonConsonant) return false;

  return true;
};

/**
 * Check if a name has valid structure for an Indian name
 * Uses structural analysis instead of blacklisting individual garbage words
 */
const hasValidNameStructure = (words: string[]): boolean => {
  if (words.length === 0) return false;

  // Single word: must be 4+ characters
  if (words.length === 1) {
    return words[0].length >= 4;
  }

  // Multiple words: analyze structure
  const lengths = words.map(w => w.length);
  const avgLength = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const maxLength = Math.max(...lengths);
  const minLength = Math.min(...lengths);

  // QR garbage pattern: all words are short (2-4 chars) and similar length
  // Real names: at least one word is 4+ chars, varied lengths
  // e.g., garbage = [3,3,3] - all same, all short
  // e.g., real name = [5,7] - varied lengths, has longer word

  // Must have at least one word with 4+ characters
  if (maxLength < 4) return false;

  // If all words are very short (≤3 chars), likely garbage
  if (maxLength <= 3) return false;

  // If multiple words and all same short length (2-3), likely garbage
  if (words.length >= 2 && maxLength <= 3 && maxLength - minLength <= 1) {
    return false;
  }

  // If average word length < 3.5 for multi-word names, suspicious
  if (words.length >= 2 && avgLength < 3.5) return false;

  // For 3+ word names, at least one should be 5+ chars (real surname/name)
  if (words.length >= 3 && maxLength < 5) return false;

  // Check short words (2-3 chars) for validity
  for (const word of words) {
    if (word.length <= 3 && !isValidShortNamePart(word)) {
      return false;
    }
  }

  return true;
};

/**
 * Check if a line looks like a name (heuristic)
 * Uses structural validation instead of blacklisting
 */
export const isLikelyName = (line: string): boolean => {
  const cleaned = cleanName(line);
  if (cleaned.length < 4) return false;

  // Check against known garbage patterns (whole string)
  for (const pattern of OCR_GARBAGE_PATTERNS) {
    if (pattern.test(cleaned)) return false;
  }

  const words = cleaned.split(' ').filter(w => w.length >= 2);
  if (words.length < 1 || words.length > 5) return false;

  // Check for blocked words (headers, locations, labels)
  for (const word of words) {
    if (BLOCKED_NAME_WORDS.has(word.toUpperCase())) {
      return false;
    }
  }

  // All words should be alphabetic
  if (!words.every(word => /^[A-Z]+$/i.test(word))) return false;

  // Structural validation - the key check
  if (!hasValidNameStructure(words)) return false;

  // For two-word names, allow initials pattern like "KUMAR S" or "A SHARMA"
  if (words.length === 2) {
    const [first, second] = words;
    // At least one word should be 4+ chars
    if (first.length < 4 && second.length < 4) return false;
  }

  return true;
};

/**
 * Check if a line is a header/label (not data)
 */
export const isHeaderLine = (line: string): boolean => {
  return SUSPICIOUS_PATTERNS.HEADER_PATTERNS.test(line.trim());
};

// ============================================================================
// Image Orientation & Rotation
// ============================================================================

/**
 * EXIF Orientation values:
 * 1 = Normal
 * 2 = Flipped horizontally
 * 3 = Rotated 180°
 * 4 = Flipped vertically
 * 5 = Rotated 90° CW + flipped horizontally
 * 6 = Rotated 90° CW (common for phone photos taken in portrait)
 * 7 = Rotated 90° CCW + flipped horizontally
 * 8 = Rotated 90° CCW
 */
type ExifOrientation = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

/**
 * Read EXIF orientation from image file
 * Returns orientation value (1-8) or 1 if not found
 */
export const getExifOrientation = async (file: File): Promise<ExifOrientation> => {
  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      const view = new DataView(e.target?.result as ArrayBuffer);

      // Check for JPEG magic bytes
      if (view.getUint16(0, false) !== 0xFFD8) {
        resolve(1); // Not JPEG, assume normal orientation
        return;
      }

      const length = view.byteLength;
      let offset = 2;

      while (offset < length) {
        if (view.getUint16(offset, false) === 0xFFE1) {
          // Found EXIF marker
          const exifLength = view.getUint16(offset + 2, false);

          // Check for "Exif" string
          const exifString = String.fromCharCode(
            view.getUint8(offset + 4),
            view.getUint8(offset + 5),
            view.getUint8(offset + 6),
            view.getUint8(offset + 7)
          );

          if (exifString !== 'Exif') {
            offset += 2 + exifLength;
            continue;
          }

          // Get byte order (little or big endian)
          const tiffOffset = offset + 10;
          const littleEndian = view.getUint16(tiffOffset, false) === 0x4949;

          // Get IFD0 offset
          const ifd0Offset = tiffOffset + view.getUint32(tiffOffset + 4, littleEndian);
          const numEntries = view.getUint16(ifd0Offset, littleEndian);

          // Search for orientation tag (0x0112)
          for (let i = 0; i < numEntries; i++) {
            const entryOffset = ifd0Offset + 2 + i * 12;
            const tag = view.getUint16(entryOffset, littleEndian);

            if (tag === 0x0112) {
              const orientation = view.getUint16(entryOffset + 8, littleEndian);
              resolve((orientation >= 1 && orientation <= 8 ? orientation : 1) as ExifOrientation);
              return;
            }
          }

          resolve(1); // Orientation tag not found
          return;
        }

        // Move to next marker
        const markerLength = view.getUint16(offset + 2, false);
        offset += 2 + markerLength;
      }

      resolve(1); // No EXIF data found
    };

    reader.onerror = () => resolve(1);

    // Only read first 64KB for EXIF (it's always at the beginning)
    reader.readAsArrayBuffer(file.slice(0, 65536));
  });
};

/**
 * Correct image orientation based on EXIF data
 * Returns a new File with corrected orientation
 */
export const correctImageOrientation = async (file: File): Promise<File> => {
  // Only process JPEG images (which have EXIF)
  if (!file.type.startsWith('image/')) {
    return file;
  }

  const orientation = await getExifOrientation(file);

  // If orientation is normal (1), no correction needed
  if (orientation === 1) {
    return file;
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          URL.revokeObjectURL(url);
          resolve(file); // Return original if canvas fails
          return;
        }

        // Determine canvas size based on rotation
        const needsSwap = orientation >= 5 && orientation <= 8;
        canvas.width = needsSwap ? img.height : img.width;
        canvas.height = needsSwap ? img.width : img.height;

        // Apply transformation based on orientation
        ctx.save();

        switch (orientation) {
          case 2: // Flip horizontal
            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
            break;
          case 3: // Rotate 180°
            ctx.translate(canvas.width, canvas.height);
            ctx.rotate(Math.PI);
            break;
          case 4: // Flip vertical
            ctx.translate(0, canvas.height);
            ctx.scale(1, -1);
            break;
          case 5: // Rotate 90° CW + flip horizontal
            ctx.translate(canvas.width, 0);
            ctx.rotate(Math.PI / 2);
            ctx.scale(1, -1);
            break;
          case 6: // Rotate 90° CW
            ctx.translate(canvas.width, 0);
            ctx.rotate(Math.PI / 2);
            break;
          case 7: // Rotate 90° CCW + flip horizontal
            ctx.translate(0, canvas.height);
            ctx.rotate(-Math.PI / 2);
            ctx.scale(1, -1);
            break;
          case 8: // Rotate 90° CCW
            ctx.translate(0, canvas.height);
            ctx.rotate(-Math.PI / 2);
            break;
        }

        // Draw the image with transformation applied
        ctx.drawImage(img, 0, 0);
        ctx.restore();

        // Convert canvas to blob
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(url);
            if (blob) {
              // Create new File with same name but corrected orientation
              const correctedFile = new File([blob], file.name, {
                type: file.type,
                lastModified: file.lastModified,
              });

              if (import.meta.env.DEV) {
                console.log(`Image orientation corrected: ${orientation} → 1 (normal)`);
              }

              resolve(correctedFile);
            } else {
              resolve(file);
            }
          },
          file.type,
          0.95 // Quality for JPEG
        );
      } catch (error) {
        URL.revokeObjectURL(url);
        console.error('Error correcting orientation:', error);
        resolve(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image for orientation correction'));
    };

    img.src = url;
  });
};

// ============================================================================
// Image Processing Helpers
// ============================================================================

/**
 * Load image data for pixel analysis
 */
export const loadImageData = (file: File, maxSize: number = 600): Promise<{
  data: ImageData;
  width: number;
  height: number;
}> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error('Canvas context not available'));
          return;
        }

        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        URL.revokeObjectURL(url);
        resolve({ data: imageData, width: canvas.width, height: canvas.height });
      } catch (error) {
        URL.revokeObjectURL(url);
        reject(error);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };

    img.src = url;
  });
};

/**
 * Convert pixel data to grayscale value
 */
export const toGrayscale = (r: number, g: number, b: number): number => {
  return 0.299 * r + 0.587 * g + 0.114 * b;
};

// ============================================================================
// Confidence Level Mapping
// ============================================================================

import type { ConfidenceLevel } from '@/components/ui/document-validation/types';

/**
 * Map confidence score (0-100) to confidence level
 */
export const scoreToConfidenceLevel = (score: number): ConfidenceLevel => {
  if (score >= 85) return 'high';
  if (score >= 60) return 'medium';
  return 'low';
};

/**
 * Calculate average confidence from multiple scores
 */
export const averageConfidence = (scores: number[]): number => {
  if (scores.length === 0) return 0;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
};
