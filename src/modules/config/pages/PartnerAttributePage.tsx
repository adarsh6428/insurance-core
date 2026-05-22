/**
 * Partner Details Page — Thin shell with tabs.
 * Partner Info tab renders <PartnerBasicInfoContent /> (4 inputs).
 * Backup of the full stepper code is in components/PartnerConfig/PartnerInfoContent.tsx
 */

import { useState, useMemo, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, UserCircle, LayoutGrid, KeyRound, Link } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader, IconButton, Tabs, CopyButton } from '@/components/ui'
import overridable from '@/lib/overridable'
import { usePartnerAttributes, usePartnerList } from '../hooks/usePartnerConfig'
import { PartnerBasicInfoContent } from '../components/PartnerConfig'
import { SourceConfig } from './Source/SourceConfig'

// static part of partner URl
const PARTNER_BASE_URL = 'https://devlin.nvest.in:567/login?pakey='

// ============================================================================
// Main Page Component
// ============================================================================

export const PartnerAttributePage = overridable(
    'PartnerAttributePage',
    function PartnerAttributePageBase() {
        const { partnerId } = useParams<{ partnerId: string }>()
        const navigate = useNavigate()
        const { t } = useTranslation()

        // Fetch partner data from list
        const { data: partners } = usePartnerList()
        const partner = useMemo(
            () => partners?.find((p) => p.partnerid === partnerId),
            [partners, partnerId]
        )
        const partnerName = partner?.partnername || ''
        const partnerKey = partner?.partnerkey || ''
        const partnerAccessUrl = partnerKey
            ? `${PARTNER_BASE_URL}${partnerKey}`
            : ''

        const { isLoading } = usePartnerAttributes(partnerId || '', !!partnerId)

        const [activeMainTab, setActiveMainTab] = useState<
            'partner-info' | 'template-mapping'
        >('partner-info')

        const handleBack = useCallback(() => {
            navigate('/config/partner-config')
        }, [navigate])

        const handlePartnerInfoSubmitSuccess = useCallback(() => {
            setActiveMainTab('template-mapping')
        }, [])

        // ========================================================================
        // Render
        // ========================================================================

        if (!partnerId) {
            navigate('/config/partner-config')
            return null
        }

        return (
            <div className="space-y-4">
                {/* Page Header */}
                <div className="flex items-start gap-4">
                    <IconButton
                        icon={<ArrowLeft className="w-5 h-5" />}
                        onClick={handleBack}
                        aria-label="Back"
                        variant="ghost"
                    />
                    <div className="flex-1 min-w-0">
                        <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
                            {t(
                                'config.partner.attributesTitle',
                                'Partner Details'
                            )}
                        </h1>

                        {/* Partner Name | Access Key | Access URL — single horizontal row */}
                        <div className="flex flex-wrap items-center gap-y-2 divide-x divide-slate-200 dark:divide-slate-700">
                            {/* Partner Name */}
                            {partnerName && (
                                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 pr-6">
                                    {partnerName}
                                </span>
                            )}

                            {/* Partner Access Key */}
                            {partnerKey && (
                                <div className="flex items-center gap-2 px-6">
                                    <KeyRound className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                                    <span className="text-sm font-bold font-mono text-slate-700 dark:text-slate-200">
                                        {partnerKey}
                                    </span>
                                </div>
                            )}

                            {/* Partner Access URL */}
                            {partnerKey && (
                                <div className="flex items-center gap-2 pl-6 min-w-0">
                                    <Link className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                                    <a
                                        href={partnerAccessUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-xs font-mono text-primary-600 dark:text-primary-400 hover:underline truncate max-w-xs sm:max-w-md"
                                        title={partnerAccessUrl}
                                    >
                                        {partnerAccessUrl}
                                    </a>
                                    <CopyButton
                                        text={partnerAccessUrl}
                                        size="sm"
                                        title="Copy URL"
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Main Tabs */}
                <div className=" ">
                    <Tabs
                        tabs={[
                            {
                                id: 'partner-info',
                                label: t(
                                    'config.partner.tabs.partnerInfo',
                                    'Partner Info'
                                ),
                                icon: <UserCircle className="w-4 h-4" />,
                            },
                            {
                                id: 'template-mapping',
                                label: t(
                                    'config.partner.tabs.templateMapping',
                                    'Template Mapping'
                                ),
                                icon: <LayoutGrid className="w-4 h-4" />,
                            },
                        ]}
                        activeTab={activeMainTab}
                        onChange={(id) =>
                            setActiveMainTab(
                                id as 'partner-info' | 'template-mapping'
                            )
                        }
                        variant="boxed"
                        size="sm"
                    />
                </div>

                {/* Tab Content */}
                {isLoading ? (
                    <SectionLoader />
                ) : activeMainTab === 'partner-info' ? (
                    <PartnerBasicInfoContent
                        partnerId={partnerId}
                        onSubmitSuccess={handlePartnerInfoSubmitSuccess}
                    />
                ) : (
                    <SourceConfig partnerKey={partnerKey} />
                )}
            </div>
        )
    }
)

export default PartnerAttributePage
