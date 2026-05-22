/**
 * Field Extraction Module
 * Extracts structured fields from OCR text based on document type
 */
import type { ExtractedField, ConfidenceLevel, DocumentTypeCode } from '@/components/ui/document-validation/types';
import { INDIAN_STATE_CODES } from './constants';
import { cleanName, cleanAddress, extractDate, extractGender, extractPincode, isLikelyName, isHeaderLine } from './utils';

/**
 * Field builder helper
 */
const createField = (
  key: string,
  label: string,
  value: string | null,
  confidence: ConfidenceLevel,
  score: number
): ExtractedField | null => {
  if (!value || value.trim().length === 0) return null;
  return {
    key,
    label,
    value: value.trim(),
    confidence,
    confidenceScore: score,
  };
};

/**
 * Add field to array if valid
 */
const addField = (
  fields: ExtractedField[],
  key: string,
  label: string,
  value: string | null,
  confidence: ConfidenceLevel,
  score: number
): void => {
  const field = createField(key, label, value, confidence, score);
  if (field) {
    fields.push(field);
  }
};

/**
 * Extract name lines from text, filtering out headers and noise
 */
const extractNameLines = (
  text: string,
  excludePattern: RegExp
): string[] => {
  const lines = text.split(/\n/).map(l => l.trim()).filter(l => l.length > 2);
  const nameLines: string[] = [];

  for (const line of lines) {
    if (excludePattern.test(line)) continue;
    if (/^\d+$/.test(line.replace(/\s/g, ''))) continue;

    const cleanedName = cleanName(line);
    if (cleanedName.length >= 3 && isLikelyName(cleanedName)) {
      nameLines.push(cleanedName);
    }
  }

  return nameLines;
};

// ============================================================================
// Document-Specific Extractors
// ============================================================================

/**
 * Detect if Aadhaar is front or back side
 * Front: Has photo area, name prominently, DOB, gender
 * Back: Has address (पता/Address), large QR, VID, no photo
 */
const isAadhaarBackSide = (text: string): boolean => {
  const hasAddress = /Address[:\s]|पता[:\s]/i.test(text);
  const hasVID = /VID\s*[:\s]/i.test(text);
  const hasCareOf = /C\/O\s/i.test(text);
  const hasLargeQRIndicators = /help@uidai|www\.uidai/i.test(text);

  // Back side has address + VID/C/O
  // Front side has DOB + Gender prominently
  const backIndicators = [hasAddress, hasVID, hasCareOf, hasLargeQRIndicators].filter(Boolean).length;

  return backIndicators >= 2;
};

/**
 * Extract fields from Aadhaar card
 *
 * Front side structure:
 * - भारत सरकार / Government of India
 * - [Photo] Name (Hindi + English)
 * - जन्म तिथि/DOB: DD/MM/YYYY
 * - महिला/FEMALE or पुरुष/MALE
 * - XXXX XXXX 3896 (Aadhaar number)
 *
 * Back side structure:
 * - Address (पता) with C/O
 * - Large QR code
 * - VID : 9132 3477 3390 7303
 * - No cardholder name (only address has C/O name)
 */
const extractAadhaarFields = (text: string): ExtractedField[] => {
  const fields: ExtractedField[] = [];

  // ========== Extract Aadhaar Number ==========
  // Try masked format first (XXXX XXXX 1234), then full 12-digit
  const aadhaarPatterns = [
    // Masked format: XXXX XXXX 3896
    /([Xx]{4}\s*[Xx]{4}\s*\d{4})/,
    // Full 12 digits with spaces
    /(\d{4}\s+\d{4}\s+\d{4})/,
    /(\d{4}[\s\-]\d{4}[\s\-]\d{4})/,
    // 12 digits continuous
    /(\d{12})/,
  ];

  for (const pattern of aadhaarPatterns) {
    const match = text.match(pattern);
    if (match) {
      let aadhaarNum = match[1].replace(/[\s\-]/g, ' ').replace(/\s+/g, ' ').trim();
      // Format as XXXX XXXX XXXX or 1234 5678 9012
      const parts = aadhaarNum.replace(/\s/g, '');
      if (parts.length === 12) {
        aadhaarNum = `${parts.slice(0, 4)} ${parts.slice(4, 8)} ${parts.slice(8, 12)}`;
      }
      addField(fields, 'aadhaarNumber', 'Aadhaar Number', aadhaarNum.toUpperCase(), 'high', 96);
      break;
    }
  }

  // ========== Extract VID (16 digits) ==========
  const vidPatterns = [
    /VID\s*[:\s]\s*(\d{4}\s*\d{4}\s*\d{4}\s*\d{4})/i,
    /VID\s*[:\s]\s*(\d{16})/i,
  ];

  for (const pattern of vidPatterns) {
    const match = text.match(pattern);
    if (match) {
      const vid = match[1].replace(/\s/g, '');
      const formatted = `${vid.slice(0, 4)} ${vid.slice(4, 8)} ${vid.slice(8, 12)} ${vid.slice(12, 16)}`;
      addField(fields, 'vid', 'Virtual ID (VID)', formatted, 'high', 92);
      break;
    }
  }

  // ========== Extract DOB ==========
  const dobPatterns = [
    // Hindi + English label: जन्म तिथि/DOB: 04/12/1997
    /(?:जन्म\s*तिथि\s*[\/\\]?\s*DOB|DOB|Date\s*of\s*Birth)[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i,
    // Just date pattern after colon
    /[:\s](\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/,
  ];

  for (const pattern of dobPatterns) {
    const match = text.match(pattern);
    if (match) {
      addField(fields, 'dateOfBirth', 'Date of Birth', match[1], 'high', 94);
      break;
    }
  }

  // Extract Year of Birth (fallback)
  if (!fields.find(f => f.key === 'dateOfBirth')) {
    const yobMatch = text.match(/(?:Year\s*of\s*Birth|YOB)[:\s]*(\d{4})/i);
    if (yobMatch) {
      addField(fields, 'yearOfBirth', 'Year of Birth', yobMatch[1], 'high', 90);
    }
  }

  // ========== Extract Gender ==========
  // Look for Hindi/English gender pattern: महिला/ FEMALE or पुरुष/ MALE
  const genderPatterns = [
    /(?:महिला\s*[\/\\]?\s*FEMALE|FEMALE\s*[\/\\]?\s*महिला)/i,
    /(?:पुरुष\s*[\/\\]?\s*MALE|MALE\s*[\/\\]?\s*पुरुष)/i,
    /\b(FEMALE|MALE)\b/i,
    /\b(महिला|पुरुष)\b/,
  ];

  for (const pattern of genderPatterns) {
    const match = text.match(pattern);
    if (match) {
      const genderText = match[0].toLowerCase();
      const gender = genderText.includes('female') || genderText.includes('महिला') ? 'Female' : 'Male';
      addField(fields, 'gender', 'Gender', gender, 'high', 94);
      break;
    }
  }

  // ========== Detect Front vs Back Side ==========
  const isBackSide = isAadhaarBackSide(text);

  // ========== Extract Name (FRONT SIDE ONLY) ==========
  // Back side has NO cardholder name - only address with C/O
  // Industry note: Camera photos have OCR artifacts - be lenient with extraction
  if (!isBackSide) {
    let extractedName: string | null = null;

    // Find text BEFORE DOB/Gender (name always appears before these)
    const dobIndex = text.search(/DOB|जन्म\s*तिथि|Date\s*of\s*Birth/i);
    const genderIndex = text.search(/Male|Female|पुरुष|महिला/i);
    const cutoffIndex = dobIndex > 0 ? dobIndex : (genderIndex > 0 ? genderIndex : text.length);

    const textBeforeDob = text.substring(0, cutoffIndex);

    // Header words to filter out (exact match only)
    const headerWords = new Set([
      'GOVERNMENT', 'INDIA', 'UIDAI', 'UNIQUE', 'IDENTIFICATION', 'AUTHORITY',
      'AADHAAR', 'ADHAAR', 'OF', 'THE', 'AND', 'MERA', 'PEHCHAN'
    ]);

    // Extract ALL English words from text before DOB
    // Be lenient: allow words with minor OCR artifacts (cleaned later)
    const allEnglishText = textBeforeDob
      .replace(/[\u0900-\u097F]+/g, ' ')  // Remove Hindi
      .replace(/[^A-Za-z\s]/g, ' ')        // Keep only letters
      .replace(/\s+/g, ' ')
      .trim();

    // Get all words, filter headers
    const allWords = allEnglishText.split(' ')
      .filter(w => w.length >= 3)  // Min 3 chars (camera OCR might truncate)
      .filter(w => !headerWords.has(w.toUpperCase()))
      .filter(w => /[AEIOUaeiou]/.test(w));  // Must have vowel (real words)

    // Collect name candidates - consecutive words that could be a name
    const nameCandidates: string[] = [];

    for (let i = 0; i < allWords.length; i++) {
      // Try 2-word combinations
      if (i + 1 < allWords.length) {
        const twoWord = `${allWords[i]} ${allWords[i + 1]}`.toUpperCase();
        // Basic validation: both parts 3+ chars, total 8+ chars
        if (allWords[i].length >= 3 && allWords[i + 1].length >= 3 && twoWord.length >= 8) {
          nameCandidates.push(twoWord);
        }
      }
      // Try 3-word combinations
      if (i + 2 < allWords.length) {
        const threeWord = `${allWords[i]} ${allWords[i + 1]} ${allWords[i + 2]}`.toUpperCase();
        if (threeWord.length >= 10) {
          nameCandidates.push(threeWord);
        }
      }
    }

    // Pick the best candidate: longest that passes validation, or longest overall
    // Sort by length descending
    nameCandidates.sort((a, b) => b.length - a.length);

    // First try: find one that passes isLikelyName
    for (const candidate of nameCandidates) {
      if (isLikelyName(candidate)) {
        extractedName = candidate;
        break;
      }
    }

    // Fallback for camera photos: if no candidate passes strict validation,
    // use the longest candidate that has 2+ words with 4+ chars each
    if (!extractedName && nameCandidates.length > 0) {
      for (const candidate of nameCandidates) {
        const words = candidate.split(' ');
        const validWords = words.filter(w => w.length >= 4 && /^[A-Z]+$/.test(w));
        if (validWords.length >= 2) {
          extractedName = validWords.join(' ');
          break;
        }
      }
    }

    // Last resort: single word if it's long enough (surname only)
    if (!extractedName && allWords.length > 0) {
      const longWords = allWords
        .filter(w => w.length >= 5 && /^[A-Za-z]+$/.test(w))
        .map(w => w.toUpperCase());
      if (longWords.length > 0) {
        // Prefer the last long word (usually surname, closest to DOB)
        extractedName = longWords[longWords.length - 1];
      }
    }

    if (extractedName) {
      const confidence = extractedName.split(' ').length >= 2 ? 90 : 70;
      addField(fields, 'name', 'Name', extractedName, confidence >= 85 ? 'high' : 'medium', confidence);
    }
  }

  // ========== Extract Parent/Guardian Name ==========
  const relationPatterns = [
    /(?:S\/O|D\/O|W\/O|C\/O|Son\s*of|Daughter\s*of|Wife\s*of|Care\s*of)[:\s]*([A-Za-z\s]+?)(?:\n|,|Address|DOB|\d)/i,
    /(?:पिता|पति|माता)[:\s]*([A-Za-z\s]+?)(?:\n|,|पता)/i,
  ];

  for (const pattern of relationPatterns) {
    const match = text.match(pattern);
    if (match) {
      const parentName = cleanName(match[1]);
      if (parentName.length >= 3 && isLikelyName(parentName)) {
        addField(fields, 'parentName', 'Parent/Guardian Name', parentName, 'high', 85);
        break;
      }
    }
  }

  // ========== Extract Address ==========
  // Strategy: Find "C/O" and extract everything until pincode, then clean

  // First extract pincode
  const pincodeMatch = text.match(/[\-\s,](\d{6})(?:\s|$|\n)/);
  const pincode = pincodeMatch ? pincodeMatch[1] : null;

  if (pincode) {
    addField(fields, 'pincode', 'Pincode', pincode, 'high', 90);
  }

  // Find C/O and extract raw text until pincode or end
  const coMatch = text.match(/C\/O\s*(.+?)(?:\d{6}|XXXX|VID|$)/is);
  if (coMatch) {
    let rawAddr = 'C/O ' + coMatch[1];

    // Clean the address:
    // 1. Remove Hindi/non-ASCII characters
    rawAddr = rawAddr.replace(/[^\x00-\x7F]/g, ' ');

    // 2. Structural cleaning - remove QR garbage patterns
    // QR garbage = isolated short uppercase words (1-3 chars) not part of address
    // Valid address parts = longer words, numbers with context (E-31, etc.)
    rawAddr = rawAddr
      .replace(/\s+[A-Z]{1,2}\s+/g, ' ')        // Isolated 1-2 letter words
      .replace(/\s+[A-Z]{1,2}\s+[A-Z]{1,2}\s+/g, ' ')  // Pairs of short words
      .replace(/\s+\d\s+\d\s+/g, ' ')           // Scattered single digits
      .replace(/[~@:]+/g, '')                   // Symbols
      .replace(/\s*-\s*$/g, '')                 // Trailing dash
      .replace(/\s+/g, ' ')
      .trim();

    // 3. Split by comma, clean each part by removing garbage words
    // Use whitelist approach for short words - addresses rarely need them
    const cleanPart = (part: string): string => {
      // Valid short words commonly found in Indian addresses
      const validShortWords = new Set([
        // 2-char (rarely valid but included for completeness)
        // 3-char valid address words
        'NEW', 'OLD', 'VIA', 'OPP', 'NR.', 'NR-', 'BLK', 'APT', 'SEC',
        // Common direction/location words
        'MKT', 'RD.', 'ST.', 'EXT', 'PLT', 'FLR',
      ]);

      const words = part.split(/\s+/);
      const cleanedWords = words.filter(word => {
        // Keep numbers with context (E-31, 110033, building numbers)
        if (/^\d{2,}$/.test(word)) return true;
        if (/^[A-Z]-?\d+$/i.test(word)) return true; // E-31, A1, etc.
        if (/^\d+[A-Z]$/i.test(word)) return true; // 5A, 10B

        // Remove single digits
        if (/^\d$/.test(word)) return false;

        // Remove 1-2 char words - garbage in addresses
        if (word.length <= 2) return false;

        // For 3-char words: must be in whitelist
        if (word.length === 3) {
          return validShortWords.has(word.toUpperCase());
        }

        // Keep words 4+ chars (likely real address words)
        return true;
      });
      return cleanedWords.join(' ');
    };

    const parts = rawAddr.split(',')
      .map(p => cleanPart(p.trim()))
      .filter(p => p.length >= 3);

    const cleanedAddr = parts.join(', ')
      .replace(/,\s*,/g, ',')
      .replace(/\s{2,}/g, ' ')
      .trim();

    if (cleanedAddr.length > 20) {
      addField(fields, 'address', 'Address', cleanedAddr, 'medium', 75);
    }
  }

  return fields;
};

/**
 * Extract fields from PAN card
 * PAN Card structure (top to bottom):
 * 1. "INCOME TAX DEPARTMENT" / आयकर विभाग
 * 2. "GOVT. OF INDIA" / भारत सरकार
 * 3. Person's name (after header)
 * 4. Father's name (below person's name, sometimes with label)
 * 5. Date of Birth
 * 6. PAN Number (XXXXX0000X format)
 * 7. Signature area
 */
const extractPanFields = (text: string): ExtractedField[] => {
  const fields: ExtractedField[] = [];

  // Extract PAN number first (most reliable)
  const panMatch = text.match(/([A-Z]{5}\d{4}[A-Z])/);
  if (panMatch) {
    addField(fields, 'panNumber', 'PAN Number', panMatch[1], 'high', 98);
  }

  // Extract DOB - look for date patterns
  const dobPatterns = [
    /(?:Date\s*of\s*Birth|DOB|जन्म\s*तिथि)[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i,
    /(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/,
  ];

  for (const pattern of dobPatterns) {
    const match = text.match(pattern);
    if (match) {
      addField(fields, 'dateOfBirth', 'Date of Birth', match[1], 'high', 94);
      break;
    }
  }

  // Patterns to exclude from name detection (headers, labels, noise)
  const excludePatterns = [
    /INCOME\s*TAX/i,
    /DEPARTMENT/i,
    /GOVT|GOVERNMENT/i,
    /INDIA|भारत/i,
    /PERMANENT\s*ACCOUNT/i,
    /NUMBER/i,
    /SIGNATURE/i,
    /आयकर|विभाग|सरकार/,
    /CARD|PAN\s*CARD/i,
    /\d{2}[\/\-\.]\d{2}[\/\-\.]\d{4}/, // Dates
    /^[A-Z]{5}\d{4}[A-Z]$/, // PAN number alone
    /^[A-Z]{1,3}$/, // Single letters or short codes
    /FATHER|पिता|MOTHER|माता/i, // Labels
    /NAME\s*$/i, // "NAME" label alone
    /^[0-9\s\-\/\.]+$/, // Numbers only
  ];

  // Common OCR noise patterns specific to PAN cards
  const ocrNoisePatterns = [
    /^[ILSEFTH\s]+$/i, // Common OCR misreads
    /LSE|FEET|HRA|SAL/i, // Known garbage patterns
    /^[^A-Za-z]*$/, // No letters
    /^\W+$/, // Only special characters
  ];

  const isExcluded = (line: string): boolean => {
    const trimmed = line.trim();
    if (trimmed.length < 3) return true;

    for (const pattern of excludePatterns) {
      if (pattern.test(trimmed)) return true;
    }
    for (const pattern of ocrNoisePatterns) {
      if (pattern.test(trimmed)) return true;
    }
    return false;
  };

  // Split text into lines and find valid name candidates
  const lines = text.split(/\n/).map(l => l.trim()).filter(l => l.length > 2);
  const validNameLines: { line: string; cleaned: string; index: number }[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (isExcluded(line)) continue;

    const cleaned = cleanName(line);

    // Valid name criteria:
    // - At least 3 characters after cleaning
    // - Contains mostly letters
    // - Has at least one word with 2+ characters
    // - Not all caps single words that look like headers
    if (cleaned.length >= 3) {
      const words = cleaned.split(' ').filter(w => w.length >= 2);
      const letterRatio = (cleaned.match(/[A-Za-z]/g) || []).length / cleaned.length;

      if (words.length >= 1 && letterRatio > 0.8 && isLikelyName(cleaned)) {
        validNameLines.push({ line, cleaned, index: i });
      }
    }
  }

  // Try to find names using labeled patterns first
  let personName: string | null = null;
  let fatherName: string | null = null;

  // Look for explicitly labeled father's name
  const fatherPatterns = [
    /(?:Father|पिता)['\s]*(?:Name|का\s*नाम)?[:\s]*([A-Za-z\s]+?)(?:\n|$)/i,
    /(?:S\/O|D\/O|C\/O)[:\s]*([A-Za-z\s]+?)(?:\n|$)/i,
  ];

  for (const pattern of fatherPatterns) {
    const match = text.match(pattern);
    if (match) {
      const cleaned = cleanName(match[1]);
      if (cleaned.length >= 3 && isLikelyName(cleaned)) {
        fatherName = cleaned;
        break;
      }
    }
  }

  // If we found labeled father's name, the name before it is likely the person's name
  if (fatherName && validNameLines.length > 0) {
    // Find the name that comes before father's name in the document
    for (const { cleaned } of validNameLines) {
      if (cleaned !== fatherName) {
        personName = cleaned;
        break;
      }
    }
  }

  // Fallback: use first two valid name lines
  if (!personName && validNameLines.length > 0) {
    personName = validNameLines[0].cleaned;
  }
  if (!fatherName && validNameLines.length > 1) {
    fatherName = validNameLines[1].cleaned;
  }

  // Add fields if found
  if (personName) {
    addField(fields, 'name', 'Name', personName, 'high', 90);
  }
  if (fatherName) {
    addField(fields, 'fatherName', "Father's Name", fatherName, 'high', 88);
  }

  return fields;
};

/**
 * Extract fields from Driving License
 */
const extractDrivingLicenseFields = (text: string): ExtractedField[] => {
  const fields: ExtractedField[] = [];

  // DL number patterns
  const dlPatterns = [
    /([A-Z]{2}[\-\s]?\d{2}[\-\s]?\d{4}[\-\s]?\d{7})/i,
    /([A-Z]{2}[\-\s]?\d{2}[\-\s]?\d{11})/i,
    /([A-Z]{2}\d{13,14})/i,
    /(?:DL|Licence|License)\s*(?:No|Number)?[:\s]*([A-Z0-9\-\s]{10,20})/i,
  ];

  for (const pattern of dlPatterns) {
    const match = text.match(pattern);
    if (match) {
      const dlNum = match[1].replace(/\s/g, '').toUpperCase();
      if (dlNum.length >= 13) {
        addField(fields, 'licenseNumber', 'License Number', dlNum, 'high', 95);
        break;
      }
    }
  }

  // Extract DOB
  const dobPatterns = [
    /(?:DOB|Date\s*of\s*Birth|Birth\s*Date)[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i,
    /(?:DOB|जन्म\s*तिथि)[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i,
  ];

  for (const pattern of dobPatterns) {
    const match = text.match(pattern);
    if (match) {
      addField(fields, 'dateOfBirth', 'Date of Birth', match[1], 'high', 92);
      break;
    }
  }

  // Extract Issue Date
  const issueMatch = text.match(/(?:Issue\s*Date|Date\s*of\s*Issue|Issued\s*on|DOI)[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i);
  if (issueMatch) {
    addField(fields, 'issueDate', 'Issue Date', issueMatch[1], 'high', 88);
  }

  // Extract Validity
  const validPatterns = [
    /(?:Valid\s*(?:Till|Upto|Until)|Expiry|EXP|NT\s*Val)[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i,
    /(?:Non[\s\-]?Transport|NT)[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i,
  ];

  for (const pattern of validPatterns) {
    const match = text.match(pattern);
    if (match) {
      addField(fields, 'validUntil', 'Valid Until', match[1], 'high', 90);
      break;
    }
  }

  // Extract Name
  const excludePattern = /TRANSPORT|DEPARTMENT|GOVERNMENT|INDIA|DRIVING|LICENCE|LICENSE|MOTOR|VEHICLES|STATE|UNION|TERRITORY|DOB|Date|Issue|Valid|Address|Blood|COV|Class|RTO|\d{4}[\-\/]\d{2}[\-\/]\d{2}|www\.|http|Signature/i;
  const nameLines = extractNameLines(text, excludePattern);

  if (nameLines.length > 0) {
    addField(fields, 'name', 'Name', nameLines[0], 'high', 88);
  }

  // S/O, D/O, W/O
  const relationMatch = text.match(/(?:S\/O|D\/O|W\/O|S\/D\/W)[:\s]*([A-Za-z\s]+?)(?:\n|,|Address|DOB)/i);
  if (relationMatch) {
    const parentName = cleanName(relationMatch[1]);
    if (parentName.length >= 3) {
      addField(fields, 'fatherName', 'Father/Guardian Name', parentName, 'high', 85);
    }
  } else if (nameLines.length > 1) {
    addField(fields, 'fatherName', 'Father/Guardian Name', nameLines[1], 'medium', 75);
  }

  // Blood Group
  const bloodMatch = text.match(/(?:Blood\s*Group|BG)[:\s]*([ABO]{1,2}[\+\-]?)/i);
  if (bloodMatch) {
    addField(fields, 'bloodGroup', 'Blood Group', bloodMatch[1].toUpperCase(), 'high', 90);
  }

  // Vehicle Class
  const covMatch = text.match(/(?:COV|Class\s*of\s*Vehicle|Vehicle\s*Class)[:\s]*([A-Z,\-\s\/]+?)(?:\n|Valid|Issue|$)/i);
  if (covMatch) {
    addField(fields, 'vehicleClass', 'Vehicle Class', covMatch[1].trim().toUpperCase(), 'medium', 80);
  }

  // Address
  const addressMatch = text.match(/(?:Address|Add)[:\s]*(.+?)(?:Issue|Valid|Pin|\d{6}|\n\n|$)/is);
  if (addressMatch) {
    const addr = cleanAddress(addressMatch[1]);
    if (addr.length > 10) {
      addField(fields, 'address', 'Address', addr, 'medium', 70);
      const pincode = extractPincode(addressMatch[1]);
      if (pincode) {
        addField(fields, 'pincode', 'Pincode', pincode, 'high', 88);
      }
    }
  }

  // RTO
  const rtoMatch = text.match(/(?:RTO|Issuing\s*Authority)[:\s]*([A-Za-z\s]+?)(?:\n|$)/i);
  if (rtoMatch) {
    addField(fields, 'rto', 'Issuing RTO', cleanName(rtoMatch[1]), 'medium', 75);
  }

  return fields;
};

/**
 * Extract fields from Passport
 */
const extractPassportFields = (text: string): ExtractedField[] => {
  const fields: ExtractedField[] = [];

  // Passport number
  const passportPatterns = [
    /(?:Passport\s*No|No)[:\s]*([A-Z]\d{7})/i,
    /\b([A-Z]\d{7})\b/,
  ];

  for (const pattern of passportPatterns) {
    const match = text.match(pattern);
    if (match) {
      addField(fields, 'passportNumber', 'Passport Number', match[1].toUpperCase(), 'high', 96);
      break;
    }
  }

  // Type
  const typeMatch = text.match(/(?:Type|टाइप)[:\s]*([PDS])/i);
  if (typeMatch) {
    const typeMap: Record<string, string> = { P: 'Personal', D: 'Diplomatic', S: 'Service' };
    addField(fields, 'passportType', 'Type', typeMap[typeMatch[1].toUpperCase()] || typeMatch[1], 'high', 95);
  }

  // Nationality
  const nationalityMatch = text.match(/(?:Nationality|राष्ट्रीयता)[:\s]*(INDIAN|भारतीय)/i);
  if (nationalityMatch) {
    addField(fields, 'nationality', 'Nationality', 'INDIAN', 'high', 95);
  }

  // Surname and Given Name
  const surnameMatch = text.match(/(?:Surname|उपनाम)[:\s]*([A-Za-z\s]+?)(?:\n|Given)/i);
  if (surnameMatch) {
    addField(fields, 'surname', 'Surname', cleanName(surnameMatch[1]), 'high', 90);
  }

  const givenNameMatch = text.match(/(?:Given\s*Name|नाम)[:\s]*([A-Za-z\s]+?)(?:\n|Nationality|Sex|Date)/i);
  if (givenNameMatch) {
    addField(fields, 'givenName', 'Given Name', cleanName(givenNameMatch[1]), 'high', 90);
  }

  // Gender
  const gender = extractGender(text);
  if (gender) {
    addField(fields, 'gender', 'Sex', gender.toUpperCase(), 'high', 94);
  }

  // Dates
  const dobMatch = text.match(/(?:Date\s*of\s*Birth|DOB|जन्म\s*तिथि)[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i);
  if (dobMatch) {
    addField(fields, 'dateOfBirth', 'Date of Birth', dobMatch[1], 'high', 92);
  }

  const issueMatch = text.match(/(?:Date\s*of\s*Issue|DOI|जारी\s*करने\s*की\s*तिथि)[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i);
  if (issueMatch) {
    addField(fields, 'issueDate', 'Date of Issue', issueMatch[1], 'high', 90);
  }

  const expiryMatch = text.match(/(?:Date\s*of\s*Expiry|Expiry|DOE|समाप्ति)[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i);
  if (expiryMatch) {
    addField(fields, 'expiryDate', 'Date of Expiry', expiryMatch[1], 'high', 92);
  }

  // Place of Birth/Issue
  const pobMatch = text.match(/(?:Place\s*of\s*Birth|POB|जन्म\s*स्थान)[:\s]*([A-Za-z\s,]+?)(?:\n|Date|Issue)/i);
  if (pobMatch) {
    addField(fields, 'placeOfBirth', 'Place of Birth', cleanName(pobMatch[1]), 'high', 85);
  }

  const poiMatch = text.match(/(?:Place\s*of\s*Issue|जारी\s*करने\s*का\s*स्थान)[:\s]*([A-Za-z\s,]+?)(?:\n|Date|$)/i);
  if (poiMatch) {
    addField(fields, 'placeOfIssue', 'Place of Issue', cleanName(poiMatch[1]), 'medium', 80);
  }

  // Address
  const addressMatch = text.match(/(?:Address|पता)[:\s]*(.+?)(?:Passport|File|\n\n|$)/is);
  if (addressMatch) {
    const addr = cleanAddress(addressMatch[1]);
    if (addr.length > 10) {
      addField(fields, 'address', 'Address', addr, 'medium', 70);
      const pincode = extractPincode(addressMatch[1]);
      if (pincode) {
        addField(fields, 'pincode', 'Pincode', pincode, 'high', 88);
      }
    }
  }

  return fields;
};

/**
 * Extract fields from Voter ID
 */
const extractVoterIdFields = (text: string): ExtractedField[] => {
  const fields: ExtractedField[] = [];

  // EPIC Number
  const epicPatterns = [
    /(?:EPIC|ID\s*No|No)[:\s]*([A-Z]{3}\d{7})/i,
    /\b([A-Z]{3}\d{7})\b/,
  ];

  for (const pattern of epicPatterns) {
    const match = text.match(pattern);
    if (match) {
      addField(fields, 'epicNumber', 'EPIC Number', match[1].toUpperCase(), 'high', 96);
      break;
    }
  }

  // Extract names
  const excludePattern = /ELECTION|COMMISSION|INDIA|VOTER|ELECTOR|PHOTO|IDENTITY|CARD|EPIC|DOB|Date|Gender|Age|Address|Part|Serial|AC|निर्वाचन|आयोग|मतदाता|\d{4}[\-\/]\d{2}|www\.|http/i;
  const nameLines = extractNameLines(text, excludePattern);

  if (nameLines.length > 0) {
    addField(fields, 'name', 'Name', nameLines[0], 'high', 88);
  }

  // Father's/Husband's Name
  const relationMatch = text.match(/(?:Father|Husband|पिता|पति)['\s]*(?:Name)?[:\s]*([A-Za-z\s]+?)(?:\n|DOB|Date|Gender|Age)/i);
  if (relationMatch) {
    addField(fields, 'fatherHusbandName', 'Father/Husband Name', cleanName(relationMatch[1]), 'high', 85);
  } else if (nameLines.length > 1) {
    addField(fields, 'fatherHusbandName', 'Father/Husband Name', nameLines[1], 'medium', 75);
  }

  // DOB or Age
  const dobMatch = text.match(/(?:DOB|Date\s*of\s*Birth|जन्म\s*तिथि)[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i);
  if (dobMatch) {
    addField(fields, 'dateOfBirth', 'Date of Birth', dobMatch[1], 'high', 92);
  }

  const ageMatch = text.match(/(?:Age|आयु)[:\s]*(\d{1,3})(?:\s*(?:Years|yrs|वर्ष))?/i);
  if (ageMatch && !fields.find(f => f.key === 'dateOfBirth')) {
    addField(fields, 'age', 'Age', ageMatch[1] + ' Years', 'high', 88);
  }

  // Gender
  const gender = extractGender(text);
  if (gender) {
    addField(fields, 'gender', 'Gender', gender, 'high', 94);
  }

  // Address
  const addressMatch = text.match(/(?:Address|पता)[:\s]*(.+?)(?:EPIC|Part|Serial|\n\n|$)/is);
  if (addressMatch) {
    const addr = cleanAddress(addressMatch[1]);
    if (addr.length > 10) {
      addField(fields, 'address', 'Address', addr, 'medium', 70);
      const pincode = extractPincode(addressMatch[1]);
      if (pincode) {
        addField(fields, 'pincode', 'Pincode', pincode, 'high', 88);
      }
    }
  }

  return fields;
};

/**
 * Extract fields from GST Certificate
 */
const extractGstCertificateFields = (text: string): ExtractedField[] => {
  const fields: ExtractedField[] = [];

  // GSTIN
  const gstinPatterns = [
    /(?:GSTIN|GST\s*No|Registration\s*No)[:\s]*(\d{2}[A-Z]{5}\d{4}[A-Z]\d[A-Z\d]{2})/i,
    /\b(\d{2}[A-Z]{5}\d{4}[A-Z]\d[A-Z\d]{2})\b/,
  ];

  for (const pattern of gstinPatterns) {
    const match = text.match(pattern);
    if (match) {
      addField(fields, 'gstin', 'GSTIN', match[1].toUpperCase(), 'high', 98);

      // Extract state code from GSTIN
      const stateCode = match[1].substring(0, 2);
      if (INDIAN_STATE_CODES[stateCode]) {
        addField(fields, 'state', 'State', INDIAN_STATE_CODES[stateCode], 'high', 95);
      }

      // Extract PAN from GSTIN
      const pan = match[1].substring(2, 12);
      addField(fields, 'pan', 'PAN', pan, 'high', 95);
      break;
    }
  }

  // Business Name
  const legalNameMatch = text.match(/(?:Legal\s*Name|Trade\s*Name|Business\s*Name)[:\s]*(.+?)(?:\n|GSTIN|GST|Address|Place)/i);
  if (legalNameMatch) {
    addField(fields, 'businessName', 'Business Name', legalNameMatch[1].trim().toUpperCase(), 'high', 88);
  }

  // Trade Name
  const tradeNameMatch = text.match(/(?:Trade\s*Name)[:\s]*(.+?)(?:\n|Address|State|$)/i);
  if (tradeNameMatch) {
    addField(fields, 'tradeName', 'Trade Name', tradeNameMatch[1].trim().toUpperCase(), 'medium', 80);
  }

  // Registration Date
  const regDateMatch = text.match(/(?:Date\s*of\s*Registration|Registration\s*Date|Effective\s*Date)[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i);
  if (regDateMatch) {
    addField(fields, 'registrationDate', 'Registration Date', regDateMatch[1], 'high', 90);
  }

  // Type of Registration
  const regTypeMatch = text.match(/(?:Type\s*of\s*Registration|Constitution)[:\s]*(.+?)(?:\n|Date|Address|$)/i);
  if (regTypeMatch) {
    addField(fields, 'registrationType', 'Registration Type', regTypeMatch[1].trim(), 'medium', 80);
  }

  // Address
  const addressMatch = text.match(/(?:Principal\s*Place|Place\s*of\s*Business|Address)[:\s]*(.+?)(?:Additional|Nature|GSTIN|\n\n|$)/is);
  if (addressMatch) {
    const addr = cleanAddress(addressMatch[1]);
    if (addr.length > 10) {
      addField(fields, 'address', 'Principal Place of Business', addr, 'medium', 75);
      const pincode = extractPincode(addressMatch[1]);
      if (pincode) {
        addField(fields, 'pincode', 'Pincode', pincode, 'high', 88);
      }
    }
  }

  // Nature of Business
  const natureMatch = text.match(/(?:Nature\s*of\s*Business|Activities)[:\s]*(.+?)(?:\n\n|Date|$)/is);
  if (natureMatch) {
    addField(fields, 'natureOfBusiness', 'Nature of Business', natureMatch[1].trim(), 'medium', 70);
  }

  return fields;
};

/**
 * Extract fields from Utility Bill
 */
const extractUtilityBillFields = (text: string): ExtractedField[] => {
  const fields: ExtractedField[] = [];

  // Consumer Number
  const consumerPatterns = [
    /(?:Consumer\s*No|Account\s*No|CA\s*No|Connection\s*No)[:\s]*([A-Z0-9\-\/]+)/i,
    /(?:K\s*No|Bill\s*No)[:\s]*([A-Z0-9\-\/]+)/i,
  ];

  for (const pattern of consumerPatterns) {
    const match = text.match(pattern);
    if (match) {
      addField(fields, 'consumerNumber', 'Consumer Number', match[1], 'high', 90);
      break;
    }
  }

  // Customer Name
  const custNameMatch = text.match(/(?:Consumer\s*Name|Customer\s*Name|Name)[:\s]*(.+?)(?:\n|Address|Connection)/i);
  if (custNameMatch) {
    addField(fields, 'name', 'Customer Name', cleanName(custNameMatch[1]), 'high', 85);
  }

  // Address
  const addressMatch = text.match(/(?:Service\s*Address|Address|Installation\s*Address)[:\s]*(.+?)(?:Consumer|Bill|Reading|\n\n|$)/is);
  if (addressMatch) {
    const addr = cleanAddress(addressMatch[1]);
    if (addr.length > 10) {
      addField(fields, 'address', 'Service Address', addr, 'high', 80);
      const pincode = extractPincode(addressMatch[1]);
      if (pincode) {
        addField(fields, 'pincode', 'Pincode', pincode, 'high', 88);
      }
    }
  }

  // Bill Date
  const billDateMatch = text.match(/(?:Bill\s*Date|Billing\s*Period|Period)[:\s]*(.+?)(?:\n|Due|Amount)/i);
  if (billDateMatch) {
    addField(fields, 'billDate', 'Bill Date/Period', billDateMatch[1].trim(), 'high', 85);
  }

  // Amount Due
  const amountMatch = text.match(/(?:Amount\s*Due|Total\s*Amount|Payable|Current\s*Charges)[:\s]*(?:Rs\.?|₹)?\s*([\d,\.]+)/i);
  if (amountMatch) {
    addField(fields, 'amountDue', 'Amount Due', '₹ ' + amountMatch[1], 'high', 85);
  }

  // Due Date
  const dueDateMatch = text.match(/(?:Due\s*Date|Pay\s*By|Last\s*Date)[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i);
  if (dueDateMatch) {
    addField(fields, 'dueDate', 'Due Date', dueDateMatch[1], 'high', 88);
  }

  return fields;
};

/**
 * Extract fields from Bank Statement
 */
const extractBankStatementFields = (text: string): ExtractedField[] => {
  const fields: ExtractedField[] = [];

  // Account Number
  const accNumMatch = text.match(/(?:Account\s*No|A\/c\s*No|Account\s*Number)[:\s]*(\d{9,18})/i);
  if (accNumMatch) {
    addField(fields, 'accountNumber', 'Account Number', accNumMatch[1], 'high', 92);
  }

  // IFSC Code
  const ifscMatch = text.match(/(?:IFSC|IFS\s*Code)[:\s]*([A-Z]{4}0[A-Z0-9]{6})/i);
  if (ifscMatch) {
    addField(fields, 'ifscCode', 'IFSC Code', ifscMatch[1].toUpperCase(), 'high', 95);
  }

  // Account Holder Name
  const holderMatch = text.match(/(?:Account\s*Holder|Name|Customer\s*Name)[:\s]*(.+?)(?:\n|Account|Address|Branch)/i);
  if (holderMatch) {
    addField(fields, 'accountHolderName', 'Account Holder', cleanName(holderMatch[1]), 'high', 88);
  }

  // Bank Name
  const bankMatch = text.match(/(?:Bank|बैंक)[:\s]*(.+?)(?:\n|Branch|IFSC|Account)/i);
  if (bankMatch) {
    addField(fields, 'bankName', 'Bank Name', bankMatch[1].trim().toUpperCase(), 'high', 85);
  }

  // Branch
  const branchMatch = text.match(/(?:Branch)[:\s]*(.+?)(?:\n|IFSC|Address|Account)/i);
  if (branchMatch) {
    addField(fields, 'branch', 'Branch', branchMatch[1].trim(), 'medium', 80);
  }

  // Statement Period
  const periodMatch = text.match(/(?:Statement\s*Period|Period|From)[:\s]*(.+?)(?:to|-)(.+?)(?:\n|Account|$)/i);
  if (periodMatch) {
    addField(fields, 'statementPeriod', 'Statement Period', `${periodMatch[1].trim()} to ${periodMatch[2].trim()}`, 'high', 85);
  }

  // Balance
  const balanceMatch = text.match(/(?:Closing\s*Balance|Balance|Available\s*Balance)[:\s]*(?:Rs\.?|₹|INR)?\s*([\d,\.]+)/i);
  if (balanceMatch) {
    addField(fields, 'closingBalance', 'Closing Balance', '₹ ' + balanceMatch[1], 'medium', 75);
  }

  // Address
  const addressMatch = text.match(/(?:Address)[:\s]*(.+?)(?:Account|Statement|IFSC|\n\n|$)/is);
  if (addressMatch) {
    const addr = cleanAddress(addressMatch[1]);
    if (addr.length > 10) {
      addField(fields, 'address', 'Address', addr, 'medium', 70);
      const pincode = extractPincode(addressMatch[1]);
      if (pincode) {
        addField(fields, 'pincode', 'Pincode', pincode, 'high', 88);
      }
    }
  }

  return fields;
};

/**
 * Extract fields from unknown document type
 */
const extractUnknownDocumentFields = (text: string): ExtractedField[] => {
  const fields: ExtractedField[] = [];

  // Try to find any ID numbers
  const idPatterns = [
    /(?:No|Number|ID|Ref)[:\s]*([A-Z0-9\-\/]{5,20})/i,
    /\b([A-Z]{2,3}\d{6,12})\b/,
  ];

  for (const pattern of idPatterns) {
    const match = text.match(pattern);
    if (match) {
      addField(fields, 'documentNumber', 'Document Number', match[1], 'low', 50);
      break;
    }
  }

  // Try to find a name
  const lines = text.split(/\n/).map(l => l.trim()).filter(l => l.length > 2);
  for (const line of lines) {
    if (isHeaderLine(line)) continue;
    const cleanedName = cleanName(line);
    if (cleanedName.length >= 3 && isLikelyName(cleanedName)) {
      addField(fields, 'name', 'Name', cleanedName, 'low', 45);
      break;
    }
  }

  // Try to find a date
  const date = extractDate(text);
  if (date) {
    addField(fields, 'date', 'Date', date, 'low', 40);
  }

  // Try to find address
  const addressMatch = text.match(/(?:Address|पता)[:\s]*(.+?)(?:\n\n|$)/is);
  if (addressMatch) {
    const addr = cleanAddress(addressMatch[1]);
    if (addr.length > 10) {
      addField(fields, 'address', 'Address', addr, 'low', 35);
    }
  }

  return fields;
};

// ============================================================================
// Main Export
// ============================================================================

/**
 * Extract structured fields from OCR text based on document type
 */
export const extractFieldsFromText = (
  text: string,
  documentType: DocumentTypeCode
): ExtractedField[] => {
  switch (documentType) {
    case 'AADHAAR':
      return extractAadhaarFields(text);
    case 'PAN':
      return extractPanFields(text);
    case 'DRIVING_LICENSE':
      return extractDrivingLicenseFields(text);
    case 'PASSPORT':
      return extractPassportFields(text);
    case 'VOTER_ID':
      return extractVoterIdFields(text);
    case 'GST_CERTIFICATE':
      return extractGstCertificateFields(text);
    case 'UTILITY_BILL':
      return extractUtilityBillFields(text);
    case 'BANK_STATEMENT':
      return extractBankStatementFields(text);
    default:
      return extractUnknownDocumentFields(text);
  }
};
