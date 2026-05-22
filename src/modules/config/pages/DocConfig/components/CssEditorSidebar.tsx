/**
 * CssEditorSidebar
 * SlidePanel with code editor for editing document CSS styles.
 */

import { useState, useEffect } from 'react'
import { Paintbrush, Loader2 } from 'lucide-react'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { Button } from '@/components/ui/Button'
import { CodeEditor } from '@/components/ui/CodeEditor/CodeEditor'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import { CssConfirmationDialog } from './CssConfirmationDialog'
import type { ICssEditorSidebarProps } from '../types'

export function CssEditorSidebar({
    isOpen,
    onClose,
    initialCss,
    configdoctype,
    onSave,
    isSaving,
    isLoading,
}: ICssEditorSidebarProps) {
    const { t } = useTranslation()
    const [cssContent, setCssContent] = useState('')
    const [showConfirm, setShowConfirm] = useState(false)

    useEffect(() => {
        if (isOpen) {
            setCssContent(initialCss || '')
        }
    }, [isOpen, initialCss])

    const handleSave = async () => {
        setShowConfirm(true)
    }

    const handleConfirmSave = async () => {
        await onSave(cssContent)
        setShowConfirm(false)
    }

    const handleCancelSave = () => {
        setShowConfirm(false)
    }

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={t('config.docConfig.editStyling', 'Edit Styling')}
            headerIcon={<Paintbrush className="w-5 h-5" />}
            size="xl"
            position="right"
            showCloseButton={!isSaving}
            footer={
                <div className="flex items-center justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSaving}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSave}
                        loading={isSaving}
                        icon={
                            isSaving ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : undefined
                        }
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            {isLoading ? (
                <SectionLoader />
            ) : (
                <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'config.docConfig.cssForType',
                                'CSS for document type:'
                            )}
                            <span className="font-medium text-slate-700 dark:text-slate-300 ml-1">
                                {configdoctype}
                            </span>
                        </p>
                    </div>
                    <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                        <CodeEditor
                            value={cssContent}
                            onChange={setCssContent}
                            language="css"
                            size="xl"
                            lineNumbers
                            placeholder="/* Enter CSS styles here */"
                        />
                    </div>
                </div>
            )}
            <CssConfirmationDialog
                isOpen={showConfirm}
                onConfirm={handleConfirmSave}
                onCancel={handleCancelSave}
                isLoading={isSaving}
            />
        </SlidePanel>
    )
}
