/**
 * StudyGuideViewer - Study guide with sections, objectives, key terms
 * Features: Overview, learning objectives, sections, key terms, summary, review questions
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { CheckCircle2 } from 'lucide-react'
import type { StudyGuide } from '../../../../types'

interface StudyGuideViewerProps {
    data: StudyGuide
}

export const StudyGuideViewer: React.FC<StudyGuideViewerProps> = ({ data }) => {
    const { t } = useTranslation()

    return (
        <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-2">
            {/* Overview */}
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                <h4 className="font-medium text-blue-700 dark:text-blue-400 mb-2">
                    {t('knowledgehub.contentStudio.overview', 'Overview')}
                </h4>
                <p className="text-sm text-blue-600 dark:text-blue-300">
                    {data.overview}
                </p>
            </div>

            {/* Objectives */}
            {data.objectives && data.objectives.length > 0 && (
                <div>
                    <h4 className="font-medium text-slate-700 dark:text-slate-200 mb-3">
                        {t(
                            'knowledgehub.contentStudio.objectives',
                            'Learning Objectives'
                        )}
                    </h4>
                    <ul className="space-y-2">
                        {data.objectives.map((obj, i) => (
                            <li
                                key={i}
                                className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"
                            >
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                                {obj}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Sections */}
            <div className="space-y-4">
                {data.sections
                    .sort((a, b) => a.order - b.order)
                    .map((section, i) => (
                        <div
                            key={i}
                            className="border-l-2 border-blue-300 dark:border-blue-600 pl-4"
                        >
                            <h4 className="font-semibold text-slate-700 dark:text-slate-200 mb-2">
                                {section.heading}
                            </h4>
                            <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
                                {section.content}
                            </p>
                            {section.bulletpoints &&
                                section.bulletpoints.length > 0 && (
                                    <ul className="list-disc list-inside space-y-1 text-sm text-slate-500 dark:text-slate-400">
                                        {section.bulletpoints.map(
                                            (point, j) => (
                                                <li key={j}>{point}</li>
                                            )
                                        )}
                                    </ul>
                                )}
                        </div>
                    ))}
            </div>

            {/* Key Terms */}
            {data.keyterms && data.keyterms.length > 0 && (
                <div>
                    <h4 className="font-medium text-slate-700 dark:text-slate-200 mb-3">
                        {t('knowledgehub.contentStudio.keyTerms', 'Key Terms')}
                    </h4>
                    <div className="grid gap-2">
                        {data.keyterms.map((term, i) => (
                            <div
                                key={i}
                                className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg"
                            >
                                <span className="font-medium text-slate-700 dark:text-slate-200">
                                    {term.term}
                                </span>
                                <span className="text-slate-400 mx-2">—</span>
                                <span className="text-sm text-slate-600 dark:text-slate-300">
                                    {term.definition}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Summary */}
            {data.summary && (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl">
                    <h4 className="font-medium text-emerald-700 dark:text-emerald-400 mb-2">
                        {t('knowledgehub.contentStudio.summary', 'Summary')}
                    </h4>
                    <p className="text-sm text-emerald-600 dark:text-emerald-300">
                        {data.summary}
                    </p>
                </div>
            )}

            {/* Review Questions */}
            {data.reviewquestions && data.reviewquestions.length > 0 && (
                <div>
                    <h4 className="font-medium text-slate-700 dark:text-slate-200 mb-3">
                        {t(
                            'knowledgehub.contentStudio.reviewQuestions',
                            'Review Questions'
                        )}
                    </h4>
                    <ol className="list-decimal list-inside space-y-2 text-sm text-slate-600 dark:text-slate-300">
                        {data.reviewquestions.map((q, i) => (
                            <li key={i}>{q}</li>
                        ))}
                    </ol>
                </div>
            )}
        </div>
    )
}

export default StudyGuideViewer
