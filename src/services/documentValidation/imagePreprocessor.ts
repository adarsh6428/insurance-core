/**
 * Image Preprocessor Module
 * Handles image orientation correction, aspect ratio detection, and preprocessing
 * for optimal OCR results on ID documents
 */

/**
 * Check if image dimensions suggest it's rotated for an ID card
 * ID cards are landscape (width > height)
 */
export const isLikelyRotatedIdCard = (width: number, height: number): boolean => {
  // If height > width, image is portrait - ID cards should be landscape
  return height > width;
};

/**
 * Get the rotation needed to make a portrait image landscape
 */
export const getRotationForLandscape = (width: number, height: number): number => {
  if (height > width) {
    return 270; // Rotate 270° (or -90°) to make landscape
  }
  return 0;
};

/**
 * Rotate image by specified degrees using canvas
 * Returns a blob URL of the rotated image
 */
export const rotateImageToBlob = (
  file: File,
  degrees: number
): Promise<{ blob: Blob; width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    if (degrees === 0) {
      // No rotation needed, return original
      file.arrayBuffer().then(buffer => {
        const blob = new Blob([buffer], { type: file.type });
        // Still need dimensions
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => {
          URL.revokeObjectURL(url);
          resolve({ blob, width: img.width, height: img.height });
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error('Failed to load image'));
        };
        img.src = url;
      });
      return;
    }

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

        // For 90° or 270° rotation, swap dimensions
        const needsSwap = degrees === 90 || degrees === 270;
        const newWidth = needsSwap ? img.height : img.width;
        const newHeight = needsSwap ? img.width : img.height;

        canvas.width = newWidth;
        canvas.height = newHeight;

        // Move to center, rotate, then draw
        ctx.translate(newWidth / 2, newHeight / 2);
        ctx.rotate((degrees * Math.PI) / 180);
        ctx.drawImage(img, -img.width / 2, -img.height / 2);

        URL.revokeObjectURL(url);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve({ blob, width: newWidth, height: newHeight });
            } else {
              reject(new Error('Failed to create blob'));
            }
          },
          file.type || 'image/jpeg',
          0.95
        );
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
 * Get image dimensions without loading full image into memory
 */
export const getImageDimensions = (file: File): Promise<{ width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.width, height: img.height });
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };

    img.src = url;
  });
};

/**
 * Document patterns for validation
 * Used to verify OCR extracted correct orientation
 */
const VALIDATION_PATTERNS = {
  PAN: {
    // PAN number format: 5 letters, 4 digits, 1 letter (e.g., ABCDE1234F)
    numberPattern: /[A-Z]{5}[0-9]{4}[A-Z]/i,
    // Keywords that appear on PAN cards
    keywords: [
      'INCOME TAX',
      'PERMANENT ACCOUNT',
      'GOVT OF INDIA',
      'GOVERNMENT OF INDIA',
      'आयकर विभाग',
      'DEPT',
    ],
  },
  AADHAAR: {
    // Aadhaar number: 12 digits OR masked format (XXXX XXXX 1234) OR VID (16 digits)
    numberPattern: /(?:\d{4}\s*\d{4}\s*\d{4})|(?:[Xx]{4}\s*[Xx]{4}\s*\d{4})|(?:VID\s*[:\s]*\d{4}\s*\d{4}\s*\d{4}\s*\d{4})/i,
    keywords: [
      'AADHAAR',
      'UNIQUE IDENTIFICATION',
      'UIDAI',
      'आधार',
      'भारत सरकार',
      'GOVERNMENT OF INDIA',
      'मेरा आधार',
      'मेरी पहचान',
      'VID',
      'ENROLMENT',
    ],
  },
  DL: {
    // DL number varies by state
    numberPattern: /[A-Z]{2}[0-9]{2}\s*[0-9]{4,}/i,
    keywords: [
      'DRIVING',
      'LICENCE',
      'LICENSE',
      'TRANSPORT',
      'MOTOR VEHICLE',
    ],
  },
  VOTER_ID: {
    numberPattern: /[A-Z]{3}[0-9]{7}/i,
    keywords: [
      'ELECTION',
      'VOTER',
      'ELECTORAL',
      'ELECTORS PHOTO',
    ],
  },
  PASSPORT: {
    // Passport number: 1 letter + 7 digits
    numberPattern: /[A-Z][0-9]{7}/i,
    keywords: [
      'PASSPORT',
      'REPUBLIC OF INDIA',
      'NATIONALITY',
    ],
  },
};

/**
 * Check if OCR text contains expected document patterns
 * Returns confidence score (0-100) based on pattern matches
 */
export const validateDocumentPatterns = (
  text: string,
  expectedType?: string
): { isValid: boolean; confidence: number; matchedType: string | null } => {
  const upperText = text.toUpperCase();

  // If we have an expected type, check it first
  if (expectedType && expectedType in VALIDATION_PATTERNS) {
    const patterns = VALIDATION_PATTERNS[expectedType as keyof typeof VALIDATION_PATTERNS];
    const hasNumber = patterns.numberPattern.test(text);
    const keywordMatches = patterns.keywords.filter(kw =>
      upperText.includes(kw.toUpperCase())
    ).length;

    if (hasNumber || keywordMatches >= 1) {
      return {
        isValid: true,
        confidence: hasNumber ? 80 : 50 + (keywordMatches * 15),
        matchedType: expectedType,
      };
    }
  }

  // Check all document types
  for (const [docType, patterns] of Object.entries(VALIDATION_PATTERNS)) {
    const hasNumber = patterns.numberPattern.test(text);
    const keywordMatches = patterns.keywords.filter(kw =>
      upperText.includes(kw.toUpperCase())
    ).length;

    if (hasNumber && keywordMatches >= 1) {
      return {
        isValid: true,
        confidence: 90,
        matchedType: docType,
      };
    }

    if (hasNumber || keywordMatches >= 2) {
      return {
        isValid: true,
        confidence: hasNumber ? 70 : 40 + (keywordMatches * 15),
        matchedType: docType,
      };
    }
  }

  return {
    isValid: false,
    confidence: 0,
    matchedType: null,
  };
};

/**
 * Preprocess image for OCR
 * - Detects if rotation is needed based on aspect ratio
 * - Returns preprocessed image blob URL
 */
export const preprocessImageForOCR = async (
  file: File,
  _expectedDocumentType?: string // Reserved for future document-specific preprocessing
): Promise<{
  blobUrl: string;
  rotationApplied: number;
  originalDimensions: { width: number; height: number };
  processedDimensions: { width: number; height: number };
}> => {
  // Get original dimensions
  const dimensions = await getImageDimensions(file);

  // Check if rotation is needed (portrait image for ID card)
  const needsRotation = isLikelyRotatedIdCard(dimensions.width, dimensions.height);
  const rotation = needsRotation ? 270 : 0; // Rotate CCW to make landscape

  if (import.meta.env.DEV) {
    console.log(`Image preprocessing: ${dimensions.width}x${dimensions.height}, ` +
      `${needsRotation ? 'rotating 270°' : 'no rotation needed'}`);
  }

  // Apply rotation if needed
  const { blob, width, height } = await rotateImageToBlob(file, rotation);
  const blobUrl = URL.createObjectURL(blob);

  return {
    blobUrl,
    rotationApplied: rotation,
    originalDimensions: dimensions,
    processedDimensions: { width, height },
  };
};
