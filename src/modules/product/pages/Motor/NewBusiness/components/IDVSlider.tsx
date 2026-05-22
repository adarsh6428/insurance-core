/**
 * IDV Slider
 * Range slider with recommended marker, currency display, debounced recalc
 */
import { Info, Lock } from 'lucide-react'
import React, { useCallback } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatCurrencyByCode } from '@/constants/currency'
import { Tooltip } from '@/components/ui/Tooltip'

import type { IMotorIDVConfig } from '../../types/motor.types'

interface IIDVSliderProps {
    idvConfig: IMotorIDVConfig
    onChange: (idv: number) => void
}

const IDVSlider: React.FC<IIDVSliderProps> = ({ idvConfig, onChange }) => {
    const { t } = useTranslation()
    const { selectedIDV, minIDV, maxIDV, recommendedIDV } = idvConfig

    const range = maxIDV - minIDV
    const recommendedPercent =
        range > 0 ? ((recommendedIDV - minIDV) / range) * 100 : 50
    const selectedPercent =
        range > 0 ? ((selectedIDV - minIDV) / range) * 100 : 50

    const handleChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            onChange(Number(e.target.value))
        },
        [onChange]
    )

    if (minIDV === 0 && maxIDV === 0) {
        if (selectedIDV > 0) {
            return (
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                        <Lock className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            {t(
                                'motor.idv.title',
                                'Insured Declared Value (IDV)'
                            )}
                        </p>
                    </div>
                    <div className="flex items-baseline gap-1.5 ml-auto">
                        <span className="text-lg font-bold text-gray-900 dark:text-gray-100">
                            {formatCurrencyByCode(selectedIDV, 'INR', true, 0)}
                        </span>
                        <span className="text-xs text-gray-400 dark:text-gray-500">
                            {t(
                                'motor.idv.fixedByInsurer',
                                '(Fixed by insurer)'
                            )}
                        </span>
                    </div>
                </div>
            )
        }
        return (
            <div className="text-sm text-gray-400 dark:text-gray-500 italic">
                {t(
                    'motor.idv.loading',
                    'IDV range will appear after vehicle selection'
                )}
            </div>
        )
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {t('motor.idv.title', 'Insured Declared Value (IDV)')}
                    </p>
                    <Tooltip
                        content={t(
                            'motor.idv.tooltip',
                            'Higher IDV = higher premium, but better claim payout'
                        )}
                        position="top"
                    >
                        <Info className="w-4 h-4 text-gray-400 cursor-help" />
                    </Tooltip>
                </div>
                <span className="text-lg font-bold text-gray-900 dark:text-gray-100">
                    {formatCurrencyByCode(
                        selectedIDV || recommendedIDV,
                        'INR',
                        true,
                        0
                    )}
                </span>
            </div>

            {/* Slider */}
            <div className="relative">
                <input
                    type="range"
                    min={minIDV}
                    max={maxIDV}
                    step={Math.round(range / 100) || 1000}
                    value={selectedIDV || recommendedIDV}
                    onChange={handleChange}
                    className="w-full h-2 rounded-lg appearance-none cursor-pointer
                               bg-gray-200 dark:bg-slate-600
                               accent-primary-600 dark:accent-primary-400"
                />

                {/* Recommended marker */}
                {recommendedIDV > 0 && (
                    <div
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 pointer-events-none"
                        style={{ left: `${recommendedPercent}%` }}
                    >
                        <div className="w-1 h-4 bg-green-500 rounded-full" />
                        <span
                            className="absolute top-5 left-1/2 -translate-x-1/2 text-xs
                                         text-green-600 dark:text-green-400 font-medium whitespace-nowrap"
                        >
                            {t('motor.idv.recommended', 'Recommended')}
                        </span>
                    </div>
                )}
            </div>

            {/* Min / Max labels */}
            <div className="flex justify-between text-xs text-gray-400 dark:text-gray-500 mt-6">
                <span>{formatCurrencyByCode(minIDV, 'INR', true, 0)}</span>
                <span>{formatCurrencyByCode(maxIDV, 'INR', true, 0)}</span>
            </div>
        </div>
    )
}

export { IDVSlider }
