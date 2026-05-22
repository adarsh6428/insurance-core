# Language & Translation System

This document describes the language and internationalization (i18n) system used in the InsuranceCore application.

## Overview

The application uses a custom `LanguageContext` for managing translations and language switching. This replaces the previous `react-i18next` implementation with a lighter, more controlled approach where:

- Locale files are imported directly (bundled with the app)
- Language state is managed via React Context
- The `t()` function provides dot-notation access to translations
- RTL (Right-to-Left) languages are fully supported

## Architecture

```
src/
├── context/
│   └── LanguageContext.tsx    # Core context provider and hooks
├── i18n/
│   ├── index.ts               # Re-exports for backward compatibility
│   └── locales/
│       ├── en.json            # English translations
│       ├── hi.json            # Hindi translations
│       ├── ta.json            # Tamil translations
│       ├── te.json            # Telugu translations
│       ├── bn.json            # Bengali translations
│       ├── mr.json            # Marathi translations
│       └── ar.json            # Arabic translations (RTL)
```

## Supported Languages

| Code | Language | Direction | Flag |
|------|----------|-----------|------|
| `en` | English | LTR | US |
| `hi` | Hindi | LTR | IN |
| `ta` | Tamil | LTR | IN |
| `te` | Telugu | LTR | IN |
| `bn` | Bengali | LTR | IN |
| `mr` | Marathi | LTR | IN |
| `ar` | Arabic | RTL | SA |

## Usage

### Basic Usage in Components

```tsx
import { useLanguage } from '@/context/LanguageContext';

const MyComponent: React.FC = () => {
  const { t } = useLanguage();

  return (
    <div>
      <h1>{t('common.save')}</h1>
      <p>{t('errors.notFound', 'Not found')}</p>
    </div>
  );
};
```

### Translation Function Signature

The `t()` function supports multiple calling patterns:

```tsx
// Basic: key only (returns key if not found)
t('common.save')  // "Save"

// With default value (returned if key not found)
t('some.missing.key', 'Default Text')  // "Default Text"

// With interpolation parameters
t('common.daysRemaining', { count: 5 })  // "5 days"

// With both default and parameters
t('messages.welcome', 'Hello {{name}}!', { name: 'John' })  // "Hello John!"
```

### Accessing Language State

```tsx
import { useLanguage } from '@/context/LanguageContext';

const LanguageInfo: React.FC = () => {
  const {
    language,        // Current language code: 'en', 'hi', etc.
    direction,       // 'ltr' or 'rtl'
    isRTL,          // boolean
    currentLanguage, // Full language object { code, name, dir, flag }
    languages,       // Array of all available languages
  } = useLanguage();

  return (
    <div dir={direction}>
      <p>Current: {currentLanguage.name} ({language})</p>
      <p>Direction: {direction}</p>
    </div>
  );
};
```

### Changing Language

```tsx
import { useLanguage } from '@/context/LanguageContext';

const LanguageSwitcher: React.FC = () => {
  const { language, changeLanguage, languages } = useLanguage();

  return (
    <select
      value={language}
      onChange={(e) => changeLanguage(e.target.value as LanguageCode)}
    >
      {languages.map((lang) => (
        <option key={lang.code} value={lang.code}>
          {lang.flag} {lang.name}
        </option>
      ))}
    </select>
  );
};
```

### Using with Class Components

For class components, use the `withTranslation` HOC:

```tsx
import { Component } from 'react';
import { withTranslation, type WithTranslation } from '@/context/LanguageContext';

interface Props extends WithTranslation {
  title: string;
}

class MyClassComponent extends Component<Props> {
  render() {
    const { t, title } = this.props;
    return <h1>{t('page.title', title)}</h1>;
  }
}

export default withTranslation()(MyClassComponent);
```

## Translation File Structure

Translation files use a nested JSON structure with dot-notation access:

```json
{
  "common": {
    "save": "Save",
    "cancel": "Cancel",
    "loading": "Loading...",
    "daysRemaining": "{{count}} days"
  },
  "errors": {
    "notFound": "Not found",
    "unauthorized": "You are not authorized"
  },
  "modules": {
    "product": {
      "title": "Product Management",
      "newQuote": "New Quote"
    }
  }
}
```

Access these translations using dot notation:
- `t('common.save')` -> "Save"
- `t('modules.product.title')` -> "Product Management"

## Interpolation

Use `{{variable}}` syntax in translation strings:

```json
{
  "greeting": "Hello, {{name}}!",
  "items": "You have {{count}} items",
  "range": "From {{start}} to {{end}}"
}
```

```tsx
t('greeting', { name: 'Alice' })        // "Hello, Alice!"
t('items', { count: 5 })                // "You have 5 items"
t('range', { start: 1, end: 10 })       // "From 1 to 10"
```

## RTL Support

The system automatically handles RTL (Right-to-Left) languages:

1. **Document Direction**: When language changes, `document.documentElement.dir` is updated
2. **Document Language**: `document.documentElement.lang` is set to the current language code
3. **isRTL Flag**: Available in context for conditional styling

```tsx
const { isRTL, direction } = useLanguage();

// Use in styles
<div className={isRTL ? 'text-right' : 'text-left'}>
  Content
</div>

// Or use direction directly
<div dir={direction}>
  Content
</div>
```

## Language Persistence

The selected language is automatically persisted to `localStorage` under the key `i18nextLng` (for backward compatibility). On app load:

1. Check `localStorage` for saved preference
2. Fall back to browser language (`navigator.language`)
3. Default to English (`en`) if no match

## Provider Setup

The `LanguageProvider` wraps the entire application in `App.tsx`:

```tsx
import { LanguageProvider } from './context/LanguageContext';

function App() {
  return (
    <LanguageProvider>
      <QueryClientProvider client={queryClient}>
        {/* Rest of app */}
      </QueryClientProvider>
    </LanguageProvider>
  );
}
```

### Custom Translations Override

For client customization, pass custom translations to the provider:

```tsx
const customTranslations = {
  en: {
    common: {
      save: 'Submit',  // Override "Save" with "Submit"
    },
  },
};

<LanguageProvider customTranslations={customTranslations}>
  <App />
</LanguageProvider>
```

## API Reference

### `useLanguage()` Hook

Returns the language context with all utilities:

| Property | Type | Description |
|----------|------|-------------|
| `language` | `LanguageCode` | Current language code (`'en'`, `'hi'`, etc.) |
| `direction` | `'ltr' \| 'rtl'` | Text direction for current language |
| `t` | `TFunction` | Translation function |
| `changeLanguage` | `(lang: LanguageCode) => void` | Switch to a different language |
| `isRTL` | `boolean` | Whether current language is RTL |
| `languages` | `Language[]` | Array of all supported languages |
| `currentLanguage` | `Language` | Current language object |

### `useTranslation()` Hook

Alias for `useLanguage()` - provided for familiarity with react-i18next API.

### `withTranslation()` HOC

Wraps class components and injects `t` and `language` as props.

```tsx
interface WithTranslation {
  t: TFunction;
  language: LanguageCode;
}
```

### Types

```tsx
type LanguageCode = 'en' | 'hi' | 'ta' | 'te' | 'bn' | 'mr' | 'ar';
type LanguageDirection = 'ltr' | 'rtl';

interface Language {
  code: LanguageCode;
  name: string;
  dir: LanguageDirection;
  flag: string;
}

type TFunction = (
  key: string,
  defaultValueOrParams?: string | Record<string, string | number>,
  params?: Record<string, string | number>
) => string;
```

## Migration from react-i18next

If migrating existing code:

### Before (react-i18next)
```tsx
import { useTranslation } from 'react-i18next';

const Component = () => {
  const { t, i18n } = useTranslation();

  const handleChange = (lang) => {
    i18n.changeLanguage(lang);
  };

  return <p>{t('key')}</p>;
};
```

### After (LanguageContext)
```tsx
import { useLanguage } from '@/context/LanguageContext';

const Component = () => {
  const { t, changeLanguage } = useLanguage();

  const handleChange = (lang) => {
    changeLanguage(lang);
  };

  return <p>{t('key')}</p>;
};
```

Key differences:
- Import from `@/context/LanguageContext` instead of `react-i18next`
- Use `changeLanguage()` directly instead of `i18n.changeLanguage()`
- Access `language` directly instead of `i18n.language`

## Adding New Languages

1. Create a new locale file in `src/i18n/locales/`:
   ```
   src/i18n/locales/fr.json
   ```

2. Import and register in `src/context/LanguageContext.tsx`:
   ```tsx
   import fr from '../i18n/locales/fr.json';

   export const translations = {
     // ... existing
     fr,
   };

   export const languages = [
     // ... existing
     { code: 'fr', name: 'Francais', dir: 'ltr', flag: 'FR' },
   ];
   ```

3. Update the `LanguageCode` type if using TypeScript strictly.

## Best Practices

1. **Use descriptive keys**: `modules.product.newQuote` over `np1`
2. **Provide default values**: `t('key', 'Fallback text')` for safety
3. **Keep translations organized**: Group by feature/module
4. **Use interpolation**: Avoid string concatenation
5. **Test RTL**: Verify layout with Arabic language
6. **Centralize strings**: Avoid hardcoded text in components

## Troubleshooting

### Translation not showing
- Check the key path matches the JSON structure
- Verify the locale file is imported in LanguageContext
- Check browser console for errors

### Language not persisting
- Check localStorage is not blocked
- Verify `i18nextLng` key in localStorage

### RTL not working
- Ensure component is inside `LanguageProvider`
- Check `document.documentElement.dir` is being set
- Verify CSS supports RTL (use logical properties)
