/**
 * Coverage Type Picker
 * Larger, descriptive cards with colored left border accent.
 * Dynamic from POLICYTYPE keyword values (PACKAGE/BUNDLED/LIABILITY/SAOD).
 */
import { CheckCircle, Shield, ShieldCheck, ShieldOff } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'

import type {
    MotorCoverageType,
    IMotorCoverageOption,
} from '../../types/motor.types'

const getCoverageIcon = (
    code: string,
    className?: string
): React.ReactElement => {
    if (code === 'PACKAGE' || code === 'BUNDLED')
        return <ShieldCheck className={className} />
    if (code === 'LIABILITY') return <Shield className={className} />
    if (code === 'SAOD') return <ShieldOff className={className} />
    return <Shield className={className} />
}

const getBorderColor = (code: string): string => {
    if (code === 'PACKAGE') return 'border-l-green-500'
    if (code === 'BUNDLED') return 'border-l-blue-500'
    if (code === 'LIABILITY') return 'border-l-amber-500'
    if (code === 'SAOD') return 'border-l-gray-400'
    return 'border-l-primary-500'
}

const getCoverageDescription = (code: string): string => {
    if (code === 'PACKAGE') return 'Complete OD + TP + PA protection'
    if (code === 'BUNDLED') return 'Multi-year OD + 5yr TP bundled'
    if (code === 'LIABILITY') return 'Third party liability only'
    if (code === 'SAOD') return 'Stand-alone own damage cover'
    return ''
}

interface ICoverageTypePickerProps {
    selected: MotorCoverageType | null
    onChange: (coverageType: MotorCoverageType) => void
    options: IMotorCoverageOption[]
    isLoading?: boolean
}

const CoverageTypePicker: React.FC<ICoverageTypePickerProps> = ({
    selected,
    onChange,
    options,
    isLoading,
}) => {
    const { t } = useTranslation()

    return (
        <div>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                {t('motor.vehicle.selectCoverage', 'Select Coverage Type')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {isLoading && !options.length
                    ? Array.from({ length: 3 }).map((_, i) => (
                          <div
                              key={i}
                              className="animate-pulse min-h-28 p-4 rounded-xl border border-l-4 border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 space-y-3"
                          >
                              <div className="w-8 h-8 rounded bg-gray-200 dark:bg-slate-700" />
                              <div className="w-28 h-4 rounded bg-gray-200 dark:bg-slate-700" />
                              <div className="w-full h-3 rounded bg-gray-200 dark:bg-slate-700" />
                          </div>
                      ))
                    : options.map((option) => {
                          const isSelected = selected === option.coverageType
                          const borderColor = getBorderColor(
                              option.coverageType
                          )
                          const description =
                              option.description ||
                              getCoverageDescription(option.coverageType)

                          return (
                              <button
                                  key={option.coverageType}
                                  type="button"
                                  onClick={() => onChange(option.coverageType)}
                                  className={`
                                    relative text-left min-h-28 p-4 rounded-xl border border-l-4 transition-all
                                    ${borderColor}
                                    ${
                                        isSelected
                                            ? 'border-primary-300 dark:border-primary-600 bg-primary-50 dark:bg-primary-900/15 shadow-sm'
                                            : 'border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-gray-300 dark:hover:border-slate-600'
                                    }
                                  `}
                              >
                                  {/* Most Popular badge */}
                                  {option.isPopular && (
                                      <span className="absolute -top-2 right-4 px-2 py-0.5 bg-green-500 text-white text-xs font-bold rounded-full">
                                          {t(
                                              'motor.coverage.popular',
                                              'Most Popular'
                                          )}
                                      </span>
                                  )}

                                  {/* Check icon when selected */}
                                  {isSelected && (
                                      <CheckCircle className="absolute top-3 right-3 w-5 h-5 text-primary-500 dark:text-primary-400" />
                                  )}

                                  {/* Icon */}
                                  {getCoverageIcon(
                                      option.coverageType,
                                      `w-8 h-8 mb-2 ${isSelected ? 'text-primary-600 dark:text-primary-400' : 'text-gray-400 dark:text-gray-500'}`
                                  )}

                                  <h3
                                      className={`font-semibold text-sm mb-1 ${
                                          isSelected
                                              ? 'text-primary-700 dark:text-primary-300'
                                              : 'text-gray-900 dark:text-gray-100'
                                      }`}
                                  >
                                      {option.displayName}
                                  </h3>

                                  {description && (
                                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                                          {description}
                                      </p>
                                  )}

                                  {(option.highlights ?? []).length > 0 && (
                                      <ul className="space-y-0.5">
                                          {(option.highlights ?? [])
                                              .slice(0, 3)
                                              .map((highlight) => (
                                                  <li
                                                      key={highlight}
                                                      className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400"
                                                  >
                                                      <div className="w-1 h-1 rounded-full bg-gray-400 dark:bg-gray-500 shrink-0" />
                                                      {highlight}
                                                  </li>
                                              ))}
                                      </ul>
                                  )}
                              </button>
                          )
                      })}
            </div>
        </div>
    )
}

export { CoverageTypePicker }
