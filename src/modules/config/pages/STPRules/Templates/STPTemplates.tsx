import { FileCode } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { STPRulesGroupsSets } from '../RulesGroupsSets/STPRulesGroupsSets'

export function STPTemplates() {
    const { t } = useTranslation()

    return (
        <STPRulesGroupsSets
            title={t('config.stp.templates', 'Templates')}
            subtitle={t(
                'config.stp.templatesDesc',
                'Configure STP rule templates'
            )}
            icon={FileCode}
            basePath="/config/stp-rules/templates"
        />
    )
}
