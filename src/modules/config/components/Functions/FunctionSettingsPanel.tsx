import React, { useState, useRef, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Button, Select } from '@/components/ui'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { CodeEditor } from '@/components/ui/CodeEditor'
import type { ICodeEditorHandle } from '@/components/ui/CodeEditor/types'
import { useTranslation } from '@/context/LanguageContext'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'
import {
    useSaveFunctionSettings,
    functionsQueryKeys,
} from '@/modules/config/hooks/useFunctions'
import type { SupportedLanguage } from '@/components/ui/CodeEditor/languageMap'
import type {
    FunctionSettingsPanelProps,
    SettingsFormData,
    IFunctionItem,
} from '@/modules/config/types/functions/functions.types'
import type { SelectValue } from '@/components/ui/form-inputs/Select'
import { syntaxTree } from '@codemirror/language'
import type { Diagnostic } from '@codemirror/lint'
import type { EditorView } from '@codemirror/view'

// ============================================================================
// Component
// ============================================================================

// Persist the user-selected format per function id (survives refresh via sessionStorage)
const STORAGE_KEY = 'FunctionSettingsPanel.lastSelectedFormat'

const loadSavedFormats = (): Record<string, string> => {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY)
        if (!raw) return {}
        return JSON.parse(raw)
    } catch {
        return {}
    }
}

const saveFormatForFunction = (functionId: string, format: string) => {
    try {
        const all = loadSavedFormats()
        all[functionId] = format
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(all))
    } catch {
        // ignore
    }
}

const getSavedFormatForFunction = (functionId: string): string | undefined => {
    const all = loadSavedFormats()
    return all[functionId]
}

export const FunctionSettingsPanel: React.FC<FunctionSettingsPanelProps> = ({
    isOpen,
    onClose,
    functionData,
}) => {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedbackContext()
    const queryClient = useQueryClient()
    const saveFunctionSettings = useSaveFunctionSettings()

    // Form state
    const [formData, setFormData] = useState<SettingsFormData>({
        dataformat: '',
        code: '',
    })

    const [codeError, setCodeError] = useState<string | null>(null)
    const codeEditorRef = useRef<ICodeEditorHandle | null>(null)

    const detectFormat = (code: string): string | null => {
        if (!code?.trim()) return null

        // JSON detection
        try {
            JSON.parse(code)
            return 'JSON'
        } catch {
            // ignore
        }

        // HTML detection: any <tag> pattern counts as HTML
        // (Prefer HTML over XML when both are valid XML-like fragments)
        if (/<\s*\/?\s*[a-zA-Z][^>]*>/.test(code)) {
            return 'HTML'
        }

        // XML detection (strict): only treat as XML if it looks explicitly XML
        // (e.g., has XML declaration or namespaces).
        if (
            /^\s*<\?xml\b/.test(code) ||
            /\sxmlns\s*=/.test(code) ||
            /\sxmlns:/i.test(code)
        ) {
            try {
                const doc = new DOMParser().parseFromString(
                    code,
                    'application/xml'
                )
                if (!doc.getElementsByTagName('parsererror').length) {
                    return 'XML'
                }
            } catch {
                // ignore
            }
        }

        // CSS detection: rule sets or at-rules
        if (
            /{[^}]*:[^}]*;[^}]*}/.test(code) ||
            /@(?:media|keyframes|font-face|import)\b/.test(code)
        ) {
            return 'CSS'
        }

        // C# detection: common keywords
        if (
            /\b(?:using|namespace|class|public|private|protected|static|void|int|string)\b/.test(
                code
            )
        ) {
            return 'CSHARP'
        }

        // JavaScript detection: common keywords and arrow functions
        if (/\b(?:function|const|let|var|=>|import|export)\b/.test(code)) {
            return 'JS'
        }

        return null
    }

    const getCodeDiagnostics = useCallback(
        (view: EditorView): Diagnostic[] => {
            const diagnostics: Diagnostic[] = []
            const code = formData.code
            const format = formData.dataformat

            // No diagnostics when format not yet selected
            if (!format) return diagnostics

            // Check for required content
            if (!code?.trim()) {
                diagnostics.push({
                    from: 0,
                    to: view.state.doc.length,
                    severity: 'error',
                    message: t('common.required', 'Code is required'),
                })
                return diagnostics
            }

            // Detect format based on content (but allow XML to accept any tag structure)
            const detected = detectFormat(code)
            if (detected && detected !== format && format !== 'XML') {
                diagnostics.push({
                    from: 0,
                    to: view.state.doc.length,
                    severity: 'error',
                    message: t(
                        'common.invalidFormat',
                        'Selected format does not match the content of the editor'
                    ),
                })
                return diagnostics
            }

            // JSON validation
            if (format === 'JSON') {
                try {
                    JSON.parse(code)
                } catch {
                    diagnostics.push({
                        from: 0,
                        to: view.state.doc.length,
                        severity: 'error',
                        message: t(
                            'common.invalidJson',
                            'Invalid JSON format in code editor'
                        ),
                    })
                }
                return diagnostics
            }

            // XML validation
            if (format === 'XML') {
                const parser = new DOMParser()
                const doc = parser.parseFromString(code, 'application/xml')
                if (doc.getElementsByTagName('parsererror').length) {
                    diagnostics.push({
                        from: 0,
                        to: view.state.doc.length,
                        severity: 'error',
                        message: t(
                            'common.invalidFormat',
                            'Syntax errors found in code editor'
                        ),
                    })
                }
                return diagnostics
            }

            // HTML validation: let CodeMirror handle HTML syntax errors (supports all tags).
            if (format === 'HTML') {
                return diagnostics
            }

            // For other formats, fall back to built-in CodeMirror syntax errors
            return diagnostics
        },
        [formData.code, formData.dataformat, t]
    )

    // Data format options
    const dataFormatOptions = [
        { label: 'JS', value: 'JS' },
        { label: 'JSON', value: 'JSON' },
        { label: 'HTML', value: 'HTML' },
        { label: 'XML', value: 'XML' },
        { label: 'C#', value: 'CSHARP' },
        { label: 'CSS', value: 'CSS' },
    ]

    // Reset form when function data changes
    React.useEffect(() => {
        if (!isOpen || !functionData) return

        // Prefer the freshest cached value if available (ensures updates after save)
        const cachedFunctions = queryClient.getQueryData<IFunctionItem[]>(
            functionsQueryKeys.list()
        )
        const cachedFunction = cachedFunctions?.find(
            (fn) => String(fn.id) === String(functionData.id)
        )

        const source = cachedFunction ?? functionData

        let initialCode = 'null'
        let initialFormat = 'JS' // Default

        // If functionclasscode exists, try to interpret it
        if (source.functionclasscode) {
            const classCode = source.functionclasscode

            // Check if it's already an object (JSON) or try to parse stringified JSON
            if (typeof classCode === 'object' && classCode !== null) {
                initialCode = JSON.stringify(classCode, null, 2)
                initialFormat = 'JSON'
            } else if (typeof classCode === 'string') {
                initialCode = classCode

                // Basic heuristic to guess format if it was saved as a raw string
                if (
                    classCode.trim().startsWith('{') ||
                    classCode.trim().startsWith('[')
                ) {
                    try {
                        JSON.parse(classCode)
                        initialFormat = 'JSON'
                    } catch {
                        // If it fails to parse, leave as JS (or default string)
                    }
                } else if (classCode.trim().startsWith('<')) {
                    if (classCode.toLowerCase().includes('<?xml')) {
                        initialFormat = 'XML'
                    } else {
                        initialFormat = 'HTML'
                    }
                } else if (
                    classCode.includes('{') &&
                    classCode.includes('}') &&
                    classCode.includes(':')
                ) {
                    // Very basic CSS check (could also be JS object, but user context dictates)
                    if (
                        !classCode.includes('function') &&
                        !classCode.includes('const ') &&
                        !classCode.includes('let ')
                    ) {
                        // Only set CSS if we are somewhat sure, otherwise fallback JS
                    }
                }
            }
        }

        // If we previously edited this function, reuse the last selected format.
        const savedFormat = functionData?.id
            ? getSavedFormatForFunction(String(functionData.id))
            : undefined
        const selectedFormat = savedFormat ?? initialFormat

        setFormData({
            dataformat: selectedFormat,
            code: initialCode,
        })
        setCodeError(validateCode(initialCode, selectedFormat))
    }, [functionData, isOpen, queryClient])

    const validateCode = (code: string, format: string): string | null => {
        // Required field check
        if (!code?.trim()) {
            return t('common.required', 'Code is required')
        }

        // If the code content clearly matches a different strict format (JSON/HTML), show a mismatch
        // error. XML is allowed to contain any tags, so we do not enforce mismatch here.
        if (format !== 'XML') {
            const detected = detectFormat(code)
            if (detected && detected !== format) {
                return t(
                    'common.invalidFormat',
                    'Selected format does not match the content of the editor'
                )
            }
        }

        // JSON is explicitly validated via JSON.parse
        if (format === 'JSON') {
            try {
                JSON.parse(code)
                return null
            } catch {
                return t(
                    'common.invalidJson',
                    'Invalid JSON format in code editor'
                )
            }
        }

        // XML validation
        if (format === 'XML') {
            const parser = new DOMParser()
            const doc = parser.parseFromString(code, 'application/xml')
            if (doc.getElementsByTagName('parsererror').length) {
                return t(
                    'common.invalidFormat',
                    'Syntax errors found in code editor'
                )
            }
            return null
        }

        // HTML validation: let CodeMirror handle syntax errors (allows all valid HTML tags).
        if (format === 'HTML') {
            return null
        }

        // For JS/CSS/C#, rely on CodeMirror syntax errors.
        const view = codeEditorRef.current?.getView()
        if (!view) return null

        const tree = syntaxTree(view.state)
        const docLength = view.state.doc.length
        let foundError = false

        tree.iterate({
            enter(node) {
                if (node.type.isError) {
                    // Skip errors at the end of the document (user typing)
                    if (node.from >= docLength) return
                    foundError = true
                    return false
                }
            },
        })

        return foundError
            ? t('common.invalidFormat', 'Syntax errors found in code editor')
            : null
    }

    const triggerLint = () => {
        const view = codeEditorRef.current?.getView()
        if (!view) return
        // A no-op transaction to force CodeMirror to rerun linting/diagnostics
        view.dispatch({})
    }

    const handleDataFormatChange = (value: SelectValue | SelectValue[]) => {
        // Handle both single value and array of values
        const selectedValue = Array.isArray(value) ? value[0] : value
        const newFormat = String(selectedValue)
        const code = formData.code

        // Persist the selection so the panel remembers it on refresh/reopen
        if (functionData?.id) {
            saveFormatForFunction(String(functionData.id), newFormat)
        }

        setFormData((prev) => ({
            ...prev,
            dataformat: newFormat,
        }))

        // Revalidate code for newly selected format and rerun diagnostics
        setCodeError(validateCode(code, newFormat))
        triggerLint()
    }

    const handleCodeChange = (value: string) => {
        setFormData((prev) => ({
            ...prev,
            code: value,
        }))
        setCodeError(validateCode(value, formData.dataformat))
        triggerLint()
    }

    // Map data format to CodeEditor language
    const getLanguageForFormat = (format: string): SupportedLanguage => {
        switch (format) {
            case 'JS':
                return 'javascript'
            case 'JSON':
                return 'json'
            case 'HTML':
                return 'html'
            case 'XML':
                return 'xml'
            case 'CSHARP':
                return 'csharp'
            case 'CSS':
                return 'css'
            default:
                return 'json'
        }
    }

    const handleSave = async () => {
        if (!functionData?.id) return

        // Prevent saving when syntax errors are present
        const latestError = validateCode(formData.code, formData.dataformat)
        if (latestError) {
            setCodeError(latestError)
            showError(latestError)
            return
        }

        try {
            let requestData

            // Handle different data formats
            if (formData.dataformat === 'JSON') {
                // For JSON format, parse the JSON
                try {
                    const parsedData = JSON.parse(formData.code)

                    // If parsed JSON has functionclasscode field, use it
                    // Otherwise, use the entire JSON string as functionclasscode
                    if (parsedData.functionclasscode !== undefined) {
                        requestData = parsedData
                    } else {
                        // Create structure with entire JSON as functionclasscode
                        requestData = {
                            servicecode: 'productconfig',
                            functionclasscode: formData.code, // Use entire JSON string
                            functionname: functionData.functionname || '',
                            id: functionData.id,
                            lob: functionData.lob || null,
                            sublob: functionData.sublob || null,
                            transactioncode:
                                functionData.transactioncode || null,
                            productid: functionData.productid || null,
                        }
                    }
                } catch (error) {
                    showError(
                        t(
                            'common.invalidJson',
                            'Invalid JSON format in code editor'
                        )
                    )
                    return
                }
            } else {
                // For other formats (JS, HTML, XML, C#, CSS), create structure with code from editor
                requestData = {
                    servicecode: 'productconfig',
                    functionclasscode: formData.code, // Whatever is in the CodeEditor
                    functionname: functionData.functionname || '',
                    id: functionData.id,
                    lob: functionData.lob || null,
                    sublob: functionData.sublob || null,
                    transactioncode: functionData.transactioncode || null,
                    productid: functionData.productid || null,
                }
            }

            // Handle functionclasscode - ensure it's either a string or null
            let functionclasscode = requestData.functionclasscode
            if (
                typeof functionclasscode === 'object' &&
                functionclasscode !== null
            ) {
                // If it's an object, stringify it
                functionclasscode = JSON.stringify(functionclasscode)
            } else if (functionclasscode == null) {
                // If it's null or undefined, normalize to null
                functionclasscode = null
            }

            // Send the parsed data with functionclasscode from CodeEditor
            await saveFunctionSettings.mutateAsync({
                servicecode: requestData.servicecode || '',
                functionclasscode: functionclasscode, // This will contain whatever was in CodeEditor
                functionname: requestData.functionname || '',
                id: requestData.id || functionData.id,
                lob: requestData.lob || null,
                sublob: requestData.sublob || null,
                transactioncode: requestData.transactioncode || null,
                productid: requestData.productid || null,
            })

            showSuccess(
                t('common.savedSuccessfully', 'Settings saved successfully')
            )

            // Ensure the latest data is refetched so reopening the panel shows updated content
            await queryClient.invalidateQueries({
                queryKey: functionsQueryKeys.list(),
            })

            onClose()
        } catch (error) {
            console.error('Error saving settings:', error)
            showError(t('common.saveFailed', 'Failed to save settings'))
        }
    }

    const handleClose = () => {
        if (!saveFunctionSettings.isPending) {
            onClose()
        }
    }

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={handleClose}
            title={t('config.function.settings', 'Function Settings')}
            subtitle={functionData?.functionname}
            size="lg"
            position="right"
            animation="slide-right"
            showCloseButton={!saveFunctionSettings.isPending}
            closeOnBackdropClick={!saveFunctionSettings.isPending}
            footer={
                <div className="flex justify-end gap-3 p-4 border-t border-slate-200 dark:border-slate-700">
                    <Button
                        variant="outline"
                        onClick={handleClose}
                        disabled={saveFunctionSettings.isPending}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        onClick={handleSave}
                        loading={saveFunctionSettings.isPending}
                        disabled={!functionData?.id}
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <div className="p-4 space-y-6">
                {/* Data Format Dropdown */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t(
                            'config.function.functionClassCode',
                            'Enter Function Class Code'
                        )}
                    </label>
                    <Select
                        value={formData.dataformat}
                        onChange={handleDataFormatChange}
                        options={dataFormatOptions}
                        placeholder={t(
                            'config.function.selectFunctionClassCode',
                            'Select function class code'
                        )}
                    />
                </div>

                {/* Code Editor */}
                <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t('config.function.codeEditor', 'Code Editor')}
                    </label>
                    <CodeEditor
                        ref={codeEditorRef}
                        value={formData.code}
                        onChange={handleCodeChange}
                        language={getLanguageForFormat(formData.dataformat)}
                        theme="auto"
                        lineNumbers={false}
                        lineWrapping
                        size="xl"
                        placeholder={t(
                            'config.function.enterCode',
                            'Enter your code here...'
                        )}
                        diagnostics={getCodeDiagnostics}
                    />
                    {codeError && (
                        <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                            {codeError}
                        </p>
                    )}
                </div>
            </div>
        </SlidePanel>
    )
}
