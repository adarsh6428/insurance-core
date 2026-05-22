import React from 'react'
import { Activity } from 'lucide-react'
import { Card, CardHeader, ActionCard } from '../ui/Card'
import { useTranslation } from '@/context/LanguageContext'

import { QuickAction } from '../../types/dashboard.types'

interface QuickActionsCardProps {
    actions: QuickAction[]
    /** Full width mode - renders actions in a grid */
    fullWidth?: boolean
}

export const QuickActionsCard: React.FC<QuickActionsCardProps> = React.memo(
    ({ actions, fullWidth = false }) => {
        const { t } = useTranslation()

        return (
            <Card variant="default" padding="lg">
                <CardHeader
                    title={t('dashboard.quickActions')}
                    icon={<Activity className="w-5 h-5" />}
                    iconBgColor="bg-linear-to-br from-primary-100 to-primary-50 dark:from-slate-700 dark:to-slate-800"
                    iconColor="text-primary-600 dark:text-primary-400"
                />
                <div
                    className={
                        fullWidth
                            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
                            : 'space-y-3'
                    }
                >
                    {actions.map((action, index) => (
                        <ActionCard
                            key={index}
                            title={action.title}
                            description={action.description}
                            icon={action.icon}
                            href={action.href}
                            accentColor={action.accentColor}
                        />
                    ))}
                </div>
            </Card>
        )
    }
)

QuickActionsCard.displayName = 'QuickActionsCard'
