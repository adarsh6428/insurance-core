import { ChevronRight, Table2, FileText } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Badge } from '@/components/ui/Badge'
import type { BrowseStepIndicatorProps } from '@/modules/config/types/RateTable/BrowseTemplatePanel.types'
import { Button } from '@/components/ui'

export default function BrowseStepIndicator({
    step,
    onBack,
}: BrowseStepIndicatorProps) {
    const { t } = useTranslation()

    const isStep2Active = step === 'select-template'

    return (
        <div className="flex items-center gap-2 px-1 pb-4 border-b border-slate-200 dark:border-slate-700">
            {/* Step 1: Choose Rate Table */}
            {isStep2Active ? (
                <Button
                    variant="ghost"
                    onClick={onBack}
                    className="transition-transform hover:scale-105"
                >
                    <Badge
                        variant="default"
                        size="sm"
                        icon={<Table2 />}
                        className="cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                        {t(
                            'config.rateTables.browse.chooseRateTable',
                            'Choose Rate Table'
                        )}
                    </Badge>
                </Button>
            ) : (
                <Badge variant="primary" size="sm" icon={<Table2 />}>
                    {t(
                        'config.rateTables.browse.chooseRateTable',
                        'Choose Rate Table'
                    )}
                </Badge>
            )}

            <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />

            {/* Step 2: Select Template */}
            <Badge
                variant={isStep2Active ? 'primary' : 'default'}
                size="sm"
                icon={<FileText />}
                className={!isStep2Active ? 'opacity-50' : ''}
            >
                {t(
                    'config.rateTables.browse.selectTemplate',
                    'Select Template'
                )}
            </Badge>
        </div>
    )
}
