/**
 * NCB Selector
 * No-Claim Bonus button group with claim history toggle
 */
import { Info } from 'lucide-react'
import React, { useCallback } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { Tooltip } from '@/components/ui/Tooltip'

import { MOTOR_NCB_RATES } from '../../constants/motor'
import type { IMotorNCBConfig } from '../../types/motor.types'

interface INCBSelectorProps {
    ncbConfig: IMotorNCBConfig
    onChange: (config: Partial<IMotorNCBConfig>) => void
}

const NCBSelector: React.FC<INCBSelectorProps> = ({ ncbConfig, onChange }) => {
    const { t } = useTranslation()
    const { ncbRate, hasClaimedLastYear } = ncbConfig

    const handleRateSelect = useCallback(
        (rate: number) => {
            if (!hasClaimedLastYear) {
                onChange({ ncbRate: rate })
            }
        },
        [hasClaimedLastYear, onChange]
    )

    const handleClaimToggle = useCallback(
        (claimed: boolean) => {
            onChange({
                hasClaimedLastYear: claimed,
                ncbRate: claimed ? 0 : ncbRate,
            })
        },
        [ncbRate, onChange]
    )

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-1.5">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t('motor.ncb.title', 'No Claim Bonus (NCB)')}
                </p>
                <Tooltip
                    content={t(
                        'motor.ncb.tooltip',
                        'NCB is a discount for not making a claim in the previous policy year. It increases each claim-free year.'
                    )}
                    position="top"
                >
                    <Info className="w-4 h-4 text-gray-400 cursor-help" />
                </Tooltip>
            </div>

            {/* Rate buttons */}
            <div className="flex flex-wrap gap-2">
                {MOTOR_NCB_RATES.map((rate) => (
                    <button
                        key={rate}
                        type="button"
                        onClick={() => handleRateSelect(rate)}
                        disabled={hasClaimedLastYear}
                        className={`
                            px-4 py-2 rounded-lg text-sm font-semibold border-2 transition-all
                            ${hasClaimedLastYear ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}
                            ${
                                ncbRate === rate && !hasClaimedLastYear
                                    ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300 dark:border-primary-400'
                                    : 'border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:border-primary-300 dark:hover:border-primary-600'
                            }
                        `}
                    >
                        {rate}%
                    </button>
                ))}
            </div>

            {/* Claim history toggle */}
            <div
                className="flex items-center gap-3 p-3 bg-amber-50 dark:bg-amber-900/10
                             border border-amber-200 dark:border-amber-800 rounded-lg"
            >
                <input
                    id="claimedLastYear"
                    type="checkbox"
                    checked={hasClaimedLastYear}
                    onChange={(e) => handleClaimToggle(e.target.checked)}
                    className="w-4 h-4 rounded border-gray-300 text-primary-600
                               focus:ring-primary-500 cursor-pointer"
                />
                <label
                    htmlFor="claimedLastYear"
                    className="text-sm text-amber-800 dark:text-amber-300 cursor-pointer select-none"
                >
                    {t(
                        'motor.ncb.claimedLastYear',
                        'I made a claim in the last policy year'
                    )}
                </label>
            </div>

            {hasClaimedLastYear && (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                    {t(
                        'motor.ncb.claimedWarning',
                        'NCB is reset to 0% when a claim has been made. You can regain NCB in the next claim-free year.'
                    )}
                </p>
            )}
        </div>
    )
}

export { NCBSelector }
