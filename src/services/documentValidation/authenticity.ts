/**
 * Document Authenticity / Forgery Detection Module
 * Analyzes documents for signs of tampering or forgery
 *
 * Industry Notes:
 * - QR codes cause false positives in edge/noise analysis (many sharp edges, different patterns)
 * - Document back sides (Aadhaar, etc.) have different characteristics than front
 * - False positives are worse than false negatives for UX - err on side of passing
 * - Focus on clear tampering (sample watermarks, missing elements) not minor variations
 */
import type { AuthenticityResult, AuthenticityCheck, DocumentTypeCode } from '@/components/ui/document-validation/types';
import { AUTHENTICITY, DOCUMENT_COLOR_PROFILES, DOCUMENT_ELEMENT_PATTERNS, SUSPICIOUS_PATTERNS } from './constants';
import { loadImageData, toGrayscale } from './utils';

/**
 * Detect if image likely contains a large QR code
 * QR codes have high density of sharp black/white transitions in a grid pattern
 */
const hasLargeQRCode = (imageData: ImageData, width: number, height: number): boolean => {
  const data = imageData.data;
  const getGray = (idx: number) => toGrayscale(data[idx], data[idx + 1], data[idx + 2]);

  // Sample a grid and count high-contrast transitions
  let highContrastCount = 0;
  let blackPixelCount = 0;
  const sampleStep = 4;
  const totalSamples = Math.floor(width / sampleStep) * Math.floor(height / sampleStep);

  for (let y = 0; y < height - sampleStep; y += sampleStep) {
    for (let x = 0; x < width - sampleStep; x += sampleStep) {
      const idx = (y * width + x) * 4;
      const gray = getGray(idx);
      const rightGray = getGray(idx + sampleStep * 4);
      const bottomGray = getGray((y + sampleStep) * width * 4 + x * 4);

      // QR codes have stark black/white transitions
      if (Math.abs(gray - rightGray) > 100 || Math.abs(gray - bottomGray) > 100) {
        highContrastCount++;
      }
      if (gray < 50) blackPixelCount++;
    }
  }

  // QR codes have many transitions and significant black area
  const transitionRatio = highContrastCount / totalSamples;
  const blackRatio = blackPixelCount / totalSamples;

  // Large QR: >15% high contrast transitions AND 10-40% black pixels
  return transitionRatio > 0.15 && blackRatio > 0.10 && blackRatio < 0.40;
};

/**
 * Detect if this is a document back side (address side) based on OCR text
 */
const isDocumentBackSide = (text: string, documentType: DocumentTypeCode): boolean => {
  if (documentType === 'AADHAAR') {
    const hasAddress = /Address[:\s]|पता[:\s]/i.test(text);
    const hasVID = /VID\s*[:\s]/i.test(text);
    const hasCareOf = /C\/O\s/i.test(text);
    const hasQRIndicators = /help@uidai|www\.uidai/i.test(text);
    const backIndicators = [hasAddress, hasVID, hasCareOf, hasQRIndicators].filter(Boolean).length;
    return backIndicators >= 2;
  }
  return false;
};

/**
 * Check if image has expected color distribution for document type
 */
const checkColorDistribution = (
  imageData: ImageData,
  documentType: DocumentTypeCode
): AuthenticityCheck => {
  const profile = DOCUMENT_COLOR_PROFILES[documentType];

  if (!profile || profile.dominantColors.length === 0) {
    return {
      name: 'Color Distribution',
      passed: true,
      confidence: 50,
      details: 'No color profile available for this document type',
    };
  }

  const data = imageData.data;
  const pixelCount = data.length / 4;
  let matchingPixels = 0;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Check if pixel matches any expected color
    for (const color of profile.dominantColors) {
      if (
        Math.abs(r - color.r) <= color.tolerance &&
        Math.abs(g - color.g) <= color.tolerance &&
        Math.abs(b - color.b) <= color.tolerance
      ) {
        matchingPixels++;
        break;
      }
    }
  }

  const matchRatio = matchingPixels / pixelCount;
  const passed = matchRatio >= profile.expectedColorRatio;
  const confidence = Math.min(100, Math.round((matchRatio / profile.expectedColorRatio) * 50) + 50);

  return {
    name: 'Color Distribution',
    passed,
    confidence: passed ? confidence : Math.max(20, confidence),
    details: passed
      ? `Document colors match expected profile (${Math.round(matchRatio * 100)}%)`
      : `Unusual color distribution - may indicate tampering (${Math.round(matchRatio * 100)}%)`,
  };
};

/**
 * Detect edge inconsistencies that may indicate cut-paste manipulation
 * Checks for unnatural sharp edges or inconsistent gradients
 */
const checkEdgeConsistency = (
  imageData: ImageData,
  width: number,
  height: number
): AuthenticityCheck => {
  const data = imageData.data;
  const getGray = (idx: number) => toGrayscale(data[idx], data[idx + 1], data[idx + 2]);

  let suddenTransitions = 0;
  let totalChecks = 0;
  const threshold = 100; // Sudden brightness change threshold

  // Check for sudden color transitions (potential cut-paste boundaries)
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;

      // Check horizontal and vertical neighbors
      const left = getGray(idx - 4);
      const right = getGray(idx + 4);
      const top = getGray(idx - width * 4);
      const bottom = getGray(idx + width * 4);

      // Detect unnatural transitions (sharp edge followed by smooth area)
      const hDiff = Math.abs(right - left);
      const vDiff = Math.abs(bottom - top);

      if (hDiff > threshold || vDiff > threshold) {
        // Check if this is part of text/logo (expected) or isolated (suspicious)
        const neighbors = [
          getGray(idx - 4 - width * 4),
          getGray(idx - width * 4),
          getGray(idx + 4 - width * 4),
          getGray(idx - 4),
          getGray(idx + 4),
          getGray(idx - 4 + width * 4),
          getGray(idx + width * 4),
          getGray(idx + 4 + width * 4),
        ];

        const avgNeighbor = neighbors.reduce((a, b) => a + b, 0) / 8;
        const neighborVariance = neighbors.reduce((sum, n) => sum + Math.pow(n - avgNeighbor, 2), 0) / 8;

        // Low variance around a sharp edge is suspicious (artificial boundary)
        if (neighborVariance < 500 && (hDiff > threshold || vDiff > threshold)) {
          suddenTransitions++;
        }
      }
      totalChecks++;
    }
  }

  const suspiciousRatio = suddenTransitions / totalChecks;
  const passed = suspiciousRatio < AUTHENTICITY.EDGE_SUSPICIOUS_RATIO;
  const confidence = passed ? Math.max(60, 100 - Math.round(suspiciousRatio * 10000)) : 30;

  return {
    name: 'Edge Consistency',
    passed,
    confidence,
    details: passed
      ? 'Document edges appear natural'
      : `Detected ${suddenTransitions} potentially artificial boundaries`,
  };
};

/**
 * Check for copy-paste artifacts using local noise analysis
 * Different areas of authentic documents should have consistent noise patterns
 */
const checkNoiseConsistency = (
  imageData: ImageData,
  width: number,
  height: number
): AuthenticityCheck => {
  const data = imageData.data;
  const patchSize = AUTHENTICITY.NOISE_PATCH_SIZE;
  const patches: number[] = [];

  // Calculate noise level for different patches
  for (let py = 0; py < height - patchSize; py += patchSize) {
    for (let px = 0; px < width - patchSize; px += patchSize) {
      let patchSum = 0;
      let patchSumSq = 0;
      let count = 0;

      for (let y = py; y < py + patchSize; y++) {
        for (let x = px; x < px + patchSize; x++) {
          const idx = (y * width + x) * 4;
          const gray = toGrayscale(data[idx], data[idx + 1], data[idx + 2]);
          patchSum += gray;
          patchSumSq += gray * gray;
          count++;
        }
      }

      const mean = patchSum / count;
      const variance = patchSumSq / count - mean * mean;

      // Only consider mid-tone patches (not pure white/black areas)
      if (mean > 30 && mean < 225) {
        patches.push(variance);
      }
    }
  }

  if (patches.length < 10) {
    return {
      name: 'Noise Consistency',
      passed: true,
      confidence: 50,
      details: 'Insufficient area for noise analysis',
    };
  }

  // Calculate variance of variances (should be relatively consistent in authentic docs)
  const avgVariance = patches.reduce((a, b) => a + b, 0) / patches.length;
  const varianceOfVariance = patches.reduce((sum, v) => sum + Math.pow(v - avgVariance, 2), 0) / patches.length;

  // Very high variance-of-variance suggests different image sources
  const normalizedVoV = varianceOfVariance / (avgVariance * avgVariance + 1);
  const passed = normalizedVoV < AUTHENTICITY.NOISE_VOV_THRESHOLD;
  const confidence = passed ? Math.max(60, 100 - Math.round(normalizedVoV * 30)) : 25;

  return {
    name: 'Noise Consistency',
    passed,
    confidence,
    details: passed
      ? 'Image noise patterns are consistent'
      : 'Inconsistent noise patterns detected - possible image splicing',
  };
};

/**
 * Check for expected document elements based on type
 */
const checkDocumentElements = (
  text: string,
  documentType: DocumentTypeCode
): AuthenticityCheck => {
  const checks = DOCUMENT_ELEMENT_PATTERNS[documentType];

  if (!checks || checks.length === 0) {
    return {
      name: 'Document Elements',
      passed: true,
      confidence: 50,
      details: 'No specific element checks for this document type',
    };
  }

  let totalWeight = 0;
  let matchedWeight = 0;
  const foundElements: string[] = [];
  const missingElements: string[] = [];

  for (const check of checks) {
    totalWeight += check.weight;
    if (check.pattern.test(text)) {
      matchedWeight += check.weight;
      foundElements.push(check.name);
    } else {
      missingElements.push(check.name);
    }
  }

  const score = totalWeight > 0 ? (matchedWeight / totalWeight) * 100 : 50;
  const passed = score >= 50;

  return {
    name: 'Document Elements',
    passed,
    confidence: Math.round(score),
    details: passed
      ? `Found: ${foundElements.join(', ')}`
      : `Missing: ${missingElements.slice(0, 2).join(', ')}`,
  };
};

/**
 * Analyze document authenticity - main entry point
 *
 * Industry approach:
 * - Detect QR codes and skip edge/noise checks (QR codes cause false positives)
 * - Handle front/back side differences
 * - Focus on clear tampering indicators, not minor variations
 * - Err on side of passing - false positives hurt UX more than false negatives
 */
export const analyzeAuthenticity = async (
  file: File,
  documentType: DocumentTypeCode,
  ocrText: string
): Promise<AuthenticityResult> => {
  const checks: AuthenticityCheck[] = [];
  const warnings: string[] = [];
  const suspiciousIndicators: string[] = [];

  try {
    // Load image for pixel analysis
    const imageData = await loadImageData(file, AUTHENTICITY.ANALYSIS_SIZE);

    // Detect document characteristics
    const isBackSide = isDocumentBackSide(ocrText, documentType);
    const hasQR = hasLargeQRCode(imageData.data, imageData.width, imageData.height);

    // Log detection results in dev mode
    if (import.meta.env.DEV) {
      console.log('Authenticity Detection:', { documentType, isBackSide, hasQR });
    }

    // Color distribution check (still valid for QR-heavy images)
    const colorCheck = checkColorDistribution(imageData.data, documentType);
    checks.push(colorCheck);
    // Only flag as suspicious if confidence is very low AND not a back side
    if (!colorCheck.passed && colorCheck.confidence < 30 && !isBackSide) {
      suspiciousIndicators.push('Unusual color distribution');
    }

    // Edge consistency check - SKIP for QR-heavy images
    // QR codes have many sharp edges that trigger false positives
    if (!hasQR) {
      const edgeCheck = checkEdgeConsistency(imageData.data, imageData.width, imageData.height);
      checks.push(edgeCheck);
      if (!edgeCheck.passed && edgeCheck.confidence < 40) {
        suspiciousIndicators.push('Artificial edge boundaries detected');
      }
    } else {
      // Mark as passed for QR images (expected to have sharp edges)
      checks.push({
        name: 'Edge Consistency',
        passed: true,
        confidence: 70,
        details: 'QR code detected - edge check skipped (expected sharp patterns)',
      });
    }

    // Noise consistency check - SKIP for QR-heavy images
    // QR areas have different noise patterns than text areas
    if (!hasQR) {
      const noiseCheck = checkNoiseConsistency(imageData.data, imageData.width, imageData.height);
      checks.push(noiseCheck);
      if (!noiseCheck.passed && noiseCheck.confidence < 35) {
        suspiciousIndicators.push('Inconsistent noise patterns (possible splicing)');
      }
    } else {
      checks.push({
        name: 'Noise Consistency',
        passed: true,
        confidence: 70,
        details: 'QR code detected - noise check skipped (expected pattern variation)',
      });
    }

    // Document elements check - use back-side-aware logic
    if (isBackSide) {
      // For back side, check for address-specific elements
      const hasAddress = /Address|पता|C\/O/i.test(ocrText);
      const hasVID = /VID\s*[:\s]*\d{4}/i.test(ocrText);
      const hasQRIndicators = /uidai|help@/i.test(ocrText);
      const backSideScore = [hasAddress, hasVID, hasQRIndicators].filter(Boolean).length;

      checks.push({
        name: 'Document Elements',
        passed: backSideScore >= 1,
        confidence: Math.min(90, 50 + backSideScore * 20),
        details: backSideScore >= 1
          ? `Back side elements found: ${[hasAddress && 'Address', hasVID && 'VID', hasQRIndicators && 'QR markers'].filter(Boolean).join(', ')}`
          : 'Missing expected back side elements',
      });
    } else {
      // Front side - use standard element check
      const elementCheck = checkDocumentElements(ocrText, documentType);
      checks.push(elementCheck);
      // Only flag if very low confidence
      if (!elementCheck.passed && elementCheck.confidence < 30) {
        suspiciousIndicators.push('Missing expected document elements');
      }
    }

    // Check for clear tampering indicators (these apply regardless of QR/side)
    if (SUSPICIOUS_PATTERNS.SAMPLE_WATERMARK.test(ocrText)) {
      warnings.push('Document contains sample/specimen watermark');
      suspiciousIndicators.push('Sample/specimen watermark detected');
    }

    // Calculate overall authenticity score
    const passedChecks = checks.filter(c => c.passed).length;
    const avgConfidence = checks.reduce((sum, c) => sum + c.confidence, 0) / checks.length;

    // Weight the score: 60% from pass rate, 40% from confidence
    const authenticityScore = Math.round(
      (passedChecks / checks.length) * AUTHENTICITY.WEIGHTS.passRate +
      (avgConfidence / 100) * AUTHENTICITY.WEIGHTS.confidence
    );

    // More lenient threshold for documents with QR codes
    const effectiveThreshold = hasQR ? AUTHENTICITY.SCORE.FORGED - 10 : AUTHENTICITY.SCORE.FORGED;
    const isAuthentic = authenticityScore >= effectiveThreshold &&
                       suspiciousIndicators.length < AUTHENTICITY.MAX_SUSPICIOUS_INDICATORS;

    // Add warnings based on score (but not for minor issues)
    if (!isAuthentic && authenticityScore >= 45) {
      warnings.push('Document authenticity is uncertain - manual verification recommended');
    }

    return {
      isAuthentic,
      authenticityScore,
      checks,
      warnings,
      suspiciousIndicators,
    };
  } catch {
    return {
      isAuthentic: true, // Default to authentic on error (don't block legitimate documents)
      authenticityScore: 50,
      checks: [{
        name: 'Analysis',
        passed: false,
        confidence: 0,
        details: 'Could not complete authenticity analysis',
      }],
      warnings: ['Authenticity check could not be completed'],
      suspiciousIndicators: [],
    };
  }
};
