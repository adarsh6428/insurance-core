import {
    Blocks,
    Box,
    Calculator,
    FileText,
    Hash,
    Info,
    Layers,
    MoreVertical,
    Network,
    Package,
    Shield,
    Tag,
} from 'lucide-react'
import React, { useEffect, useState } from 'react'

import { Badge } from '@/components/ui/Badge'
import { IconButton } from '@/components/ui/Button'
import { PopoverMenu } from '@/components/ui/PopoverMenu'
import { Tooltip } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'

interface InfoChip {
    label: string
    value: string | number
    icon: React.ReactNode
}

/** Build chips from selectedConfig — only fields that have a value */
function useSessionChips(): InfoChip[] {
    const selectedConfig = useAuthStore((state) => state.selectedConfig)
    const { t } = useTranslation()
    const chips: InfoChip[] = []

    if (selectedConfig.regcode)
        chips.push({
            label: t('session.infoBar.engagement', 'Engagement'),
            value: selectedConfig.regcode,
            icon: <Network className="w-3 h-3" />,
        })
    if (selectedConfig.companycode)
        chips.push({
            label: t('session.infoBar.companyCode', 'Company Code'),
            value: selectedConfig.companycode,
            icon: <Blocks className="w-3 h-3" />,
        })
    if (selectedConfig.lob)
        chips.push({
            label: t('session.infoBar.lob', 'LOB'),
            value: selectedConfig.lob,
            icon: <Layers className="w-3 h-3" />,
        })
    if (selectedConfig.sublob)
        chips.push({
            label: t('session.infoBar.subLob', 'Sub-LOB'),
            value: selectedConfig.sublob,
            icon: <Layers className="w-3 h-3" />,
        })
    if (selectedConfig.calcstep)
        chips.push({
            label: t('session.infoBar.calcStep', 'Calc Step'),
            value: selectedConfig.calcstep,
            icon: <Calculator className="w-3 h-3" />,
        })
    if (selectedConfig.transactionname)
        chips.push({
            label: t('session.infoBar.txnName', 'Txn Name'),
            value: selectedConfig.transactionname,
            icon: <FileText className="w-3 h-3" />,
        })
    if (selectedConfig.transactioncode)
        chips.push({
            label: t('session.infoBar.txnCode', 'Txn Code'),
            value: selectedConfig.transactioncode,
            icon: <Hash className="w-3 h-3" />,
        })
    if (
        selectedConfig.productid !== null &&
        selectedConfig.productid !== undefined &&
        selectedConfig.productid !== ''
    )
        chips.push({
            label: t('session.infoBar.productId', 'Product ID'),
            value: selectedConfig.productid,
            icon: <Tag className="w-3 h-3" />,
        })
    if (selectedConfig.productname)
        chips.push({
            label: t('session.infoBar.product', 'Product'),
            value: selectedConfig.productname,
            icon: <Package className="w-3 h-3" />,
        })
    if (selectedConfig.prodtype)
        chips.push({
            label: t('session.infoBar.type', 'Type'),
            value: selectedConfig.prodtype,
            icon: <Box className="w-3 h-3" />,
        })
    if (
        selectedConfig.riderid !== null &&
        selectedConfig.riderid !== undefined &&
        selectedConfig.riderid !== ''
    )
        chips.push({
            label: t('session.infoBar.riderId', 'Rider ID'),
            value: selectedConfig.riderid,
            icon: <Shield className="w-3 h-3" />,
        })
    if (selectedConfig.versionid)
        chips.push({
            label: t('session.infoBar.version', 'Version'),
            value: selectedConfig.versionid,
            icon: <Hash className="w-3 h-3" />,
        })

    return chips
}

interface ResponsiveConfig {
    maxVisible: number
    compact: boolean
}

/** Returns responsive chip count + compact mode based on window width */
function useResponsiveConfig(): ResponsiveConfig {
    const getConfig = (): ResponsiveConfig => {
        const w = window.innerWidth
        if (w < 640) return { maxVisible: 0, compact: true }
        if (w < 768) return { maxVisible: 1, compact: true }
        if (w < 1024) return { maxVisible: 2, compact: true }
        if (w < 1280) return { maxVisible: 3, compact: false }
        if (w < 1536) return { maxVisible: 4, compact: false }
        return { maxVisible: 5, compact: false }
    }

    const [config, setConfig] = useState(getConfig)

    useEffect(() => {
        const handleResize = () => setConfig(getConfig())
        window.addEventListener('resize', handleResize)
        return () => window.removeEventListener('resize', handleResize)
    }, [])

    return config
}

/**
 * Inline session info: responsive chips + kebab overflow popover.
 */
export const SessionInfoBar: React.FC = React.memo(() => {
    const chips = useSessionChips()
    const { t } = useTranslation()
    const { maxVisible, compact } = useResponsiveConfig()

    const visibleChips = chips.slice(0, maxVisible)
    const overflowChips = maxVisible > 0 ? chips.slice(maxVisible) : chips
    const hasOverflow = overflowChips.length > 0

    if (chips.length === 0) return null

    return (
        <div className="flex items-center gap-1.5 ml-2">
            {visibleChips.map((chip) => (
                <Badge
                    key={chip.label}
                    variant="primary"
                    size={compact ? 'xs' : 'sm'}
                    icon={chip.icon}
                    className="shrink-0 whitespace-nowrap rounded-md!"
                >
                    {compact ? (
                        chip.value
                    ) : (
                        <>
                            <span className="font-semibold">{chip.label}:</span>{' '}
                            {chip.value}
                        </>
                    )}
                </Badge>
            ))}

            {/* Overflow kebab menu */}
            {hasOverflow && (
                <Tooltip
                    content={t(
                        'session.infoBar.viewMoreDetails',
                        'View more session details'
                    )}
                    position="bottom"
                >
                    <PopoverMenu
                        trigger={
                            <IconButton
                                variant="ghost"
                                size="xs"
                                icon={
                                    <MoreVertical className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400" />
                                }
                                aria-label={t(
                                    'session.infoBar.viewAllDetails',
                                    'View all session details'
                                )}
                            />
                        }
                        title={t(
                            'session.infoBar.sessionContext',
                            'Session Context'
                        )}
                        titleIcon={<Info />}
                        placement="bottom-end"
                        minWidth={230}
                    >
                        <div className="py-0.5">
                            {overflowChips.map((chip) => (
                                <div
                                    key={chip.label}
                                    className="flex items-center gap-2.5 px-3 py-1.5 group"
                                >
                                    <span className="shrink-0 text-slate-300 dark:text-slate-600">
                                        {chip.icon}
                                    </span>
                                    <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0">
                                        {chip.label}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate ml-auto text-right">
                                        {chip.value}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </PopoverMenu>
                </Tooltip>
            )}
        </div>
    )
})

SessionInfoBar.displayName = 'SessionInfoBar'
