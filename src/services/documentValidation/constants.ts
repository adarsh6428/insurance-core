/**
 * Document Validation Constants
 * Single source of truth for all validation thresholds and configurations
 */
import type { DocumentTypeCode } from '@/components/ui/document-validation/types';

// ============================================================================
// Image Quality Thresholds
// ============================================================================

export const IMAGE_QUALITY = {
  /** Maximum image dimension for analysis (performance optimization) */
  MAX_ANALYSIS_SIZE: 800,

  /** Minimum acceptable resolution */
  MIN_RESOLUTION: { width: 640, height: 480 },

  /** Critical resolution (below this is error, not warning) */
  CRITICAL_RESOLUTION: { width: 400, height: 300 },

  /** Sharpness thresholds (0-100 scale) */
  SHARPNESS: {
    /** Below this = critical blur error */
    CRITICAL: 25,
    /** Below this = blur warning */
    WARNING: 40,
    /** Above this = acceptable */
    ACCEPTABLE: 50,
  },

  /** Overall quality score thresholds */
  QUALITY_SCORE: {
    /** Below this = quality error */
    CRITICAL: 40,
    /** Below this = warning */
    WARNING: 60,
  },

  /** Glare detection: max percentage of overexposed pixels */
  GLARE_THRESHOLD: 0.05,

  /** Noise detection: percentage of high-variance patches */
  NOISE_THRESHOLD: 0.30,

  /** Weights for overall score calculation */
  SCORE_WEIGHTS: {
    sharpness: 0.4,
    brightness: 0.3,
    contrast: 0.3,
  },

  /** Score penalties */
  PENALTIES: {
    blur: 15,
    glare: 10,
    noise: 5,
  },
} as const;

// ============================================================================
// OCR Configuration
// ============================================================================

export const OCR_CONFIG = {
  /** Default language for OCR (English + Hindi for Indian documents) */
  DEFAULT_LANGUAGE: 'eng+hin',

  /** Progress stages mapping */
  PROGRESS_STAGES: {
    'loading tesseract core': 10,
    'initializing tesseract': 15,
    'loading language traineddata': 20,
    'initializing api': 25,
  },

  /** Recognition progress range (25% to 95%) */
  RECOGNITION_PROGRESS: {
    start: 25,
    range: 70,
  },
} as const;

// ============================================================================
// Document Type Detection
// ============================================================================

export const DOCUMENT_DETECTION = {
  /** Points for keyword match */
  KEYWORD_SCORE: 15,

  /** Points for pattern match */
  PATTERN_SCORE: 30,

  /** Minimum score to consider a document type detected */
  MIN_DETECTION_SCORE: 15,

  /** Maximum possible score for normalization */
  MAX_POSSIBLE_SCORE: 75,
} as const;

// ============================================================================
// Authenticity Check Thresholds
// ============================================================================

export const AUTHENTICITY = {
  /** Score thresholds */
  SCORE: {
    /** Below this = forged */
    FORGED: 60,
    /** Below this = uncertain */
    UNCERTAIN: 70,
  },

  /** Maximum suspicious indicators before marking as forged */
  MAX_SUSPICIOUS_INDICATORS: 2,

  /** Edge consistency: max ratio of suspicious edges */
  EDGE_SUSPICIOUS_RATIO: 0.005,

  /** Noise consistency: max normalized variance-of-variance */
  NOISE_VOV_THRESHOLD: 2.0,

  /** Score weights */
  WEIGHTS: {
    passRate: 60,
    confidence: 40,
  },

  /** Image size for authenticity analysis */
  ANALYSIS_SIZE: 600,

  /** Patch size for noise analysis */
  NOISE_PATCH_SIZE: 16,
} as const;

// ============================================================================
// Document Color Profiles (for authenticity check)
// ============================================================================

export interface ColorProfile {
  r: number;
  g: number;
  b: number;
  tolerance: number;
}

export interface DocumentColorConfig {
  dominantColors: ColorProfile[];
  expectedColorRatio: number;
}

export const DOCUMENT_COLOR_PROFILES: Record<DocumentTypeCode, DocumentColorConfig> = {
  PAN: {
    dominantColors: [
      { r: 230, g: 220, b: 190, tolerance: 40 }, // Beige background
      { r: 50, g: 80, b: 140, tolerance: 35 },   // Blue accents
    ],
    expectedColorRatio: 0.15,
  },
  AADHAAR: {
    dominantColors: [
      { r: 255, g: 140, b: 0, tolerance: 40 },   // Orange/saffron
      { r: 245, g: 245, b: 240, tolerance: 25 }, // White/cream
    ],
    expectedColorRatio: 0.10,
  },
  DRIVING_LICENSE: {
    dominantColors: [
      { r: 200, g: 50, b: 50, tolerance: 50 },   // Red elements
      { r: 50, g: 100, b: 180, tolerance: 50 },  // Blue elements
    ],
    expectedColorRatio: 0.05,
  },
  PASSPORT: {
    dominantColors: [
      { r: 25, g: 35, b: 85, tolerance: 30 },    // Navy blue
      { r: 240, g: 235, b: 220, tolerance: 30 }, // Cream pages
    ],
    expectedColorRatio: 0.10,
  },
  VOTER_ID: {
    dominantColors: [
      { r: 220, g: 220, b: 220, tolerance: 40 }, // Gray tones
    ],
    expectedColorRatio: 0.05,
  },
  GST_CERTIFICATE: {
    dominantColors: [],
    expectedColorRatio: 0,
  },
  UTILITY_BILL: {
    dominantColors: [],
    expectedColorRatio: 0,
  },
  BANK_STATEMENT: {
    dominantColors: [],
    expectedColorRatio: 0,
  },
  UNKNOWN: {
    dominantColors: [],
    expectedColorRatio: 0,
  },
};

// ============================================================================
// Document Element Patterns (for authenticity check)
// ============================================================================

export interface ElementPattern {
  pattern: RegExp;
  name: string;
  weight: number;
}

export const DOCUMENT_ELEMENT_PATTERNS: Partial<Record<DocumentTypeCode, ElementPattern[]>> = {
  PAN: [
    { pattern: /INCOME\s*TAX\s*DEPARTMENT/i, name: 'Income Tax Dept header', weight: 25 },
    { pattern: /PERMANENT\s*ACCOUNT\s*NUMBER/i, name: 'PAN text', weight: 20 },
    { pattern: /GOVT\.?\s*OF\s*INDIA|भारत\s*सरकार/i, name: 'Govt of India', weight: 20 },
    { pattern: /[A-Z]{5}\d{4}[A-Z]/, name: 'PAN format', weight: 35 },
  ],
  AADHAAR: [
    { pattern: /UNIQUE\s*IDENTIFICATION|UIDAI|आधार/i, name: 'UIDAI header', weight: 25 },
    { pattern: /GOVERNMENT\s*OF\s*INDIA|भारत\s*सरकार/i, name: 'Govt of India', weight: 15 },
    { pattern: /\d{4}\s*\d{4}\s*\d{4}/, name: 'Aadhaar number format', weight: 35 },
    { pattern: /VID|DOB|Date\s*of\s*Birth/i, name: 'Standard fields', weight: 15 },
    { pattern: /Male|Female|पुरुष|महिला/i, name: 'Gender field', weight: 10 },
  ],
  DRIVING_LICENSE: [
    { pattern: /DRIVING\s*LI[CS]EN[CS]E|TRANSPORT/i, name: 'DL header', weight: 30 },
    { pattern: /[A-Z]{2}\d{2}\s*\d{11}|[A-Z]{2}\d{13}/i, name: 'DL number format', weight: 30 },
    { pattern: /Valid|COV|Class|LMV|MCWG/i, name: 'DL fields', weight: 20 },
    { pattern: /RTO|Transport\s*Authority/i, name: 'Authority', weight: 20 },
  ],
  PASSPORT: [
    { pattern: /REPUBLIC\s*OF\s*INDIA|PASSPORT/i, name: 'Passport header', weight: 30 },
    { pattern: /[A-Z]\d{7}/, name: 'Passport number format', weight: 35 },
    { pattern: /Nationality|INDIAN|IND/i, name: 'Nationality', weight: 20 },
    { pattern: /Place\s*of\s*(?:Birth|Issue)|Expiry/i, name: 'Standard fields', weight: 15 },
  ],
  VOTER_ID: [
    { pattern: /ELECTION\s*COMMISSION|ELECTOR|EPIC/i, name: 'EC header', weight: 30 },
    { pattern: /[A-Z]{3}\d{7}/, name: 'EPIC number format', weight: 35 },
    { pattern: /PHOTO\s*IDENTITY|VOTER/i, name: 'Voter ID text', weight: 20 },
    { pattern: /Father|Husband|पिता|पति/i, name: 'Parent field', weight: 15 },
  ],
  GST_CERTIFICATE: [
    { pattern: /GST|GOODS\s*AND\s*SERVICES\s*TAX/i, name: 'GST header', weight: 30 },
    { pattern: /\d{2}[A-Z]{5}\d{4}[A-Z]\d[A-Z\d]{2}/, name: 'GSTIN format', weight: 40 },
    { pattern: /Registration|Certificate/i, name: 'Certificate text', weight: 15 },
    { pattern: /Legal\s*Name|Trade\s*Name/i, name: 'Business name fields', weight: 15 },
  ],
};

// ============================================================================
// Document Type Detection Patterns
// ============================================================================

export interface DocumentPattern {
  keywords: string[];
  patterns: RegExp[];
}

export const DOCUMENT_PATTERNS: Record<DocumentTypeCode, DocumentPattern> = {
  AADHAAR: {
    keywords: ['aadhaar', 'unique identification', 'uidai', 'government of india', 'आधार', 'भारत सरकार', 'मेरा आधार', 'मेरी पहचान', 'enrolment'],
    patterns: [
      /\d{4}\s?\d{4}\s?\d{4}/, // Full 12-digit Aadhaar
      /[Xx]{4}\s*[Xx]{4}\s*\d{4}/, // Masked Aadhaar (XXXX XXXX 1234)
      /VID\s*[:\s]*\d{4}\s*\d{4}\s*\d{4}\s*\d{4}/i, // VID (16 digits)
    ],
  },
  PAN: {
    keywords: ['permanent account number', 'income tax department', 'pan', 'आयकर विभाग'],
    patterns: [/[A-Z]{5}\d{4}[A-Z]/],
  },
  DRIVING_LICENSE: {
    keywords: ['driving licence', 'driving license', 'motor vehicles', 'transport', 'dl no'],
    patterns: [/[A-Z]{2}\d{2}\s?\d{11}/i, /DL-\d+/i],
  },
  PASSPORT: {
    keywords: ['passport', 'republic of india', 'type', 'nationality', 'पासपोर्ट'],
    patterns: [/[A-Z]\d{7}/],
  },
  VOTER_ID: {
    keywords: ['election commission', 'voter', 'epic', 'elector', 'निर्वाचन'],
    patterns: [/[A-Z]{3}\d{7}/],
  },
  GST_CERTIFICATE: {
    keywords: ['goods and services tax', 'gst', 'gstin', 'registration certificate'],
    patterns: [/\d{2}[A-Z]{5}\d{4}[A-Z]\d[A-Z\d]{2}/],
  },
  UTILITY_BILL: {
    keywords: ['electricity', 'water', 'gas', 'bill', 'consumer', 'account'],
    patterns: [/consumer\s*no/i, /account\s*no/i],
  },
  BANK_STATEMENT: {
    keywords: ['bank', 'statement', 'account', 'balance', 'transaction'],
    patterns: [/account\s*number/i, /ifsc/i],
  },
  UNKNOWN: {
    keywords: [],
    patterns: [],
  },
};

// ============================================================================
// Indian State Codes (for GSTIN extraction)
// ============================================================================

export const INDIAN_STATE_CODES: Record<string, string> = {
  '01': 'Jammu & Kashmir',
  '02': 'Himachal Pradesh',
  '03': 'Punjab',
  '04': 'Chandigarh',
  '05': 'Uttarakhand',
  '06': 'Haryana',
  '07': 'Delhi',
  '08': 'Rajasthan',
  '09': 'Uttar Pradesh',
  '10': 'Bihar',
  '11': 'Sikkim',
  '12': 'Arunachal Pradesh',
  '13': 'Nagaland',
  '14': 'Manipur',
  '15': 'Mizoram',
  '16': 'Tripura',
  '17': 'Meghalaya',
  '18': 'Assam',
  '19': 'West Bengal',
  '20': 'Jharkhand',
  '21': 'Odisha',
  '22': 'Chhattisgarh',
  '23': 'Madhya Pradesh',
  '24': 'Gujarat',
  '27': 'Maharashtra',
  '29': 'Karnataka',
  '32': 'Kerala',
  '33': 'Tamil Nadu',
  '36': 'Telangana',
  '37': 'Andhra Pradesh',
};

// ============================================================================
// File Validation
// ============================================================================

export const FILE_VALIDATION = {
  /** Default max file size in MB */
  DEFAULT_MAX_SIZE_MB: 5,

  /** Accepted image formats */
  ACCEPTED_IMAGE_FORMATS: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],

  /** Accepted document formats */
  ACCEPTED_DOCUMENT_FORMATS: ['application/pdf'],

  /** All accepted formats */
  get ALL_ACCEPTED_FORMATS() {
    return [...this.ACCEPTED_IMAGE_FORMATS, ...this.ACCEPTED_DOCUMENT_FORMATS];
  },
} as const;

// ============================================================================
// Suspicious Content Patterns
// ============================================================================

export const SUSPICIOUS_PATTERNS = {
  /** Sample/specimen watermarks */
  SAMPLE_WATERMARK: /SAMPLE|SPECIMEN|DEMO|TEST|FAKE|DUPLICATE|COPY/i,

  /** Common OCR noise words to filter out from names */
  NAME_NOISE_WORDS: ['of', 'the', 'and', 'co', 'nani', 'san', 'sri', 'shri', 'mr', 'mrs', 'ms', 'dr'],

  /** Header patterns to exclude when extracting names */
  HEADER_PATTERNS: /^(INCOME|TAX|DEPARTMENT|GOVERNMENT|INDIA|PERMANENT|ACCOUNT|NUMBER|SIGNATURE|UNIQUE|IDENTIFICATION|AUTHORITY|UIDAI|DRIVING|LICENCE|LICENSE|TRANSPORT|ELECTION|COMMISSION|PASSPORT|REPUBLIC|GOODS|SERVICES|GST|MINISTRY|EXTERNAL|AFFAIRS|भारत|सरकार|आयकर|विभाग|परिवहन|निर्वाचन)/i,
} as const;
