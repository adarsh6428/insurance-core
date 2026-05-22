import { useCallback, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Grid3X3 } from 'lucide-react'

import { ListingHeader } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'

import { ParameterSetsTab } from './components/ParameterSetsTab'
import { MedicalGridListsTab } from './components/MedicalGridListsTab'

type MedicalGridTab = 'parameter-sets' | 'medical-grid-lists'

export function STPMedicalGridDetail() {
    const { t } = useTranslation()
    const { lobCode = '' } = useParams<{ lobCode: string }>()
    const decodedLob = decodeURIComponent(lobCode)

    const [activeTab, setActiveTab] = useState<MedicalGridTab>('parameter-sets')

    const handleTabChange = useCallback((tab: string) => {
        setActiveTab(tab as MedicalGridTab)
    }, [])

    const tabGroups = useMemo(
        () => [
            {
                key: 'medical-grid-tabs',
                tabs: [
                    {
                        id: 'parameter-sets',
                        label: t(
                            'config.stp.medicalGrid.tabs.parameterSets',
                            'Parameter Sets'
                        ),
                    },
                    {
                        id: 'medical-grid-lists',
                        label: t(
                            'config.stp.medicalGrid.tabs.medicalGridLists',
                            'Medical Grid Lists'
                        ),
                    },
                ],
                activeTab,
                onTabChange: handleTabChange,
            },
        ],
        [t, activeTab, handleTabChange]
    )

    return (
        <div className="space-y-4">
            <ListingHeader
                title={decodedLob}
                subtitle={t(
                    'config.stp.medicalGrid.detailDesc',
                    'Manage parameter sets and medical grid lists for this LOB'
                )}
                icon={Grid3X3}
                tabGroups={tabGroups}
            />

            {activeTab === 'parameter-sets' ? (
                <ParameterSetsTab lob={decodedLob} />
            ) : null}

            {activeTab === 'medical-grid-lists' ? (
                <MedicalGridListsTab lob={decodedLob} />
            ) : null}
        </div>
    )
}
