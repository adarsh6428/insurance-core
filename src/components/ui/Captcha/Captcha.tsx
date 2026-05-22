/**
 * Unified CAPTCHA Component
 * Supports multiple providers with automatic fallback
 */
import { forwardRef } from 'react';
import type { CaptchaProps, CaptchaRef, CaptchaConfig, CaptchaType } from './types';
import { getCaptchaConfig, getDefaultCaptchaType } from './types';
import { RecaptchaV2 } from './RecaptchaV2';
import { RecaptchaV3 } from './RecaptchaV3';
import { HCaptcha } from './HCaptcha';
import { Turnstile } from './Turnstile';
import { MathCaptcha } from './MathCaptcha';

export interface UnifiedCaptchaProps extends Omit<CaptchaProps, 'type'> {
  /** CAPTCHA type - auto-detected from env if not specified */
  type?: CaptchaType;
  /** Override site key (uses env variable if not provided) */
  siteKey?: string;
  /** Action name for reCAPTCHA v3/Turnstile */
  action?: string;
  /** Difficulty for math captcha */
  difficulty?: 'easy' | 'medium' | 'hard';
  /** Auto-execute for invisible captchas */
  autoExecute?: boolean;
}

/**
 * Get site key for the specified captcha type
 */
const getSiteKeyForType = (type: CaptchaType, config: CaptchaConfig, overrideSiteKey?: string): string | undefined => {
  if (overrideSiteKey) return overrideSiteKey;

  switch (type) {
    case 'recaptcha-v2':
      return config.recaptchaV2SiteKey;
    case 'recaptcha-v3':
      return config.recaptchaV3SiteKey;
    case 'hcaptcha':
      return config.hcaptchaSiteKey;
    case 'turnstile':
      return config.turnstileSiteKey;
    case 'math':
      return undefined; // Math doesn't need a site key
    default:
      return undefined;
  }
};

/**
 * Unified CAPTCHA Component
 *
 * Usage:
 * ```tsx
 * // Auto-detect from environment
 * <Captcha onVerify={handleVerify} />
 *
 * // Specific type
 * <Captcha type="recaptcha-v2" onVerify={handleVerify} />
 *
 * // With custom site key
 * <Captcha type="hcaptcha" siteKey="your-key" onVerify={handleVerify} />
 * ```
 */
export const Captcha = forwardRef<CaptchaRef, UnifiedCaptchaProps>(({
  type,
  siteKey: overrideSiteKey,
  onVerify,
  onError,
  onExpire,
  theme = 'light',
  size = 'normal',
  action = 'submit',
  language,
  className = '',
  disabled = false,
  tabIndex = 0,
  difficulty = 'easy',
  autoExecute = false,
}, ref) => {
  // Get configuration from environment
  const config = getCaptchaConfig();

  // Determine which captcha type to use
  const captchaType = type || getDefaultCaptchaType(config);

  // Get site key for the type
  const siteKey = getSiteKeyForType(captchaType, config, overrideSiteKey);

  // Validate configuration
  if (captchaType !== 'math' && !siteKey) {
    // Fall back to math if no site key available
    console.warn(`No site key configured for ${captchaType}, falling back to math captcha`);

    return (
      <MathCaptcha
        ref={ref}
        onVerify={onVerify}
        onError={onError}
        onExpire={onExpire}
        theme={theme}
        difficulty={difficulty}
        className={className}
        disabled={disabled}
        tabIndex={tabIndex}
      />
    );
  }

  // Common props for all providers
  const commonProps = {
    onVerify,
    onError,
    onExpire,
    theme,
    size,
    language,
    className,
    disabled,
    tabIndex,
  };

  // Render the appropriate captcha component
  switch (captchaType) {
    case 'recaptcha-v2':
      return (
        <RecaptchaV2
          ref={ref}
          siteKey={siteKey!}
          {...commonProps}
        />
      );

    case 'recaptcha-v3':
      return (
        <RecaptchaV3
          ref={ref}
          siteKey={siteKey!}
          action={action}
          autoExecute={autoExecute}
          {...commonProps}
        />
      );

    case 'hcaptcha':
      return (
        <HCaptcha
          ref={ref}
          siteKey={siteKey!}
          {...commonProps}
        />
      );

    case 'turnstile':
      return (
        <Turnstile
          ref={ref}
          siteKey={siteKey!}
          action={action}
          {...commonProps}
        />
      );

    case 'math':
    default:
      return (
        <MathCaptcha
          ref={ref}
          onVerify={onVerify}
          onError={onError}
          onExpire={onExpire}
          theme={theme}
          difficulty={difficulty}
          className={className}
          disabled={disabled}
          tabIndex={tabIndex}
        />
      );
  }
});

Captcha.displayName = 'Captcha';

export default Captcha;
