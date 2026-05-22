/**
 * PremiumAdjustmentModal - Underwriter Loading/Discount Modal
 * Design: Refined luxury fintech aesthetic with mode-specific accents
 */
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { TrendingUp, TrendingDown, Percent, Banknote } from 'lucide-react'
import { Modal, Button, Input, Select, Textarea } from '@/components/ui'
import { getCurrentCurrencySymbol } from '@/constants/currency'

export interface PremiumAdjustmentModalProps {
    isOpen: boolean
    onClose: () => void
    adjustmentMode: 'loading' | 'discount'
    setAdjustmentMode: (mode: 'loading' | 'discount') => void
    loadingType: string
    setLoadingType: (type: string) => void
    loadingValue: string
    setLoadingValue: (value: string) => void
    loadingReason: string
    setLoadingReason: (reason: string) => void
    adjustmentTypeOptions: Array<{ value: string; label: string }>
    isSubmitting: boolean
    onApply: () => void
}

export const PremiumAdjustmentModal: React.FC<PremiumAdjustmentModalProps> = ({
    isOpen,
    onClose,
    adjustmentMode,
    setAdjustmentMode,
    loadingType,
    setLoadingType,
    loadingValue,
    setLoadingValue,
    loadingReason,
    setLoadingReason,
    adjustmentTypeOptions,
    isSubmitting,
    onApply,
}) => {
    const { t } = useTranslation()

    const isLoading = adjustmentMode === 'loading'
    const currencySymbol = getCurrentCurrencySymbol()

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t('underwriting.premiumAdjustment', 'Premium Adjustment')}
            size="md"
        >
            <div className="space-y-6">
                {/* Mode Toggle - Elegant Segmented Control */}
                <div className="relative">
                    <div
                        className={clsx(
                            'relative flex rounded-xl p-1.5 transition-colors duration-300',
                            'bg-linear-to-r',
                            isLoading
                                ? 'from-secondary-50 to-secondary-100 dark:from-slate-700 dark:to-slate-800'
                                : 'from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/30'
                        )}
                    >
                        {/* Sliding Indicator */}
                        <div
                            className={clsx(
                                'absolute top-1.5 bottom-1.5 w-[calc(50%-0.375rem)] rounded-lg transition-all duration-300 ease-out',
                                'shadow-lg',
                                isLoading
                                    ? 'left-1.5 bg-linear-to-br from-secondary-500 to-secondary-600 dark:from-secondary-600 dark:to-secondary-700'
                                    : 'left-[calc(50%+0.1875rem)] bg-linear-to-br from-emerald-500 to-teal-500 dark:from-emerald-600 dark:to-teal-600'
                            )}
                        />

                        {/* Loading Button */}
                        <button
                            type="button"
                            className={clsx(
                                'relative z-10 flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg',
                                'text-sm font-semibold transition-colors duration-300',
                                isLoading
                                    ? 'text-white'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                            )}
                            onClick={() => setAdjustmentMode('loading')}
                        >
                            <TrendingUp
                                className={clsx(
                                    'w-4 h-4 transition-transform duration-300',
                                    isLoading && 'scale-110'
                                )}
                            />
                            {t('underwriting.loading', 'Loading')}
                        </button>

                        {/* Discount Button */}
                        <button
                            type="button"
                            className={clsx(
                                'relative z-10 flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg',
                                'text-sm font-semibold transition-colors duration-300',
                                !isLoading
                                    ? 'text-white'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                            )}
                            onClick={() => setAdjustmentMode('discount')}
                        >
                            <TrendingDown
                                className={clsx(
                                    'w-4 h-4 transition-transform duration-300',
                                    !isLoading && 'scale-110'
                                )}
                            />
                            {t('underwriting.discount', 'Discount')}
                        </button>
                    </div>

                    {/* Mode Description */}
                    <p
                        className={clsx(
                            'mt-2 text-xs text-center transition-colors duration-300',
                            isLoading
                                ? 'text-secondary-600 dark:text-secondary-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                        )}
                    >
                        {isLoading
                            ? t(
                                  'underwriting.loadingDescription',
                                  'Increase premium by a percentage or fixed amount'
                              )
                            : t(
                                  'underwriting.discountDescription',
                                  'Reduce premium by a percentage or fixed amount'
                              )}
                    </p>
                </div>

                {/* Form Fields with Enhanced Styling */}
                <div
                    className={clsx(
                        'space-y-4 p-4 rounded-xl border transition-colors duration-300',
                        'bg-linear-to-br from-white to-slate-50 dark:from-slate-800 dark:to-slate-900',
                        isLoading
                            ? 'border-secondary-200-60 dark:border-slate-700'
                            : 'border-emerald-200/60 dark:border-emerald-800/40'
                    )}
                >
                    {/* Type Selection with Icon */}
                    <div className="relative">
                        <div
                            className={clsx(
                                'absolute left-3 top-[2.125rem] z-10 p-1.5 rounded-md transition-colors duration-300',
                                isLoading
                                    ? 'bg-secondary-100 dark:bg-slate-700 text-secondary-600 dark:text-secondary-400'
                                    : 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                            )}
                        >
                            {loadingType === 'PERCENTAGE' ? (
                                <Percent className="w-4 h-4" />
                            ) : (
                                <Banknote className="w-4 h-4" />
                            )}
                        </div>
                        <Select
                            label={t('underwriting.type', 'Type')}
                            options={adjustmentTypeOptions}
                            value={loadingType}
                            onChange={(value) =>
                                setLoadingType(value as string)
                            }
                            required
                            className="pl-12"
                        />
                    </div>

                    {/* Value Input with Dynamic Label */}
                    <div>
                        <Input
                            label={
                                loadingType === 'PERCENTAGE'
                                    ? t(
                                          'underwriting.percentageValue',
                                          '{{mode}} (%)',
                                          {
                                              mode: isLoading
                                                  ? t('underwriting.loading')
                                                  : t('underwriting.discount'),
                                          }
                                      )
                                    : t(
                                          'underwriting.amountValue',
                                          '{{mode}} Amount ({{symbol}})',
                                          {
                                              mode: isLoading
                                                  ? t('underwriting.loading')
                                                  : t('underwriting.discount'),
                                              symbol: currencySymbol,
                                          }
                                      )
                            }
                            type="number"
                            value={loadingValue}
                            onChange={(e) => setLoadingValue(e.target.value)}
                            placeholder={
                                loadingType === 'PERCENTAGE' ? '0' : '0.00'
                            }
                            min="0"
                            step={loadingType === 'PERCENTAGE' ? '0.1' : '0.01'}
                            required
                        />
                        {/* Value Preview */}
                        {loadingValue && (
                            <div
                                className={clsx(
                                    'mt-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-300',
                                    'animate-fade-in',
                                    isLoading
                                        ? 'bg-secondary-50 dark:bg-slate-700 text-secondary-700 dark:text-secondary-300'
                                        : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300'
                                )}
                            >
                                {isLoading ? '↑' : '↓'}{' '}
                                {loadingType === 'PERCENTAGE'
                                    ? t(
                                          'underwriting.previewPercentage',
                                          '{{value}}% will be {{action}}',
                                          {
                                              value: loadingValue,
                                              action: isLoading
                                                  ? t(
                                                        'underwriting.added',
                                                        'added'
                                                    )
                                                  : t(
                                                        'underwriting.deducted',
                                                        'deducted'
                                                    ),
                                          }
                                      )
                                    : t(
                                          'underwriting.previewAmount',
                                          '{{symbol}}{{value}} will be {{action}}',
                                          {
                                              symbol: currencySymbol,
                                              value: loadingValue,
                                              action: isLoading
                                                  ? t(
                                                        'underwriting.added',
                                                        'added'
                                                    )
                                                  : t(
                                                        'underwriting.deducted',
                                                        'deducted'
                                                    ),
                                          }
                                      )}
                            </div>
                        )}
                    </div>

                    {/* Reason Textarea */}
                    <Textarea
                        label={t('underwriting.reason', 'Reason')}
                        value={loadingReason}
                        onChange={(e) => setLoadingReason(e.target.value)}
                        placeholder={t(
                            'underwriting.reasonPlaceholder',
                            'Enter reason for adjustment (optional)'
                        )}
                        rows={3}
                    />
                </div>

                {/* Footer with Gradient Divider */}
                <div className="relative pt-4">
                    <div
                        className={clsx(
                            'absolute top-0 left-0 right-0 h-px transition-colors duration-300',
                            isLoading
                                ? 'bg-linear-to-r from-transparent via-secondary-300 to-transparent dark:via-secondary-700'
                                : 'bg-linear-to-r from-transparent via-emerald-300 to-transparent dark:via-emerald-700'
                        )}
                    />
                    <div className="flex gap-3 justify-end">
                        <Button
                            variant="outline"
                            onClick={onClose}
                            disabled={isSubmitting}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            onClick={onApply}
                            loading={isSubmitting}
                            disabled={isSubmitting || !loadingValue}
                            className={clsx(
                                'transition-all duration-300',
                                isLoading
                                    ? 'bg-linear-to-r! from-secondary-500! to-secondary-600! hover:from-secondary-600! hover:to-secondary-700!'
                                    : 'bg-linear-to-r! from-emerald-500! to-teal-500! hover:from-emerald-600! hover:to-teal-600!'
                            )}
                        >
                            {isLoading
                                ? t(
                                      'underwriting.applyLoading',
                                      'Apply Loading'
                                  )
                                : t(
                                      'underwriting.applyDiscount',
                                      'Apply Discount'
                                  )}
                        </Button>
                    </div>
                </div>
            </div>
        </Modal>
    )
}

export default PremiumAdjustmentModal
