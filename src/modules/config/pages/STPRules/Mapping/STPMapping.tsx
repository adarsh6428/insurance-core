import { Map } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { STPRulesGroupsSets } from '../RulesGroupsSets/STPRulesGroupsSets'

export function STPMapping() {
    const { t } = useTranslation()

    return (
        <STPRulesGroupsSets
            title={t('config.stp.mapping', 'Mapping')}
            subtitle={t(
                'config.stp.mappingDesc',
                'Configure STP rule mappings'
            )}
            icon={Map}
            basePath="/config/stp-rules/mapping"
        />
    )
}
