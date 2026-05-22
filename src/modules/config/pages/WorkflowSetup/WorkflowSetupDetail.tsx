import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { GitBranch, ArrowLeft, Eye } from 'lucide-react'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { WorkflowStatesTable } from './components/WorkflowStatesTable'
import { ActionsSection } from './components/ActionsSection'
import { ActivitiesSection } from './components/ActivitiesSection'
import { WorkflowPreviewModal } from './components/WorkflowPreviewModal'

export function WorkflowSetupDetail() {
    const { processtypecode, lob, sublob, productid } = useParams<{
        processtypecode: string
        lob: string
        sublob: string
        productid: string
    }>()
    const navigate = useNavigate()
    const [previewOpen, setPreviewOpen] = useState(false)

    if (!processtypecode || !lob) {
        navigate('/config/workflow-setup')
        return null
    }

    const displaySublob = sublob === '_' || !sublob ? null : sublob
    const displayProductid =
        productid && productid !== '_' ? Number(productid) : null
    const subtitle = displaySublob
        ? `${lob} / ${displaySublob} — Configure workflow states, actions, transitions, and role mappings`
        : `${lob} — Configure workflow states, actions, transitions, and role mappings`

    const sectionProps = {
        processtypecode,
        lob,
        sublob: displaySublob,
        productid: displayProductid,
    }

    return (
        <div className="flex flex-col h-full">
            <ListingHeader
                title={`Workflow: ${processtypecode}`}
                subtitle={subtitle}
                icon={GitBranch}
                actions={[
                    {
                        key: 'preview',
                        label: 'Preview Workflow',
                        icon: <Eye className="h-4 w-4" />,
                        onClick: () => setPreviewOpen(true),
                        variant: 'primary',
                    },
                    {
                        key: 'back',
                        label: 'Back',
                        icon: <ArrowLeft className="h-4 w-4" />,
                        onClick: () =>
                            navigate(
                                `/config/workflow-setup/${processtypecode}`
                            ),
                        variant: 'outline',
                    },
                ]}
            />
            <div className="flex-1 overflow-auto p-4 space-y-6">
                {/* Main consolidated states table */}
                <WorkflowStatesTable {...sectionProps} />

                {/* Reference sections for master lists */}
                <div className="space-y-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 px-1">
                        Master Lists
                    </h3>
                    <ActionsSection {...sectionProps} />
                    <ActivitiesSection {...sectionProps} />
                </div>
            </div>

            <WorkflowPreviewModal
                isOpen={previewOpen}
                onClose={() => setPreviewOpen(false)}
                {...sectionProps}
            />
        </div>
    )
}
