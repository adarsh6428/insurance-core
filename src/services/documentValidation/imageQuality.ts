/**
 * Image Quality Analysis Module
 * Analyzes blur, brightness, contrast, glare, and noise for document images
 */
import type { ImageQualityResult } from '@/components/ui/document-validation/types';
import { IMAGE_QUALITY } from './constants';
import { toGrayscale } from './utils';

/**
 * Calculate image sharpness using Laplacian variance
 * Higher variance = sharper image
 */
const calculateSharpness = (data: Uint8ClampedArray, width: number, height: number): number => {
  const gray: number[] = [];
  for (let i = 0; i < data.length; i += 4) {
    gray.push(toGrayscale(data[i], data[i + 1], data[i + 2]));
  }

  // Laplacian kernel [-1, -1, -1], [-1, 8, -1], [-1, -1, -1]
  let sum = 0;
  let sumSq = 0;
  let count = 0;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const laplacian =
        -gray[idx - width - 1] - gray[idx - width] - gray[idx - width + 1] -
        gray[idx - 1] + 8 * gray[idx] - gray[idx + 1] -
        gray[idx + width - 1] - gray[idx + width] - gray[idx + width + 1];

      sum += laplacian;
      sumSq += laplacian * laplacian;
      count++;
    }
  }

  const mean = sum / count;
  const variance = sumSq / count - mean * mean;

  // Normalize to 0-100 scale (typical variance ranges from 0 to ~5000 for sharp images)
  return Math.min(100, Math.max(0, variance / 50));
};

/**
 * Calculate brightness and contrast from image data
 */
const calculateBrightnessContrast = (data: Uint8ClampedArray): { brightness: number; contrast: number } => {
  let sum = 0;
  let sumSq = 0;
  const pixelCount = data.length / 4;

  for (let i = 0; i < data.length; i += 4) {
    const luminance = toGrayscale(data[i], data[i + 1], data[i + 2]);
    sum += luminance;
    sumSq += luminance * luminance;
  }

  const mean = sum / pixelCount;
  const variance = sumSq / pixelCount - mean * mean;
  const stdDev = Math.sqrt(variance);

  // Brightness: mean luminance normalized to 0-100
  // Optimal brightness is around 127 (middle gray)
  const brightnessDeviation = Math.abs(mean - 127);
  const brightness = 100 - (brightnessDeviation / 127) * 50;

  // Contrast: standard deviation normalized to 0-100
  // Good contrast has stdDev around 60-80
  const contrast = Math.min(100, (stdDev / 80) * 100);

  return { brightness, contrast };
};

/**
 * Detect glare/overexposed areas in image
 */
const detectGlare = (data: Uint8ClampedArray): boolean => {
  let overexposedPixels = 0;
  const pixelCount = data.length / 4;

  for (let i = 0; i < data.length; i += 4) {
    // Check if pixel is near white (all channels > 250)
    if (data[i] > 250 && data[i + 1] > 250 && data[i + 2] > 250) {
      overexposedPixels++;
    }
  }

  return overexposedPixels / pixelCount > IMAGE_QUALITY.GLARE_THRESHOLD;
};

/**
 * Detect image noise using local variance analysis
 */
const detectNoise = (data: Uint8ClampedArray, width: number, height: number): boolean => {
  const patchSize = 8;
  const sampleCount = 20;
  let highVariancePatches = 0;

  for (let s = 0; s < sampleCount; s++) {
    const startX = Math.floor(Math.random() * (width - patchSize));
    const startY = Math.floor(Math.random() * (height - patchSize));

    let patchSum = 0;
    let patchSumSq = 0;
    let patchCount = 0;

    for (let y = startY; y < startY + patchSize; y++) {
      for (let x = startX; x < startX + patchSize; x++) {
        const idx = (y * width + x) * 4;
        const gray = toGrayscale(data[idx], data[idx + 1], data[idx + 2]);
        patchSum += gray;
        patchSumSq += gray * gray;
        patchCount++;
      }
    }

    const patchMean = patchSum / patchCount;
    const patchVariance = patchSumSq / patchCount - patchMean * patchMean;

    // High local variance in supposedly uniform areas indicates noise
    if (patchVariance > 200) {
      highVariancePatches++;
    }
  }

  return highVariancePatches / sampleCount > IMAGE_QUALITY.NOISE_THRESHOLD;
};

/**
 * Analyzes image quality including blur detection, brightness, and contrast
 */
export const analyzeImageQuality = async (file: File): Promise<ImageQualityResult> => {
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

        // Use a reasonable size for analysis
        const maxSize = IMAGE_QUALITY.MAX_ANALYSIS_SIZE;
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        // Calculate metrics
        const sharpness = calculateSharpness(data, canvas.width, canvas.height);
        const { brightness, contrast } = calculateBrightnessContrast(data);
        const isBlurry = sharpness < IMAGE_QUALITY.SHARPNESS.WARNING;
        const hasGlare = detectGlare(data);
        const hasNoise = detectNoise(data, canvas.width, canvas.height);

        // Calculate overall score using weighted average
        const { SCORE_WEIGHTS, PENALTIES } = IMAGE_QUALITY;
        const normalizedBrightness = Math.min(100, Math.max(0, brightness));
        const normalizedContrast = Math.min(100, Math.max(0, contrast));

        let overallScore = Math.round(
          sharpness * SCORE_WEIGHTS.sharpness +
          normalizedBrightness * SCORE_WEIGHTS.brightness +
          normalizedContrast * SCORE_WEIGHTS.contrast
        );

        // Apply penalties
        if (isBlurry) overallScore = Math.max(0, overallScore - PENALTIES.blur);
        if (hasGlare) overallScore = Math.max(0, overallScore - PENALTIES.glare);
        if (hasNoise) overallScore = Math.max(0, overallScore - PENALTIES.noise);

        URL.revokeObjectURL(url);

        resolve({
          overallScore,
          sharpness: Math.round(sharpness),
          brightness: Math.round(normalizedBrightness),
          contrast: Math.round(normalizedContrast),
          isBlurry,
          hasGlare,
          hasNoise,
          resolution: {
            width: img.width,
            height: img.height,
            isAdequate: img.width >= IMAGE_QUALITY.MIN_RESOLUTION.width &&
                       img.height >= IMAGE_QUALITY.MIN_RESOLUTION.height,
          },
        });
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
 * Quick blur check only (for fast feedback during upload)
 */
export const quickBlurCheck = async (file: File): Promise<{ isBlurry: boolean; score: number }> => {
  try {
    const quality = await analyzeImageQuality(file);
    return {
      isBlurry: quality.isBlurry,
      score: quality.sharpness,
    };
  } catch {
    return { isBlurry: false, score: 50 }; // Default to acceptable if check fails
  }
};
