/**
 * Quote Share Drawer
 * WhatsApp / Email share with copyable link and QR code placeholder
 */
import { Clock, Copy, Link, Mail } from 'lucide-react'
import React, { useCallback, useEffect, useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { SlidePanel } from '@/components/ui/SlidePanel'

import { motorWorkflowService } from '../../services/motorWorkflowService'
import { MOTOR_QUOTE_SHARE_EXPIRY_HOURS } from '../../constants/motor'
import type { IMotorQuoteShareToken } from '../../types/motor.types'

interface IQuoteShareDrawerProps {
    isOpen: boolean
    onClose: () => void
    quotationId: string
}

const QuoteShareDrawer: React.FC<IQuoteShareDrawerProps> = ({
    isOpen,
    onClose,
    quotationId,
}) => {
    const { t } = useTranslation()
    const [token, setToken] = useState<IMotorQuoteShareToken | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [copied, setCopied] = useState(false)

    // Reset token when quotation changes so a fresh one is fetched on next open
    useEffect(() => {
        setToken(null)
    }, [quotationId])

    useEffect(() => {
        if (isOpen && quotationId && !token) {
            setIsLoading(true)
            motorWorkflowService
                .generateShareToken({
                    quotationid: quotationId,
                    expiryHours: MOTOR_QUOTE_SHARE_EXPIRY_HOURS,
                })
                .then((result) => setToken(result as IMotorQuoteShareToken))
                .finally(() => setIsLoading(false))
        }
    }, [isOpen, quotationId, token])

    const handleCopy = useCallback(() => {
        if (token?.shareUrl) {
            navigator.clipboard.writeText(token.shareUrl)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        }
    }, [token])

    const handleWhatsApp = useCallback(() => {
        if (token?.shareUrl) {
            const message = encodeURIComponent(
                `Your motor insurance quote is ready. View and proceed here: ${token.shareUrl}`
            )
            window.open(`https://wa.me/?text=${message}`, '_blank')
        }
    }, [token])

    const handleEmail = useCallback(() => {
        if (token?.shareUrl) {
            window.open(
                `mailto:?subject=Your Motor Insurance Quote&body=View your quote: ${token.shareUrl}`,
                '_blank'
            )
        }
    }, [token])

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={t('motor.share.title', 'Share Quote')}
            position="right"
            size="md"
            showBackdrop
            closeOnBackdropClick
        >
            <div className="p-6 space-y-6">
                {isLoading ? (
                    <div className="animate-pulse space-y-4">
                        <div className="h-10 bg-gray-200 dark:bg-slate-700 rounded-lg" />
                        <div className="h-40 bg-gray-200 dark:bg-slate-700 rounded-lg" />
                    </div>
                ) : (
                    <>
                        {/* Link */}
                        {token && (
                            <div>
                                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    {t('motor.share.shareLink', 'Share Link')}
                                </p>
                                <div className="flex gap-2">
                                    <div
                                        className="flex-1 px-3 py-2 rounded-lg
                                                         border border-gray-300 dark:border-slate-600
                                                         bg-gray-50 dark:bg-slate-900
                                                         text-sm text-gray-600 dark:text-gray-400
                                                         truncate font-mono text-xs"
                                    >
                                        {token.shareUrl}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleCopy}
                                        className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors
                                                        ${
                                                            copied
                                                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                                                : 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-600'
                                                        }`}
                                    >
                                        {copied ? (
                                            t('motor.share.copied', 'Copied!')
                                        ) : (
                                            <Copy className="w-4 h-4" />
                                        )}
                                    </button>
                                </div>

                                {/* Expiry */}
                                <div className="flex items-center gap-1.5 mt-2 text-xs text-gray-400 dark:text-gray-500">
                                    <Clock className="w-3.5 h-3.5" />
                                    {t(
                                        'motor.share.expires',
                                        `Link expires in ${MOTOR_QUOTE_SHARE_EXPIRY_HOURS} hours`
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Share buttons */}
                        <div className="space-y-3">
                            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                {t('motor.share.via', 'Share via')}
                            </p>

                            {/* WhatsApp */}
                            <button
                                type="button"
                                onClick={handleWhatsApp}
                                className="w-full flex items-center gap-3 p-4 rounded-xl
                                               border border-gray-200 dark:border-slate-700
                                               bg-white dark:bg-slate-800
                                               hover:bg-green-50 dark:hover:bg-green-900/10
                                               hover:border-green-300 dark:hover:border-green-700
                                               transition-colors"
                            >
                                {/* WhatsApp icon */}
                                <div className="w-9 h-9 rounded-full bg-green-500 flex items-center justify-center shrink-0">
                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="white"
                                        className="w-5 h-5"
                                    >
                                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
                                        <path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.998-1.43A9.946 9.946 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18a7.946 7.946 0 01-4.05-1.108l-.29-.172-3.006.859.872-2.94-.19-.302A7.95 7.95 0 014 12c0-4.411 3.589-8 8-8s8 3.589 8 8-3.589 8-8 8z" />
                                    </svg>
                                </div>
                                <span className="font-medium text-sm text-gray-900 dark:text-gray-100">
                                    {t(
                                        'motor.share.whatsapp',
                                        'Share on WhatsApp'
                                    )}
                                </span>
                            </button>

                            {/* Email */}
                            <button
                                type="button"
                                onClick={handleEmail}
                                className="w-full flex items-center gap-3 p-4 rounded-xl
                                               border border-gray-200 dark:border-slate-700
                                               bg-white dark:bg-slate-800
                                               hover:bg-blue-50 dark:hover:bg-blue-900/10
                                               hover:border-blue-300 dark:hover:border-blue-700
                                               transition-colors"
                            >
                                <div className="w-9 h-9 rounded-full bg-blue-500 flex items-center justify-center shrink-0">
                                    <Mail className="w-5 h-5 text-white" />
                                </div>
                                <span className="font-medium text-sm text-gray-900 dark:text-gray-100">
                                    {t('motor.share.email', 'Send via Email')}
                                </span>
                            </button>
                        </div>

                        {/* QR Code placeholder */}
                        <div
                            className="flex flex-col items-center p-6
                                             border border-dashed border-gray-300 dark:border-slate-600 rounded-xl"
                        >
                            <Link className="w-8 h-8 text-gray-300 dark:text-slate-600 mb-2" />
                            <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
                                {t(
                                    'motor.share.qrPlaceholder',
                                    'QR code for mobile scan'
                                )}
                            </p>
                        </div>
                    </>
                )}
            </div>
        </SlidePanel>
    )
}

export { QuoteShareDrawer }
