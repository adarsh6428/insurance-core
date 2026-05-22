import { FileText, RotateCcw, Save } from 'lucide-react'
import React, { useRef } from 'react'

import { IconButton } from '@/components/ui/Button'
import { Switch } from '@/components/ui/form-inputs/Switch'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { Tabs, TabPanel } from '@/components/ui/Tabs'

import { CustomProvision } from '../../components/Template/CustomProvision'
import { PageLevel } from '../../components/Template/PageLevel'
import {
    SequencingFlow,
    type ISequencingFlowHandle,
} from '../../components/Template/Sequencing'
import { useTemplateDetail } from '../../hooks/Template/useTemplateDetail'

// ─── Component ────────────────────────────────────────────────────────────────
export const TemplateDetailPage: React.FC = () => {
    const {
        t,
        groupCode,
        templateId,
        companycode,
        templateName,
        // Tabs
        tabs,
        activeTab,
        setActiveTab,
        // Sequencing controls
        isSequencingTab,
        showSteps,
        handleToggleShowSteps,
    } = useTemplateDetail()

    const sequencingRef = useRef<ISequencingFlowHandle>(null)

    return (
        <div className="space-y-4">
            {/* Header */}
            <ListingHeader
                title={templateName}
                subtitle={
                    groupCode
                        ? `${groupCode.charAt(0).toUpperCase()}${groupCode.slice(1)}`
                        : ''
                }
                icon={FileText}
                hiddenControls={['search', 'filter']}
            />

            {/* Tabs + Sequencing actions */}
            <div className="flex items-center justify-between gap-2 mb-1!">
                <Tabs
                    tabs={tabs}
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    variant="boxed"
                    size="sm"
                />

                {isSequencingTab ? (
                    <div className="flex items-center gap-3 shrink-0">
                        <Switch
                            checked={showSteps}
                            onChange={handleToggleShowSteps}
                            label={t(
                                'config.template.sequencing.showSteps',
                                'Show Steps'
                            )}
                            labelPosition="left"
                            size="sm"
                        />
                        <IconButton
                            icon={<Save className="w-4 h-4" />}
                            onClick={() => sequencingRef.current?.save()}
                            variant="primary"
                            size="sm"
                            aria-label={t('common.save', 'Save')}
                        />
                        <IconButton
                            icon={<RotateCcw className="w-4 h-4" />}
                            onClick={() => sequencingRef.current?.reset()}
                            variant="primary"
                            size="sm"
                            aria-label={t('common.reset', 'Reset')}
                        />
                    </div>
                ) : (
                    <></>
                )}
            </div>

            {/* Tab Panels */}
            <TabPanel tabId="sequencing" activeTab={activeTab}>
                <SequencingFlow
                    ref={sequencingRef}
                    templateId={templateId}
                    companycode={companycode}
                    showStepsPanel={showSteps}
                />
            </TabPanel>

            <TabPanel tabId="page-level" activeTab={activeTab}>
                <PageLevel templateName={templateName} />
            </TabPanel>

            <TabPanel tabId="custom-provision" activeTab={activeTab}>
                <CustomProvision
                    templateId={templateId}
                    companycode={companycode}
                />
            </TabPanel>
        </div>
    )
}
