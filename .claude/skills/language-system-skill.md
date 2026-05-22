# Language & Translation System

Custom `LanguageContext` for i18n. Locale files bundled, language state via React Context, `t()` for dot-notation translations, RTL supported.

## File Map

```
src/context/LanguageContext.tsx          # Core provider, hooks, t(), changeLanguage, withTranslation HOC
src/i18n/index.ts                        # Re-exports for backward compat
src/i18n/locales/{en,hi,ta,te,bn,mr,ar}.json  # Translation files
```

## Languages

| Code | Language | Dir |
|------|----------|-----|
| `en` | English | LTR |
| `hi` | Hindi | LTR |
| `ta` | Tamil | LTR |
| `te` | Telugu | LTR |
| `bn` | Bengali | LTR |
| `mr` | Marathi | LTR |
| `ar` | Arabic | RTL |

## Usage

```tsx
import { useLanguage } from '@/context/LanguageContext';
// OR
import { useTranslation } from '@/context/LanguageContext'; // alias

const { t, language, direction, isRTL, changeLanguage, languages, currentLanguage } = useLanguage();

// t() signatures
t('common.save')                                    // key only
t('some.key', 'Default Text')                       // with fallback
t('greeting', { name: 'Alice' })                    // with interpolation {{name}}
t('msg', 'Hello {{name}}!', { name: 'John' })       // fallback + interpolation
```

## Types

```tsx
type LanguageCode = 'en' | 'hi' | 'ta' | 'te' | 'bn' | 'mr' | 'ar';
type TFunction = (key: string, defaultValueOrParams?: string | Record<string, string | number>, params?: Record<string, string | number>) => string;
```

## Translation File Structure

Nested JSON with dot-notation access:
```json
{ "common": { "save": "Save" }, "modules": { "product": { "title": "Product Management" } } }
```
`t('modules.product.title')` → "Product Management". Interpolation: `{{variable}}` syntax.

## RTL Support

```tsx
const { isRTL, direction } = useLanguage();
// document.documentElement.dir and .lang auto-updated on language change
<div className={isRTL ? 'text-right' : 'text-left'}>Content</div>
```

## Provider & Client Override

```tsx
// App.tsx — wraps entire app
<LanguageProvider><App /></LanguageProvider>

// Client apps override translations:
<LanguageProvider customTranslations={{ en: { common: { save: 'Submit' } } }}>
```

## Class Components

Use `withTranslation()` HOC — injects `t` and `language` as props.

## Adding a New Language

1. Create `src/i18n/locales/<code>.json`
2. Import & register in `src/context/LanguageContext.tsx` (translations + languages array)
3. Update `LanguageCode` type

## Key Rules

- Import from `@/context/LanguageContext` or `@/i18n` — NOT directly from `react-i18next`
- Always provide fallback: `t('key', 'Fallback text')`
- Use interpolation `{{var}}` — never string concatenation
- Language persisted to `localStorage` key `i18nextLng`
- Fallback chain: localStorage → browser language → `en`
