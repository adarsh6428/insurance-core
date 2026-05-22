import React from 'react'
import { Link } from 'react-router-dom'
import { Plus, Sparkles } from 'lucide-react'
import { Button } from '../ui/Button'
import { useTranslation } from '@/context/LanguageContext'

interface DashboardWelcomeHeaderProps {
    userName?: string
    isUW: boolean
}

export const DashboardWelcomeHeader: React.FC<DashboardWelcomeHeaderProps> =
    React.memo(({ userName, isUW }) => {
        const { t } = useTranslation()

        return (
            <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-primary-800 via-primary-700 to-primary-900 dark:from-primary-900 dark:via-primary-800 dark:to-primary-950 p-6 md:p-8">
                {/* Decorative geometric circles */}
                <div className="absolute inset-0 opacity-10 pointer-events-none">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full -translate-y-1/2 translate-x-1/2" />
                    <div className="absolute bottom-0 left-0 w-48 h-48 bg-white rounded-full translate-y-1/2 -translate-x-1/2" />
                </div>

                <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-lg shadow-white/10">
                                <Sparkles className="w-5 h-5 text-white" />
                            </div>
                            <span className="text-primary-200 text-sm font-medium">
                                {new Date().toLocaleDateString('en-US', {
                                    weekday: 'long',
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric',
                                })}
                            </span>
                        </div>
                        <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight font-display">
                            {t('dashboard.welcomeBackName', {
                                name: userName?.split(' ')[0],
                            })}
                        </h1>
                        <p className="text-primary-100-80 mt-2 text-base md:text-lg max-w-lg">
                            {isUW
                                ? t('dashboard.underwirtingQueueToday')
                                : t('dashboard.applicationsToday')}
                        </p>
                    </div>

                    {!isUW && (
                        <Link to="/product/products">
                            <Button
                                variant="premium"
                                size="lg"
                                icon={<Plus className="w-5 h-5" />}
                            >
                                {t('dashboard.newApplication')}
                            </Button>
                        </Link>
                    )}
                </div>
            </div>
        )
    })

DashboardWelcomeHeader.displayName = 'DashboardWelcomeHeader'
