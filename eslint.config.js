import js from '@eslint/js'
import prettierConfig from 'eslint-config-prettier'
import importX from 'eslint-plugin-import-x'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
    // ── Global ignores ──────────────────────────────────────────────
    {
        ignores: [
            'dist/**',
            'node_modules/**',
            '*.config.js',
            '*.config.ts',
            'scripts/**',
        ],
    },

    // ── Base JS rules ───────────────────────────────────────────────
    js.configs.recommended,

    // ── TypeScript strict ───────────────────────────────────────────
    ...tseslint.configs.strict,

    // Downgrade strict TS rules to warnings for gradual adoption
    {
        rules: {
            '@typescript-eslint/no-explicit-any': 'warn',
            '@typescript-eslint/no-unused-vars': 'warn',
            '@typescript-eslint/no-non-null-assertion': 'warn',
            '@typescript-eslint/no-empty-object-type': 'warn',
            '@typescript-eslint/no-extraneous-class': 'warn',
            '@typescript-eslint/no-invalid-void-type': 'warn',
            '@typescript-eslint/no-dynamic-delete': 'warn',
            '@typescript-eslint/unified-signatures': 'warn',
            '@typescript-eslint/no-unnecessary-condition': 'off',
            'no-unused-vars': 'off', // handled by @typescript-eslint/no-unused-vars
            'no-useless-escape': 'warn', // many existing patterns, fix gradually
        },
    },

    // ── React Hooks (classic rules only — React Compiler rules disabled) ─
    {
        ...reactHooks.configs.flat['recommended-latest'],
        rules: {
            // Classic rules — warn for gradual adoption (46 existing violations)
            'react-hooks/rules-of-hooks': 'warn',
            'react-hooks/exhaustive-deps': 'warn',
            // Disable React Compiler rules (project is on React 18, not using Compiler)
            'react-hooks/static-components': 'off',
            'react-hooks/use-memo': 'off',
            'react-hooks/void-use-memo': 'off',
            'react-hooks/component-hook-factories': 'off',
            'react-hooks/preserve-manual-memoization': 'off',
            'react-hooks/incompatible-library': 'off',
            'react-hooks/immutability': 'off',
            'react-hooks/globals': 'off',
            'react-hooks/refs': 'off',
            'react-hooks/set-state-in-effect': 'off',
            'react-hooks/error-boundaries': 'off',
            'react-hooks/purity': 'off',
            'react-hooks/set-state-in-render': 'off',
            'react-hooks/unsupported-syntax': 'off',
            'react-hooks/config': 'off',
            'react-hooks/gating': 'off',
        },
    },

    // ── React Refresh (Vite) ────────────────────────────────────────
    reactRefresh.configs.vite,

    // ── JSX A11y (all as warnings) ──────────────────────────────────
    {
        ...jsxA11y.flatConfigs.recommended,
        rules: Object.fromEntries(
            Object.entries(jsxA11y.flatConfigs.recommended.rules).map(
                ([key, value]) => {
                    if (value === 'error' || value === 2) return [key, 'warn']
                    if (
                        Array.isArray(value) &&
                        (value[0] === 'error' || value[0] === 2)
                    ) {
                        return [key, ['warn', ...value.slice(1)]]
                    }
                    return [key, value]
                }
            )
        ),
    },

    // ── Import-X ────────────────────────────────────────────────────
    importX.flatConfigs.recommended,
    importX.flatConfigs.typescript,

    // ── Shared settings & custom rules ──────────────────────────────
    {
        languageOptions: {
            globals: {
                ...globals.browser,
                ...globals.es2021,
            },
        },
        settings: {
            'import-x/resolver': {
                typescript: {
                    project: './tsconfig.json',
                },
            },
        },
        rules: {
            // Import ordering — grouped, alphabetized
            // 'import-x/order': [
            //     'warn',
            //     {
            //         groups: [
            //             'builtin',
            //             'external',
            //             'internal',
            //             'parent',
            //             'sibling',
            //             'index',
            //         ],
            //         'newlines-between': 'always',
            //         alphabetize: { order: 'asc', caseInsensitive: true },
            //     },
            // ],
            // No duplicate imports — safe, auto-fixable
            'import-x/no-duplicates': 'error',
            // Disable — too many false positives with CJS/ESM interop
            'import-x/default': 'off',
            // Downgrade — 30 barrel export conflicts, fix gradually
            'import-x/export': 'warn',
            // Downgrade — many files export helpers alongside components
            'react-refresh/only-export-components': 'warn',
        },
    },

    // ── File-specific overrides ─────────────────────────────────────

    // Context files export providers + contexts, not just components
    {
        files: ['src/context/**/*.{ts,tsx}'],
        rules: {
            'react-refresh/only-export-components': 'off',
        },
    },

    // i18n re-exports named exports from other modules
    {
        files: ['src/i18n/**/*.{ts,tsx}'],
        rules: {
            'import-x/no-named-as-default': 'off',
        },
    },

    // Test files — playwright not in main deps, vitest/jest-dom not in main deps
    {
        files: ['tests/**/*.{ts,tsx}', 'src/__tests__/**/*.{ts,tsx}'],
        rules: {
            'import-x/no-unresolved': 'off',
        },
    },

    // ── Prettier (must be last — disables formatting rules) ─────────
    prettierConfig
)
