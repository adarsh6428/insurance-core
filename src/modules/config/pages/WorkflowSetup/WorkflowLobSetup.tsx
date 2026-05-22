import { useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { GitBranch, Layers, ArrowLeft } from 'lucide-react'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useAuthStore } from '@/store/authStore'
import { useUWRatesTree } from '../../hooks/UW/useUWRatesTree'
import { LobAccordion } from '../UWConfig/Rates/components/LobAccordion'
import type { IActiveSelection } from '../../types/UW/uwRates.types'

export function WorkflowLobSetup() {
    const { processtypecode } = useParams<{ processtypecode: string }>()
    const navigate = useNavigate()
    const { selectedConfig, setSelectedConfig } = useAuthStore()
    const { lobTree, isLoading } = useUWRatesTree()

    const [activeSelection, setActiveSelection] = useState<IActiveSelection>({
        lob: null,
        sublob: null,
        productid: null,
    })
    const [expandedLobs, setExpandedLobs] = useState<Set<string>>(new Set())
    const [expandedSubLobs, setExpandedSubLobs] = useState<Set<string>>(
        new Set()
    )

    const toggleLob = useCallback((lobValue: string) => {
        setExpandedLobs((prev) => {
            const next = new Set(prev)
            if (next.has(lobValue)) {
                next.delete(lobValue)
                setExpandedSubLobs((prevSub) => {
                    const nextSub = new Set(prevSub)
                    for (const key of prevSub) {
                        if (key.startsWith(`${lobValue}:`)) nextSub.delete(key)
                    }
                    return nextSub
                })
            } else {
                next.add(lobValue)
            }
            return next
        })
    }, [])

    const toggleSubLob = useCallback((key: string) => {
        setExpandedSubLobs((prev) => {
            const next = new Set(prev)
            if (next.has(key)) next.delete(key)
            else next.add(key)
            return next
        })
    }, [])

    const handleViewItem = useCallback(
        (
            lob: string,
            sublob: string | null,
            _productid: number | null,
            _productname: string | null
        ) => {
            setActiveSelection({ lob, sublob, productid: _productid })
            setSelectedConfig({
                ...selectedConfig,
                lob,
                sublob,
                productid: _productid,
                productname: _productname,
            })
            const sublobParam = sublob || '_'
            const productidParam = _productid ?? '_'
            navigate(
                `/config/workflow-setup/${processtypecode}/${lob}/${sublobParam}/${productidParam}`
            )
        },
        [processtypecode, navigate, selectedConfig, setSelectedConfig]
    )

    if (!processtypecode) {
        navigate('/config/workflow-setup')
        return null
    }

    return (
        <div className="space-y-5">
            <ListingHeader
                title={`Workflow: ${processtypecode}`}
                subtitle="Select LOB and Sub-LOB for workflow configuration"
                icon={GitBranch}
                actions={[
                    {
                        key: 'back',
                        label: 'Back',
                        icon: <ArrowLeft className="h-4 w-4" />,
                        onClick: () => {
                            setSelectedConfig({
                                ...selectedConfig,
                                lob: null,
                                sublob: null,
                                productid: null,
                                productname: null,
                            })
                            navigate('/config/workflow-setup')
                        },
                        variant: 'outline',
                    },
                ]}
            />

            {isLoading ? (
                <SectionLoader />
            ) : lobTree?.length === 0 ? (
                <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 p-12 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-slate-700 flex items-center justify-center mx-auto mb-3">
                        <Layers className="w-6 h-6 text-gray-400 dark:text-gray-500" />
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        No LOB data available
                    </p>
                </div>
            ) : (
                <div className="space-y-2">
                    {lobTree?.map((lob) => (
                        <LobAccordion
                            key={lob?.lobValue}
                            lob={lob}
                            isExpanded={expandedLobs.has(lob?.lobValue)}
                            expandedSubLobs={expandedSubLobs}
                            activeSelection={activeSelection}
                            onToggleLob={toggleLob}
                            onToggleSubLob={toggleSubLob}
                            onViewItem={handleViewItem}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}
