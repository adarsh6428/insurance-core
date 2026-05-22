/**
 * CAPTCHA Component Exports
 *
 * Usage:
 * ```tsx
 * import { Captcha } from '@/components/ui/Captcha';
 *
 * // Auto-detect provider from environment
 * <Captcha onVerify={handleVerify} />
 *
 * // Specific provider
 * <Captcha type="recaptcha-v2" onVerify={handleVerify} />
 * <Captcha type="hcaptcha" onVerify={handleVerify} />
 * <Captcha type="turnstile" onVerify={handleVerify} />
 * <Captcha type="math" onVerify={handleVerify} />
 * ```
 */

// Main unified component
export { Captcha, default } from './Captcha';
export type { UnifiedCaptchaProps } from './Captcha';

// Individual providers (for advanced usage)
export { RecaptchaV2 } from './RecaptchaV2';
export { RecaptchaV3 } from './RecaptchaV3';
export { HCaptcha } from './HCaptcha';
export { Turnstile } from './Turnstile';
export { MathCaptcha } from './MathCaptcha';

// Types
export type {
  CaptchaType,
  CaptchaProps,
  CaptchaProviderProps,
  CaptchaVerification,
  CaptchaRef,
  CaptchaStatus,
  CaptchaConfig,
  MathCaptchaProps,
} from './types';

// Utilities
export { getCaptchaConfig, getDefaultCaptchaType } from './types';
