/// <reference types="vitest" />
/// <reference types="node" />
import path from 'path'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react-swc'
import type { ObfuscatorOptions } from 'javascript-obfuscator'
import obfuscatorPkg from 'javascript-obfuscator'
import { visualizer } from 'rollup-plugin-visualizer'
import { defineConfig, loadEnv, type LibraryFormats, type Plugin } from 'vite'

// ==============================================
// Build-time Obfuscation (levels 1-4)
// ==============================================

const OFS_LEVELS: Record<number, ObfuscatorOptions> = {
    // Level 1 — Light: hex identifiers, string array, self-defending
    1: {
        compact: true,
        simplify: true,
        selfDefending: true,
        disableConsoleOutput: false,
        stringArray: true,
        stringArrayThreshold: 0.75,
        stringArrayRotate: true,
        stringArrayShuffle: true,
        stringArrayEncoding: [],
        stringArrayCallsTransform: false,
        stringArrayWrappersCount: 1,
        stringArrayWrappersType: 'variable',
        controlFlowFlattening: false,
        deadCodeInjection: false,
        debugProtection: false,
        numbersToExpressions: false,
        splitStrings: false,
        transformObjectKeys: false,
        unicodeEscapeSequence: false,
        renameGlobals: false,
        identifierNamesGenerator: 'hexadecimal',
        target: 'browser',
    },

    // Level 2 — Medium: base64 encoding, control flow flattening, dead code
    2: {
        compact: true,
        simplify: true,
        selfDefending: true,
        disableConsoleOutput: true,
        stringArray: true,
        stringArrayThreshold: 0.75,
        stringArrayRotate: true,
        stringArrayShuffle: true,
        stringArrayEncoding: ['base64'],
        stringArrayCallsTransform: true,
        stringArrayCallsTransformThreshold: 0.75,
        stringArrayWrappersCount: 2,
        stringArrayWrappersParametersMaxCount: 4,
        stringArrayWrappersType: 'function',
        stringArrayIndexShift: true,
        stringArrayWrappersChainedCalls: true,
        controlFlowFlattening: true,
        controlFlowFlatteningThreshold: 0.75,
        deadCodeInjection: true,
        deadCodeInjectionThreshold: 0.4,
        numbersToExpressions: true,
        splitStrings: true,
        splitStringsChunkLength: 10,
        transformObjectKeys: true,
        debugProtection: false,
        unicodeEscapeSequence: false,
        renameGlobals: false,
        identifierNamesGenerator: 'hexadecimal',
        target: 'browser',
    },

    // Level 3 — Heavy: RC4 encoding, debug protection, all thresholds maxed
    3: {
        compact: true,
        simplify: true,
        selfDefending: true,
        disableConsoleOutput: true,
        stringArray: true,
        stringArrayThreshold: 1,
        stringArrayRotate: true,
        stringArrayShuffle: true,
        stringArrayEncoding: ['rc4'],
        stringArrayCallsTransform: true,
        stringArrayCallsTransformThreshold: 1,
        stringArrayWrappersCount: 5,
        stringArrayWrappersParametersMaxCount: 5,
        stringArrayWrappersType: 'function',
        stringArrayIndexShift: true,
        stringArrayWrappersChainedCalls: true,
        controlFlowFlattening: true,
        controlFlowFlatteningThreshold: 1,
        deadCodeInjection: true,
        deadCodeInjectionThreshold: 1,
        numbersToExpressions: true,
        splitStrings: true,
        splitStringsChunkLength: 5,
        transformObjectKeys: true,
        debugProtection: true,
        debugProtectionInterval: 4000,
        unicodeEscapeSequence: false,
        renameGlobals: false,
        identifierNamesGenerator: 'hexadecimal',
        target: 'browser',
    },

    // Level 4 — Maximum: unicode escapes, rename globals, absolute unreadable
    4: {
        compact: true,
        simplify: true,
        selfDefending: true,
        disableConsoleOutput: true,
        stringArray: true,
        stringArrayThreshold: 1,
        stringArrayRotate: true,
        stringArrayShuffle: true,
        stringArrayEncoding: ['rc4'],
        stringArrayCallsTransform: true,
        stringArrayCallsTransformThreshold: 1,
        stringArrayWrappersCount: 5,
        stringArrayWrappersParametersMaxCount: 5,
        stringArrayWrappersType: 'function',
        stringArrayIndexShift: true,
        stringArrayWrappersChainedCalls: true,
        controlFlowFlattening: true,
        controlFlowFlatteningThreshold: 1,
        deadCodeInjection: true,
        deadCodeInjectionThreshold: 1,
        numbersToExpressions: true,
        splitStrings: true,
        splitStringsChunkLength: 3,
        transformObjectKeys: true,
        debugProtection: true,
        debugProtectionInterval: 4000,
        unicodeEscapeSequence: true,
        renameGlobals: true,
        identifierNamesGenerator: 'hexadecimal',
        target: 'browser',
    },
}

/**
 * Custom Vite plugin that obfuscates final output chunks using javascript-obfuscator.
 * Uses renderChunk (runs on bundled output) instead of transform (individual source files)
 * so that obfuscation applies to the complete bundle — not per-module.
 */
function obfuscatorPlugin(options: ObfuscatorOptions): Plugin {
    return {
        name: 'vite-obfuscator',
        apply: 'build',
        enforce: 'post',
        renderChunk(code, chunk) {
            if (!chunk.fileName.endsWith('.js')) return null
            const result = obfuscatorPkg.obfuscate(code, {
                ...options,
                sourceMap: false,
            })
            return { code: result.getObfuscatedCode(), map: null }
        },
    }
}

// ==============================================
// Peer dependencies that should NOT be bundled
// ==============================================

const peerDependencies = [
    'react',
    'react-dom',
    'react-router-dom',
    '@tanstack/react-query',
    '@tanstack/react-query-devtools',
    'react-hook-form',
    'react-i18next',
    'i18next',
    'i18next-browser-languagedetector',
    'zustand',
]

// Library mode configuration
const libraryConfig = {
    plugins: [react(), tailwindcss()],
    css: {
        postcss: {
            plugins: [],
        },
    },
    build: {
        lib: {
            entry: {
                index: path.resolve(__dirname, 'src/index.ts'),
                App: path.resolve(__dirname, 'src/App.tsx'),
                'lib/overridable': path.resolve(
                    __dirname,
                    'src/lib/overridable.tsx'
                ),
                'i18n/index': path.resolve(__dirname, 'src/i18n/index.ts'),
                'hooks/index': path.resolve(__dirname, 'src/hooks/index.ts'),
                'components/ui/index': path.resolve(
                    __dirname,
                    'src/components/ui/index.ts'
                ),
                'components/shared/index': path.resolve(
                    __dirname,
                    'src/components/shared/index.ts'
                ),
                'config/environments': path.resolve(
                    __dirname,
                    'src/config/environments.ts'
                ),
                'pages/Login/index': path.resolve(
                    __dirname,
                    'src/pages/Login/index.ts'
                ),
                'pages/Claims/index': path.resolve(
                    __dirname,
                    'src/pages/Claims/index.ts'
                ),
                'pages/Settings/index': path.resolve(
                    __dirname,
                    'src/pages/Settings/index.tsx'
                ),
                'store/index': path.resolve(__dirname, 'src/store/index.ts'),
                'modules/banking/overrides': path.resolve(
                    __dirname,
                    'src/modules/banking/overrides.ts'
                ),
                'modules/banking/pages/StampDuty/SaveStampDuty/index':
                    path.resolve(
                        __dirname,
                        'src/modules/banking/pages/StampDuty/SaveStampDuty/index.tsx'
                    ),
                'modules/banking/pages/Receipts/SaveReceipt/index':
                    path.resolve(
                        __dirname,
                        'src/modules/banking/pages/Receipts/SaveReceipt/index.tsx'
                    ),
                'modules/banking/pages/Receipts/ReceiptDetail': path.resolve(
                    __dirname,
                    'src/modules/banking/pages/Receipts/ReceiptDetail.tsx'
                ),
            },
            formats: ['es'] as LibraryFormats[],
            fileName: (_format: string, entryName: string) => `${entryName}.js`,
        },
        rollupOptions: {
            // Externalize ALL third-party (node_modules) imports.
            // This ensures preserveModules keeps bare specifiers (e.g., "axios")
            // instead of generating broken relative paths like "../node_modules/axios/...".
            external: (id: string) => {
                // Normalize Windows backslashes
                const nid = id.replace(/\\/g, '/')
                // Resolved absolute paths from node_modules — externalize
                if (nid.includes('/node_modules/')) return true
                // Our own source files (resolved from @/ alias) — keep
                if (nid.includes('/InsuranceCoreApp/src/')) return false
                // Relative imports — keep
                if (nid.startsWith('.')) return false
                // Alias imports (@/, @core/, @modules/, @shared/) — these are our source
                if (
                    nid.startsWith('@/') ||
                    nid.startsWith('@core/') ||
                    nid.startsWith('@modules/') ||
                    nid.startsWith('@shared/')
                )
                    return false
                // Other absolute paths (virtual modules, Vite internals) — keep
                if (nid.startsWith('/') || /^[A-Za-z]:/.test(nid)) return false
                // Bare specifiers like "axios", "react", "zustand/middleware" — externalize
                return true
            },
            output: {
                preserveModules: true,
                preserveModulesRoot: 'src',
                dir: 'dist',
                entryFileNames: '[name].js',
                assetFileNames: '[name][extname]',
                globals: {
                    react: 'React',
                    'react-dom': 'ReactDOM',
                    'react-router-dom': 'ReactRouterDOM',
                },
            },
        },
        sourcemap: true,
        minify: false,
        target: 'es2020',
        cssCodeSplit: false,
    },
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),

            '@core': path.resolve(__dirname, './src/core'),
            '@modules': path.resolve(__dirname, './src/modules'),
        },
    },
}

// Development/App mode configuration
const appConfig = {
    css: {
        postcss: {
            plugins: [],
        },
    },
    plugins: [
        react(),
        tailwindcss(),
        visualizer({
            open: true,
            filename: 'dist/stats.html',
            gzipSize: true,
            brotliSize: true,
        }),
    ],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),

            '@core': path.resolve(__dirname, './src/core'),
            '@modules': path.resolve(__dirname, './src/modules'),
        },
    },
    build: {
        chunkSizeWarningLimit: 300,
        sourcemap: true,
        minify: 'esbuild' as const,
        target: 'es2020',
        reportCompressedSize: false, // Skip gzip calculation for faster builds
        rollupOptions: {
            external: ['xlsx'],
        },
    },
    server: {
        port: 5100,
        open: true,
        cors: true,
    },
    preview: {
        port: 4173,
        open: true,
    },
    test: {
        globals: true,
        environment: 'jsdom',
        setupFiles: ['./src/__tests__/setup.ts'],
        include: [
            'src/__tests__/**/*.test.{ts,tsx}',
            '__tests__/**/*.test.{ts,tsx}',
        ],
        exclude: ['node_modules', 'e2e'],
        coverage: {
            provider: 'v8',
            reporter: ['text', 'html'],
            exclude: ['node_modules', 'src/__tests__', '__tests__', 'e2e'],
        },
    },
}

export default defineConfig(({ command, mode }) => {
    // Library build mode — no obfuscation, no Tailwind processing
    if (mode === 'lib') {
        return libraryConfig
    }

    // Read BUILD_OFS env for obfuscation level
    const env = loadEnv(mode, process.cwd(), '')
    const rawLevel = parseInt(env.BUILD_OFS || '0', 10)
    const ofsLevel = Number.isNaN(rawLevel)
        ? 0
        : Math.max(0, Math.min(4, rawLevel))
    const shouldObfuscate = command === 'build' && ofsLevel > 0

    if (shouldObfuscate) {
        console.log(`\n🔒 Build obfuscation: level ${ofsLevel}\n`)
    }

    // Analyze mode
    if (mode === 'analyze') {
        return {
            ...appConfig,
            plugins: [
                react(),
                tailwindcss(),
                visualizer({
                    open: true,
                    filename: 'dist/stats.html',
                    gzipSize: true,
                    brotliSize: true,
                }),
                ...(shouldObfuscate
                    ? [obfuscatorPlugin(OFS_LEVELS[ofsLevel])]
                    : []),
            ],
        }
    }

    // Development / production mode
    return {
        ...appConfig,
        plugins: [
            react(),
            tailwindcss(),
            ...(shouldObfuscate
                ? [obfuscatorPlugin(OFS_LEVELS[ofsLevel])]
                : []),
        ],
    }
})
