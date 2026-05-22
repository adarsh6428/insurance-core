import React, { useState } from 'react'
import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'

import type { ISimilarKeyword } from '../types'

interface SimilarKeywordsModalProps {
    isOpen: boolean
    onClose: () => void
    similarKeywords: ISimilarKeyword[]
    onSelectKeyword: (keyword: ISimilarKeyword) => void
    onForceSave: () => void
}

export const SimilarKeywordsModal: React.FC<SimilarKeywordsModalProps> = ({
    isOpen,
    onClose,
    similarKeywords,
    onSelectKeyword,
    onForceSave,
}) => {
    const { t } = useTranslation()
    const [selectedKeyword, setSelectedKeyword] =
        useState<ISimilarKeyword | null>(null)

    const handleUseSelected = () => {
        if (selectedKeyword) {
            onSelectKeyword(selectedKeyword)
        }
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'config.addInput.similarKeywordsFound',
                'Similar Keywords Found'
            )}
            icon={<AlertTriangle className="w-5 h-5 text-amber-500" />}
            size="md"
            footer={
                <div className="flex items-center justify-between w-full">
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<ShieldAlert className="w-4 h-4" />}
                        onClick={onForceSave}
                    >
                        {t('config.addInput.forceSave', 'Force Save')}
                    </Button>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={onClose}>
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            icon={<CheckCircle2 className="w-4 h-4" />}
                            onClick={handleUseSelected}
                            disabled={!selectedKeyword}
                        >
                            {t(
                                'config.addInput.useSelected',
                                'Use Selected Keyword'
                            )}
                        </Button>
                    </div>
                </div>
            }
        >
            <div className="space-y-4">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                    {t(
                        'config.addInput.similarKeywordsMessage',
                        'A keyword with a similar caption already exists. Please select an existing keyword from the list below, or force save to keep your entered caption.'
                    )}
                </p>

                <div className="max-h-64 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-lg divide-y divide-slate-200 dark:divide-slate-700">
                    {similarKeywords.map((kw) => {
                        const isSelected =
                            selectedKeyword?.keyword === kw.keyword
                        return (
                            <button
                                key={kw.keyword}
                                type="button"
                                onClick={() => setSelectedKeyword(kw)}
                                className={`w-full text-left px-4 py-3 transition-colors ${
                                    isSelected
                                        ? 'bg-primary-50 dark:bg-primary-900/30 border-l-2 border-l-primary-500'
                                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                                            {kw.keyword}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                            {kw.keywordcaption}
                                        </p>
                                    </div>
                                    {isSelected && (
                                        <CheckCircle2 className="w-4 h-4 text-primary-500 shrink-0" />
                                    )}
                                </div>
                            </button>
                        )
                    })}
                </div>
            </div>
        </Modal>
    )
}
