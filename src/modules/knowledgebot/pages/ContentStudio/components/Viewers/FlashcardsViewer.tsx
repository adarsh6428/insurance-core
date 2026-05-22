/**
 * FlashcardsViewer - Interactive flashcard viewer with flip animation
 * Features: Question/Answer flip, navigation, difficulty badges, progress dots
 */
import React, { useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { ChevronLeft, ChevronRight, RotateCcw, Tag } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { FlashcardSet } from '../../../../types'

interface FlashcardsViewerProps {
    data: FlashcardSet
}

const DIFFICULTY_COLORS = {
    easy: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    medium: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    hard: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
} as const

export const FlashcardsViewer: React.FC<FlashcardsViewerProps> = ({ data }) => {
    const [currentIndex, setCurrentIndex] = useState(0)
    const [isFlipped, setIsFlipped] = useState(false)
    const { t } = useTranslation()

    const card = data.cards[currentIndex]
    const totalCards = data.cards.length

    const goNext = () => {
        if (currentIndex < totalCards - 1) {
            setCurrentIndex(currentIndex + 1)
            setIsFlipped(false)
        }
    }

    const goPrev = () => {
        if (currentIndex > 0) {
            setCurrentIndex(currentIndex - 1)
            setIsFlipped(false)
        }
    }

    const goToCard = (index: number) => {
        setCurrentIndex(index)
        setIsFlipped(false)
    }

    return (
        <div className="space-y-4">
            {/* Tags */}
            {data.tags && data.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {data.tags.slice(0, 5).map((tag, i) => (
                        <span
                            key={i}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 dark:bg-slate-700 rounded-full text-xs text-slate-600 dark:text-slate-300"
                        >
                            <Tag className="w-3 h-3" />
                            {tag}
                        </span>
                    ))}
                    {data.tags.length > 5 && (
                        <span className="text-xs text-slate-500">
                            +{data.tags.length - 5} more
                        </span>
                    )}
                </div>
            )}

            {/* Card */}
            <div
                onClick={() => setIsFlipped(!isFlipped)}
                className="relative min-h-[200px] cursor-pointer perspective-1000"
            >
                <div
                    className={`relative w-full min-h-[200px] transition-transform duration-500 transform-style-3d ${
                        isFlipped ? 'rotate-y-180' : ''
                    }`}
                >
                    {/* Front (Question) */}
                    <div
                        className={`absolute inset-0 backface-hidden ${isFlipped ? 'invisible' : ''}`}
                    >
                        <div className="h-full p-6 bg-linear-to-br from-violet-500 to-purple-600 rounded-2xl shadow-lg">
                            <div className="flex items-center justify-between mb-4">
                                <span className="text-white/70 text-sm font-medium">
                                    {t(
                                        'knowledgehub.contentStudio.question',
                                        'Question'
                                    )}
                                </span>
                                {card.difficulty && (
                                    <span
                                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                            DIFFICULTY_COLORS[card.difficulty]
                                        }`}
                                    >
                                        {card.difficulty}
                                    </span>
                                )}
                            </div>
                            <p className="text-white text-lg font-medium">
                                {card.question}
                            </p>
                            {card.topic && (
                                <p className="mt-4 text-white/60 text-sm">
                                    {card.topic}
                                </p>
                            )}
                            <p className="mt-4 text-white/50 text-xs text-center">
                                {t(
                                    'knowledgehub.contentStudio.clickToFlip',
                                    'Click to reveal answer'
                                )}
                            </p>
                        </div>
                    </div>

                    {/* Back (Answer) */}
                    <div
                        className={`absolute inset-0 backface-hidden rotate-y-180 ${!isFlipped ? 'invisible' : ''}`}
                    >
                        <div className="h-full p-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-lg">
                            <span className="text-slate-500 text-sm font-medium">
                                {t(
                                    'knowledgehub.contentStudio.answer',
                                    'Answer'
                                )}
                            </span>
                            <p className="mt-3 text-slate-700 dark:text-slate-200 text-lg">
                                {card.answer}
                            </p>
                            <p className="mt-4 text-slate-400 text-xs text-center">
                                {t(
                                    'knowledgehub.contentStudio.clickToFlip',
                                    'Click to see question'
                                )}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={goPrev}
                    disabled={currentIndex === 0}
                    icon={<ChevronLeft className="w-4 h-4" />}
                >
                    {t('common.previous', 'Previous')}
                </Button>

                <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-500">
                        {currentIndex + 1} / {totalCards}
                    </span>
                    <button
                        onClick={(e) => {
                            e.stopPropagation()
                            setIsFlipped(false)
                        }}
                        className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
                        title={t(
                            'knowledgehub.contentStudio.resetCard',
                            'Reset card'
                        )}
                    >
                        <RotateCcw className="w-4 h-4" />
                    </button>
                </div>

                <Button
                    variant="ghost"
                    size="sm"
                    onClick={goNext}
                    disabled={currentIndex === totalCards - 1}
                    iconPosition="right"
                    icon={<ChevronRight className="w-4 h-4" />}
                >
                    {t('common.next', 'Next')}
                </Button>
            </div>

            {/* Progress dots */}
            <div className="flex justify-center gap-1 flex-wrap">
                {data.cards.map((_, i) => (
                    <button
                        key={i}
                        onClick={() => goToCard(i)}
                        className={`w-2 h-2 rounded-full transition-colors ${
                            i === currentIndex
                                ? 'bg-violet-500'
                                : 'bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500'
                        }`}
                    />
                ))}
            </div>
        </div>
    )
}

export default FlashcardsViewer
