import {
    AlertTriangle,
    FileText,
    Info,
    Loader,
    Palette,
    Plus,
} from 'lucide-react'
import React, { useMemo, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { Tabs, TabPanel } from '@/components/ui/Tabs'

import {
    ThemesSection,
    ErrorsSection,
    LoadersSection,
    BannersSection,
} from '../../components/Template/Content'
import { useContentDetail } from '../../hooks/Template/useContentDetail'

// ─── Tab Icon Map ────────────────────────────────────────────────────────────

const TAB_ICONS: Record<string, React.ReactNode> = {
    themes: <Palette className="w-4 h-4" />,
    errors: <AlertTriangle className="w-4 h-4" />,
    loaders: <Loader className="w-4 h-4" />,
    'informative-banners': <Info className="w-4 h-4" />,
}

// ─── Component ────────────────────────────────────────────────────────────────

export const ContentDetailPage: React.FC = () => {
    const {
        t,
        templateId,
        companycode,
        templateName,
        // Tabs
        tabs,
        activeTab,
        setActiveTab,
    } = useContentDetail()

    const [isAddLoaderOpen, setIsAddLoaderOpen] = useState(false)
    const [isAddBannerOpen, setIsAddBannerOpen] = useState(false)
    const isLoadersTab = activeTab === 'loaders'
    const isBannersTab = activeTab === 'informative-banners'

    const tabsWithIcons = useMemo(
        () =>
            tabs.map((tab) => ({
                ...tab,
                icon: TAB_ICONS[tab.id],
            })),
        [tabs]
    )

    return (
        <div className="space-y-4">
            {/* Header */}
            <ListingHeader
                title={templateName}
                subtitle={t('config.template.tab.cont', 'Content')}
                icon={FileText}
                hiddenControls={['search', 'filter']}
            />

            {/* Tabs + Actions */}
            <div className="flex items-center justify-between gap-4">
                <Tabs
                    tabs={tabsWithIcons}
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    variant="boxed"
                    size="sm"
                />

                {isLoadersTab ? (
                    <Button
                        variant="primary"
                        size="sm"
                        icon={<Plus className="w-4 h-4" />}
                        onClick={() => setIsAddLoaderOpen(true)}
                        className="shrink-0"
                    >
                        {t(
                            'config.template.content.loaders.addNew',
                            'Add New Loader'
                        )}
                    </Button>
                ) : isBannersTab ? (
                    <Button
                        variant="primary"
                        size="sm"
                        icon={<Plus className="w-4 h-4" />}
                        onClick={() => setIsAddBannerOpen(true)}
                        className="shrink-0"
                    >
                        {t(
                            'config.template.content.banners.addNew',
                            'Add New Banner'
                        )}
                    </Button>
                ) : null}
            </div>

            {/* Tab Panels */}
            <TabPanel tabId="themes" activeTab={activeTab}>
                <ThemesSection
                    templateId={templateId}
                    companycode={companycode}
                />
            </TabPanel>

            <TabPanel tabId="errors" activeTab={activeTab}>
                <ErrorsSection
                    templateId={templateId}
                    companycode={companycode}
                />
            </TabPanel>

            <TabPanel tabId="loaders" activeTab={activeTab}>
                <LoadersSection
                    templateId={templateId}
                    companycode={companycode}
                    isAddModalOpen={isAddLoaderOpen}
                    onCloseAddModal={() => setIsAddLoaderOpen(false)}
                />
            </TabPanel>

            <TabPanel tabId="informative-banners" activeTab={activeTab}>
                <BannersSection
                    templateId={templateId}
                    companycode={companycode}
                    isAddModalOpen={isAddBannerOpen}
                    onCloseAddModal={() => setIsAddBannerOpen(false)}
                />
            </TabPanel>
        </div>
    )
}
