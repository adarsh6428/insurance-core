/**
 * Math CAPTCHA - Simple Fallback
 * A simple math challenge for when external CAPTCHA services aren't configured
 */
import React, {
    useState,
    useEffect,
    useCallback,
    forwardRef,
    useImperativeHandle,
} from 'react'
import { RefreshCw, Calculator } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import type { MathCaptchaProps, CaptchaVerification, CaptchaRef } from './types'

interface MathChallenge {
    question: string
    answer: number
}

const generateChallenge = (
    difficulty: 'easy' | 'medium' | 'hard'
): MathChallenge => {
    const operations = ['+', '-', '×']

    let num1: number, num2: number, operation: string, answer: number

    switch (difficulty) {
        case 'easy':
            num1 = Math.floor(Math.random() * 10) + 1
            num2 = Math.floor(Math.random() * 10) + 1
            operation = operations[Math.floor(Math.random() * 2)] // + or -
            break
        case 'medium':
            num1 = Math.floor(Math.random() * 20) + 5
            num2 = Math.floor(Math.random() * 15) + 1
            operation = operations[Math.floor(Math.random() * 3)]
            break
        case 'hard':
            num1 = Math.floor(Math.random() * 50) + 10
            num2 = Math.floor(Math.random() * 30) + 5
            operation = operations[Math.floor(Math.random() * 3)]
            break
    }

    // Calculate answer based on operation
    switch (operation) {
        case '+':
            answer = num1 + num2
            break
        case '-':
            // Ensure positive result
            if (num2 > num1) [num1, num2] = [num2, num1]
            answer = num1 - num2
            break
        case '×':
            // Keep multiplication simpler
            num1 = Math.floor(num1 / 3) + 1
            num2 = Math.floor(num2 / 3) + 1
            answer = num1 * num2
            break
        default:
            answer = num1 + num2
    }

    return {
        question: `${num1} ${operation} ${num2} = ?`,
        answer,
    }
}

export const MathCaptcha = forwardRef<CaptchaRef, MathCaptchaProps>(
    (
        {
            onVerify,
            onError,
            onExpire,
            theme = 'light',
            difficulty = 'easy',
            label,
            className = '',
            disabled = false,
            tabIndex = 0,
        },
        ref
    ) => {
        const { t } = useTranslation()
        const [challenge, setChallenge] = useState<MathChallenge>(() =>
            generateChallenge(difficulty)
        )
        const [userAnswer, setUserAnswer] = useState('')
        const [status, setStatus] = useState<'idle' | 'error' | 'verified'>(
            'idle'
        )
        const [token, setToken] = useState<string | null>(null)

        const isDark = theme === 'dark'

        // Generate new challenge
        const refreshChallenge = useCallback(() => {
            setChallenge(generateChallenge(difficulty))
            setUserAnswer('')
            setStatus('idle')
            setToken(null)
        }, [difficulty])

        // Verify answer — returns true if correct, false otherwise
        const verifyAnswer = useCallback((): boolean => {
            const parsed = parseInt(userAnswer, 10)

            if (isNaN(parsed)) {
                setStatus('error')
                onError?.(new Error('Invalid answer'))
                return false
            }

            if (parsed === challenge.answer) {
                // Generate a simple token
                const verificationToken = `math_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`
                setToken(verificationToken)
                setStatus('verified')

                const verification: CaptchaVerification = {
                    token: verificationToken,
                    type: 'math',
                    timestamp: Date.now(),
                }

                onVerify(verification)
                return true
            } else {
                setStatus('error')
                // Auto-refresh after wrong answer
                setTimeout(() => {
                    refreshChallenge()
                }, 1500)
                return false
            }
        }, [userAnswer, challenge.answer, onVerify, onError, refreshChallenge])

        // Handle input change
        const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            const value = e.target.value.replace(/[^0-9-]/g, '')
            setUserAnswer(value)
            setStatus('idle')
        }

        // Expose methods via ref
        useImperativeHandle(
            ref,
            () => ({
                reset: refreshChallenge,
                execute: async () => {
                    if (status === 'verified' && token) {
                        return {
                            token,
                            type: 'math' as const,
                            timestamp: Date.now(),
                        }
                    }
                    return null
                },
                getToken: () => token,
                verify: verifyAnswer,
            }),
            [refreshChallenge, status, token, verifyAnswer]
        )

        // Token expiry (5 minutes)
        useEffect(() => {
            if (token) {
                const timer = setTimeout(
                    () => {
                        setToken(null)
                        setStatus('idle')
                        onExpire?.()
                        refreshChallenge()
                    },
                    5 * 60 * 1000
                )

                return () => clearTimeout(timer)
            }
        }, [token, onExpire, refreshChallenge])

        return (
            <div
                className={`
      relative rounded-lg p-3 border transition-colors duration-200
      ${
          isDark
              ? 'bg-slate-800/80 border-slate-700'
              : 'bg-white/80 border-gray-200'
      }
      ${status === 'verified' ? 'border-emerald-500/50' : ''}
      ${status === 'error' ? 'border-rose-500/50' : ''}
      ${disabled ? 'opacity-50 pointer-events-none' : ''}
      ${className}
    `}
            >
                {/* Header + Challenge inline */}
                <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                        <Calculator
                            className={`w-4 h-4 ${isDark ? 'text-secondary-400' : 'text-secondary-600'}`}
                        />
                        <span
                            className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}
                        >
                            {label ||
                                t('captcha.mathChallenge', 'Solve to continue')}
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span
                            className={`
            text-lg font-mono font-semibold tracking-wider px-2.5 py-1 rounded-md
            ${isDark ? 'text-gray-100 bg-slate-900/50' : 'text-gray-900 bg-gray-100'}
          `}
                        >
                            {challenge.question}
                        </span>
                        <button
                            type="button"
                            onClick={refreshChallenge}
                            disabled={disabled || status === 'verified'}
                            className={`
              p-1.5 rounded-md transition-colors
              ${
                  isDark
                      ? 'hover:bg-slate-700 text-gray-400 hover:text-gray-200'
                      : 'hover:bg-gray-100 text-gray-500 hover:text-gray-700'
              }
              disabled:opacity-50 disabled:cursor-not-allowed
            `}
                            title={t('captcha.refresh', 'New challenge')}
                        >
                            <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>

                {/* Input */}
                <div className="flex items-center gap-2">
                    <input
                        type="text"
                        inputMode="numeric"
                        pattern="-?[0-9]*"
                        value={userAnswer}
                        onChange={handleChange}
                        disabled={disabled || status === 'verified'}
                        tabIndex={tabIndex}
                        placeholder={t('captcha.enterAnswer', 'Enter answer')}
                        className={`
            flex-1 px-3 py-1.5 rounded-md border text-sm font-mono
            transition-colors duration-200 outline-hidden
            ${
                isDark
                    ? 'bg-slate-900 border-slate-600 text-gray-100 placeholder-gray-500 focus:border-primary-500'
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-primary-500'
            }
            ${status === 'error' ? 'border-rose-500 focus:border-rose-500' : ''}
            ${status === 'verified' ? `border-emerald-500 ${isDark ? 'bg-emerald-900/20' : 'bg-emerald-50'}` : ''}
          `}
                        aria-label={t('captcha.answerLabel', 'Your answer')}
                    />
                </div>

                {/* Status messages - inline */}
                {status === 'error' && (
                    <p className="mt-1.5 text-xs text-rose-500">
                        {t(
                            'captcha.wrongAnswer',
                            'Incorrect answer. Try again.'
                        )}
                    </p>
                )}
                {status === 'verified' && (
                    <p className="mt-1.5 text-xs text-emerald-500 flex items-center gap-1">
                        <span>✓</span>
                        {t('captcha.success', 'Verification successful')}
                    </p>
                )}
            </div>
        )
    }
)

MathCaptcha.displayName = 'MathCaptcha'

export default MathCaptcha
