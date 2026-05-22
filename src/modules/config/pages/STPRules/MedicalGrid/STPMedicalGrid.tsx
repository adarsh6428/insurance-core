import { Grid3X3 } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { STPRulesGroupsSets } from '../RulesGroupsSets/STPRulesGroupsSets'

export function STPMedicalGrid() {
    const { t } = useTranslation()

    return (
        <STPRulesGroupsSets
            title={t('config.stp.medicalGrid', 'Medical Grid')}
            subtitle={t(
                'config.stp.medicalGridDesc',
                'Configure medical grid rules'
            )}
            icon={Grid3X3}
            basePath="/config/stp-rules/medical-grid"
        />
    )
}
