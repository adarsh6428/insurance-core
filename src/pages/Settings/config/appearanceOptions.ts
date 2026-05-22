/**
 * Appearance Options Configuration
 * Centralized configuration for background patterns and loader styles
 */
import type { BackgroundPattern, LoaderStyle } from '@/store/themeStore';

export interface AppearanceOption<T> {
  id: T;
  labelKey: string;
  fallback: string;
  descriptionKey: string;
  descriptionFallback: string;
}

/**
 * Background pattern options with i18n keys
 */
export const backgroundPatterns: AppearanceOption<BackgroundPattern>[] = [
  {
    id: 'none',
    labelKey: 'settings.bgNone',
    fallback: 'None',
    descriptionKey: 'settings.bgNoneDesc',
    descriptionFallback: 'Clean, solid background',
  },
  {
    id: 'geometric',
    labelKey: 'settings.bgGeometric',
    fallback: 'Geometric',
    descriptionKey: 'settings.bgGeometricDesc',
    descriptionFallback: 'Subtle floating shapes',
  },
  {
    id: 'geometric-dense',
    labelKey: 'settings.bgGeometricDense',
    fallback: 'Geometric Dense',
    descriptionKey: 'settings.bgGeometricDenseDesc',
    descriptionFallback: 'Multiple geometric elements',
  },
  {
    id: 'shield',
    labelKey: 'settings.bgShield',
    fallback: 'Shield',
    descriptionKey: 'settings.bgShieldDesc',
    descriptionFallback: 'Insurance-inspired pattern',
  },
  {
    id: 'mesh',
    labelKey: 'settings.bgMesh',
    fallback: 'Gradient Mesh',
    descriptionKey: 'settings.bgMeshDesc',
    descriptionFallback: 'Soft color gradients',
  },
  {
    id: 'dots',
    labelKey: 'settings.bgWaves',
    fallback: 'Waves',
    descriptionKey: 'settings.bgWavesDesc',
    descriptionFallback: 'Flowing contour lines',
  },
  {
    id: 'crosshatch',
    labelKey: 'settings.bgAurora',
    fallback: 'Aurora',
    descriptionKey: 'settings.bgAuroraDesc',
    descriptionFallback: 'Soft flowing light bands',
  },
];

/**
 * Loader style options with i18n keys
 */
export const loaderStyles: AppearanceOption<LoaderStyle>[] = [
  {
    id: 'spinner',
    labelKey: 'settings.loaderSpinner',
    fallback: 'Spinner',
    descriptionKey: 'settings.loaderSpinnerDesc',
    descriptionFallback: 'Classic rotating ring',
  },
  {
    id: 'pulse',
    labelKey: 'settings.loaderPulse',
    fallback: 'Pulse',
    descriptionKey: 'settings.loaderPulseDesc',
    descriptionFallback: 'Smooth pulsing circle',
  },
  {
    id: 'dots',
    labelKey: 'settings.loaderDots',
    fallback: 'Dots',
    descriptionKey: 'settings.loaderDotsDesc',
    descriptionFallback: 'Bouncing dots animation',
  },
  {
    id: 'bars',
    labelKey: 'settings.loaderBars',
    fallback: 'Bars',
    descriptionKey: 'settings.loaderBarsDesc',
    descriptionFallback: 'Equalizer-style bars',
  },
  {
    id: 'ring',
    labelKey: 'settings.loaderRing',
    fallback: 'Ring',
    descriptionKey: 'settings.loaderRingDesc',
    descriptionFallback: 'Double ring spinner',
  },
  {
    id: 'orbit',
    labelKey: 'settings.loaderOrbit',
    fallback: 'Orbit',
    descriptionKey: 'settings.loaderOrbitDesc',
    descriptionFallback: 'Orbiting circles',
  },
];
