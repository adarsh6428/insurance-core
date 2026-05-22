/**
 * i18n Module
 *
 * Re-exports language utilities from LanguageContext for backward compatibility.
 * New code should import directly from '@/context/LanguageContext'.
 *
 * Migration guide:
 * - Old:  import { useTranslation } from 'react-i18next';
 * - New:  import { useTranslation } from '@/context/LanguageContext';
 *
 * Or use the alias:
 * - import { useTranslation } from '@/i18n';
 */

// Re-export everything from LanguageContext
export {
  useLanguage,
  useTranslation,
  withTranslation,
  LanguageProvider,
  languages,
  isRTL,
  rtlLanguages,
  translations,
  type LanguageCode,
  type LanguageDirection,
  type TFunction,
  type TranslationObject,
  type WithTranslation,
} from '../context/LanguageContext';

// Re-export client translation utilities from separate module (avoids circular dependency)
export {
  type ClientTranslations,
  initializeI18n,
  getClientTranslations,
  deepMerge,
} from './clientTranslations';
