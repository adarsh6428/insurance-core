import { clsx } from 'clsx'
import { useImperativeHandle, forwardRef } from 'react'

import type {
    CodeEditorSize,
    ICodeEditorProps,
    ICodeEditorHandle,
} from './types'
import { useCodeEditor } from './useCodeEditor'

// ============================================================================
// Size Mappings
// ============================================================================

const HEIGHT_CLASSES: Record<CodeEditorSize, string> = {
    xs: 'h-[72px] min-h-[72px]',
    sm: 'h-24 min-h-24',
    md: 'h-[120px] min-h-[120px]',
    lg: 'h-40 min-h-40',
    xl: 'h-[200px] min-h-[200px]',
}

const MAX_HEIGHT_CLASSES: Record<CodeEditorSize, string> = {
    xs: 'max-h-[200px]',
    sm: 'max-h-[300px]',
    md: 'max-h-[400px]',
    lg: 'max-h-[500px]',
    xl: 'max-h-[600px]',
}

// ============================================================================
// Component
// ============================================================================

export const CodeEditor = forwardRef<ICodeEditorHandle, ICodeEditorProps>(
    (
        {
            value,
            onChange,
            onBlur,
            language,
            customLanguage,
            extensions,
            completions,
            diagnostics,
            placeholder,
            readOnly = false,
            lineNumbers: showLineNumbers = true,
            lineWrapping = false,
            size = 'md',
            maxHeightSize,
            error,
            className,
            theme = 'auto',
        },
        ref
    ) => {
        const {
            containerRef,
            viewRef,
            insertText,
            replaceAll,
            getCursorPosition,
            focus,
            clear,
        } = useCodeEditor({
            value,
            onChange,
            onBlur,
            language,
            customLanguage,
            extensions,
            completions,
            diagnostics,
            placeholder,
            readOnly,
            showLineNumbers,
            lineWrapping,
            theme,
        })

        useImperativeHandle(ref, () => ({
            insertText,
            replaceAll,
            getCursorPosition,
            focus,
            clear,
            getView: () => viewRef.current,
        }))

        return (
            <div className={clsx('code-editor-root', className)}>
                <div
                    ref={containerRef}
                    className={clsx(
                        'w-full overflow-hidden rounded-lg border shadow-sm resize-y',
                        'bg-white/80 dark:bg-slate-800 backdrop-blur-sm',
                        'transition-colors duration-200 ease-out',
                        HEIGHT_CLASSES[size],
                        maxHeightSize
                            ? MAX_HEIGHT_CLASSES[maxHeightSize]
                            : null,
                        error
                            ? 'border-rose-300 dark:border-rose-600 ring-1 ring-rose-200 dark:ring-rose-800'
                            : 'border-slate-200 dark:border-slate-600 focus-within:border-primary-400 dark:focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-100 dark:focus-within:ring-primary-900'
                    )}
                />
                {error ? (
                    <p className="mt-1 text-xs text-rose-500 dark:text-rose-400">
                        {error}
                    </p>
                ) : null}
            </div>
        )
    }
)

CodeEditor.displayName = 'CodeEditor'
