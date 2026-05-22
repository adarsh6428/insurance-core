/**
 * GTLMemberUpload -- Route page for standalone smart member upload.
 *
 * Gets groupId/quotationId from URL params, wraps with ProductConfigProvider,
 * renders MemberUploadWizard.
 *
 * Route: /product/gtl/member-upload/:id
 * :id = encrypted quotation group ID (same pattern as other GTL routes)
 */
import { ArrowLeft } from 'lucide-react'
import React, { useCallback } from 'react'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'

import { IconButton } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { useTranslation } from '@/context/LanguageContext'
import { ProductConfigProvider } from '@/context/ProductConfigContext'

import { MemberUploadWizard } from './components/MemberUploadWizard'

export const GTLMemberUpload: React.FC = () => {
    const { id } = useParams<{ id: string }>()
    const [searchParams] = useSearchParams()
    const navigate = useNavigate()
    const { t } = useTranslation()

    const groupId = id || ''
    const quotationId = searchParams.get('quotationId') || undefined

    const handleClose = useCallback(() => {
        navigate(-1)
    }, [navigate])

    if (!groupId) {
        return (
            <div className="p-8 text-center text-gray-500">
                {t(
                    'gtl.memberUpload.noGroupId',
                    'No quotation group ID provided.'
                )}
            </div>
        )
    }

    return (
        <ErrorBoundary label="GTL Member Upload">
            <ProductConfigProvider>
                <div className="max-w-5xl mx-auto py-6 px-4">
                    {/* Header */}
                    <div className="flex items-center gap-3 mb-6">
                        <IconButton
                            icon={<ArrowLeft />}
                            variant="ghost"
                            size="sm"
                            onClick={handleClose}
                            className="text-gray-500! hover:text-gray-700! dark:hover:text-gray-300! hover:bg-gray-100! dark:hover:bg-gray-800!"
                            aria-label="Go back"
                        />
                        <div>
                            <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                                {t(
                                    'gtl.memberUpload.title',
                                    'Smart Member Data Upload'
                                )}
                            </h1>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                                {t(
                                    'gtl.memberUpload.subtitle',
                                    'Upload member data from any Excel format with auto-detection'
                                )}
                            </p>
                        </div>
                    </div>

                    {/* Wizard */}
                    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                        <MemberUploadWizard
                            groupId={groupId}
                            quotationId={quotationId}
                            onClose={handleClose}
                        />
                    </div>
                </div>
            </ProductConfigProvider>
        </ErrorBoundary>
    )
}
