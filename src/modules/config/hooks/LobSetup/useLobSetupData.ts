import { useQuery } from '@tanstack/react-query'
import {
    Anchor,
    Box,
    Flame,
    HeartPulse,
    HelpCircle,
    Package as PackageIcon,
    Shield,
    Truck,
    Wrench,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import { useAuthStore } from '@/store/authStore'

import {
    fetchLobSubLobMaster,
    fetchProductMasterList,
} from '../../services/LobSetup/lobSetupService'
import {
    LOBData,
    LobSubLobMasterItem,
    ProductMaster,
} from '../../types/LobSetup'

// ============ ICON / COLOR MAPS ============

const LOB_ICON_MAP: Record<string, LucideIcon> = {
    LIFE: HeartPulse,
    MOTOR: Truck,
    FIRE: Flame,
    ENGINEERING: Wrench,
    HEALTH: Shield,
    MARINE: Anchor,
    PACKAGE: PackageIcon,
    GHI: HeartPulse,
    GROUP_HEALTH_INSURANCE: HeartPulse,
    TRAVEL: Anchor,
    OTHER: Box,
}

const LOB_COLOR_MAP: Record<string, string> = {
    LIFE: 'emerald',
    MOTOR: 'blue',
    FIRE: 'amber',
    ENGINEERING: 'indigo',
    HEALTH: 'rose',
    MARINE: 'cyan',
    PACKAGE: 'violet',
    GHI: 'primary',
    GROUP_HEALTH_INSURANCE: 'rose',
    TRAVEL: 'cyan',
    OTHER: 'gray',
}

/**
 * Resolve icon and color for a LOB based on its value or display name.
 * Falls back gracefully when no match is found.
 */
const getLobVisuals = (value: string, display: string) => {
    const normalizedValue = value.trim().toUpperCase().replace(/\s+/g, '_')
    const normalizedDisplay = display.trim().toUpperCase().replace(/\s+/g, '_')

    // Try matching by lobvalue first, then by lobdisplay
    if (LOB_ICON_MAP[normalizedValue]) {
        return {
            icon: LOB_ICON_MAP[normalizedValue],
            color: LOB_COLOR_MAP[normalizedValue] || 'primary',
        }
    }

    if (LOB_ICON_MAP[normalizedDisplay]) {
        return {
            icon: LOB_ICON_MAP[normalizedDisplay],
            color: LOB_COLOR_MAP[normalizedDisplay] || 'primary',
        }
    }

    // Final fallback
    return { icon: HelpCircle, color: 'primary' }
}

// ============ TRANSFORM ============

/**
 * Transform the flat GetLobSubLobMaster response into a hierarchical LOB structure
 * and aggregate product counts per LOB/Sub-LOB.
 *
 * The new API returns one flat entry per LOB+SubLOB pair.
 * We group by lobvalue to build parent LOBs with nested sub-LOBs.
 *
 * UI display  : lobdisplay  / sublobdisplay
 * Session key : lobvalue    / sublobvalue
 *
 * @param lobSubLobData - Flat list from GetLobSubLobMaster
 * @param productData   - All products (used to compute counts)
 */
function transformToHierarchy(
    lobSubLobData: LobSubLobMasterItem[],
    productData: ProductMaster[]
): LOBData[] {
    // Group flat entries by lobvalue to build the LOB hierarchy
    const lobMap = new Map<
        string,
        { lobvalue: string; lobdisplay: string; items: LobSubLobMasterItem[] }
    >()

    for (const item of lobSubLobData) {
        const key = item.lobvalue.trim().toUpperCase()
        if (!lobMap.has(key)) {
            lobMap.set(key, {
                lobvalue: item.lobvalue,
                lobdisplay: item.lobdisplay,
                items: [],
            })
        }
        lobMap.get(key)!.items.push(item)
    }

    return Array.from(lobMap.values()).map(
        ({ lobvalue, lobdisplay, items }) => {
            const lobValueUpper = lobvalue.trim().toUpperCase()
            const { icon: lobIcon, color: lobColor } = getLobVisuals(
                lobvalue,
                lobdisplay
            )

            // Map each Sub-LOB entry — sublobvalue for session, sublobdisplay for UI
            const subLobs = items.map((sub) => {
                const subValueUpper = sub.sublobvalue.trim().toUpperCase()

                // Count products assigned to this exact LOB + Sub-LOB combination
                const subLobProductCount = productData.filter(
                    (p) =>
                        p.lob?.trim().toUpperCase() === lobValueUpper &&
                        p.sublob?.trim().toUpperCase() === subValueUpper
                ).length

                return {
                    id: sub.sublobvalue, // stored in session as `sublob`
                    name: sub.sublobdisplay, // displayed in UI
                    code: sub.sublobvalue,
                    productCount: subLobProductCount,
                    icon: lobIcon,
                    color: lobColor,
                }
            })

            // Total product count for this LOB (includes products with no Sub-LOB)
            const totalLobProductCount = productData.filter(
                (p) => p.lob?.trim().toUpperCase() === lobValueUpper
            ).length

            return {
                id: lobvalue, // stored in session as `lob`
                name: lobdisplay, // displayed in UI
                code: lobvalue,
                productCount: totalLobProductCount,
                icon: lobIcon,
                color: lobColor,
                subLobs,
            }
        }
    )
}

// ============ HOOK ============

/**
 * Custom hook to fetch and structure LOB Setup data using GetLobSubLobMaster.
 * Uses React Query for efficient caching and state management.
 */
export function useLobSetupData() {
    const { selectedConfig } = useAuthStore()
    const {
        companycode = '',
        regcode = '',
        appcode = '',
    } = selectedConfig ?? {}

    return useQuery({
        queryKey: ['lobSetupMasterData', companycode, regcode],
        queryFn: async () => {
            const [lobSubLobData, productData] = await Promise.all([
                fetchLobSubLobMaster(companycode, regcode, appcode),
                fetchProductMasterList(companycode),
            ])

            return transformToHierarchy(lobSubLobData, productData)
        },
        enabled: !!companycode,
        staleTime: 5 * 60 * 1000,
    })
}
