import { Zap } from 'lucide-react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ListingHeader } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import type { ConfigSectionProps } from '../../types/LobSetup/ui.types'
import { ConfigSection } from '../LobSetup/BaseSetup'

export function StpSetup() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { id } = useParams()
    const [searchParams] = useSearchParams()
    const parentLobId = searchParams.get('lob')

    const lobOrSublob = parentLobId || id || ''

    const handleNavigation = (target: string) => {
        navigate(target)
    }

    const stpConfigData: ConfigSectionProps[] = [
        {
            title: t('config.stpSetup.title', 'STP SETUP'),
            icon: Zap,
            items: [
                {
                    label: t(
                        'config.stpSetup.stpRuleStandard',
                        'STP Rule Standard'
                    ),
                    icon: Zap,
                    actions: [
                        {
                            label: t(
                                'config.stpSetup.stpRuleStandard',
                                'STP Rule Standard'
                            ),
                            onClick: () =>
                                handleNavigation(
                                    '/config/validation-rules?mode=stp'
                                ),
                        },
                    ],
                },
                {
                    label: t(
                        'config.stpSetup.medicalGridStandard',
                        'Medical Grid Standard'
                    ),
                    icon: Zap,
                    actions: [
                        {
                            label: t(
                                'config.stpSetup.medicalGridStandard',
                                'Medical Grid Standard'
                            ),
                            onClick: () =>
                                handleNavigation(
                                    `/config/stp-rules/medical-grid/${lobOrSublob}`
                                ),
                        },
                    ],
                },
            ],
        },
    ]

    const pageTitle = `${
        parentLobId ? parentLobId.toUpperCase() : id?.toUpperCase() || 'DOMAIN'
    } — ${t('config.stpSetup.title', 'STP SETUP')}`

    const pageSubtitle = t(
        'config.stpSetup.subtitle',
        'Configure STP rules and medical grid standards for domain {{id}}.',
        { id: (parentLobId || id || '').toUpperCase() }
    )

    return (
        <div className="px-1 sm:px-1 lg:px-0 py-0 space-y-3">
            <ListingHeader
                title={pageTitle}
                subtitle={pageSubtitle}
                icon={Zap}
                hiddenControls={['search', 'filter', 'sort']}
            />

            <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {stpConfigData.map((section, idx) => (
                    <ConfigSection key={idx} {...section} viewMode="list" />
                ))}
            </div>
        </div>
    )
}

export default StpSetup
