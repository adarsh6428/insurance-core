/**
 * Settings Page - Main settings container with tab navigation
 *
 * Architecture:
 * - /Settings/index.tsx - Main component (this file)
 * - /Settings/tabs/ - Individual tab components
 * - /Settings/config/ - Configuration options (patterns, loaders)
 * - /Settings/components/ - Shared components (LoaderPreview, sections)
 */
import React, { useState } from 'react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import {
    Palette,
    User,
    Bell,
    Shield,
    Database,
    Globe,
    Accessibility,
    FlaskConical,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import {
    DisplayTab,
    PreferencesTab,
    AccessibilityTab,
    DataTab,
    ProfileTab,
    NotificationsTab,
    SecurityTab,
    DemoTab,
} from './tabs'

type TabId =
    | 'display'
    | 'preferences'
    | 'accessibility'
    | 'profile'
    | 'notifications'
    | 'security'
    | 'data'
    | 'demo'

interface Tab {
    id: TabId
    label: string
    icon: React.ReactNode
}

const Settings: React.FC = () => {
    const { t } = useTranslation()
    const [activeTab, setActiveTab] = useState<TabId>('display')

    const tabs: Tab[] = [
        {
            id: 'display',
            label: t('settings.display', 'Display'),
            icon: <Palette className="w-4 h-4" />,
        },
        {
            id: 'preferences',
            label: t('settings.preferences', 'Preferences'),
            icon: <Globe className="w-4 h-4" />,
        },
        {
            id: 'accessibility',
            label: t('settings.accessibility', 'Accessibility'),
            icon: <Accessibility className="w-4 h-4" />,
        },
        {
            id: 'profile',
            label: t('settings.profile'),
            icon: <User className="w-4 h-4" />,
        },
        {
            id: 'notifications',
            label: t('settings.notifications'),
            icon: <Bell className="w-4 h-4" />,
        },
        {
            id: 'security',
            label: t('settings.security'),
            icon: <Shield className="w-4 h-4" />,
        },
        {
            id: 'data',
            label: t('settings.dataCache', 'Data & Cache'),
            icon: <Database className="w-4 h-4" />,
        },
        {
            id: 'demo',
            label: t('settings.demoMode', 'Demo Mode'),
            icon: <FlaskConical className="w-4 h-4" />,
        },
    ]

    const renderTabContent = () => {
        switch (activeTab) {
            case 'display':
                return <DisplayTab />
            case 'preferences':
                return <PreferencesTab />
            case 'accessibility':
                return <AccessibilityTab />
            case 'profile':
                return <ProfileTab />
            case 'notifications':
                return <NotificationsTab />
            case 'security':
                return <SecurityTab />
            case 'data':
                return <DataTab />
            case 'demo':
                return <DemoTab />
            default:
                return <DisplayTab />
        }
    }

    return (
        <div className="animate-fade-in max-w-4xl mx-auto">
            {/* Header */}
            <header className="mb-8">
                <h1 className="text-2xl md:text-3xl font-bold text-primary-900 dark:text-primary-100 font-display">
                    {t('settings.title')}
                </h1>
                <p className="text-slate-500 dark:text-slate-400 mt-1">
                    {t('settings.subtitle')}
                </p>
            </header>

            {/* Tabs + Content */}
            <div className="flex flex-col md:flex-row gap-6">
                {/* Tab Navigation */}
                <nav className="md:w-56 shrink-0">
                    <Card variant="default" padding="sm">
                        <div className="space-y-1">
                            {tabs.map((tab) => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={clsx(
                                        'w-full flex items-center gap-3 px-4 py-3 rounded-xl',
                                        'text-sm font-medium transition-all duration-200',
                                        activeTab === tab.id
                                            ? 'bg-primary-100 dark:bg-slate-700 text-primary-700 dark:text-primary-300'
                                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-800 dark:hover:text-slate-200'
                                    )}
                                >
                                    {tab.icon}
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </Card>
                </nav>

                {/* Tab Content */}
                <main className="flex-1">
                    <Card variant="default" padding="lg">
                        {renderTabContent()}
                    </Card>
                </main>
            </div>
        </div>
    )
}

export default Settings
