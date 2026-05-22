/**
 * Shared hook to read API theme from React Query cache
 * Uses the same query key as useUserTemplateDetails so React Query shares the cache.
 *
 * Returns:
 * - undefined  → data not loaded yet (cache miss)
 * - null       → API responded but themecode is null (no theme configured)
 * - ApiThemeConfig → API has theme data ({ themecode, themedetails })
 */
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import { getUserTemplateDetails } from '@/modules/config/services/dashBoardService'
import type { ApiThemeConfig } from '@/components/ui/ThemeSwitcher'

export const useApiTheme = (): ApiThemeConfig | null | undefined => {
    const { regcode } = useAuthStore((s) => s.selectedConfig)
    const selectedRegCode = regcode || 'DEFAULT'

    const { data, isLoading } = useQuery({
        queryKey: ['userTemplateDetails', 'CONFIG', selectedRegCode] as const,
        queryFn: () => getUserTemplateDetails('CONFIG', selectedRegCode),
        staleTime: Infinity,
    })

    // Still loading → undefined (don't touch theme yet)
    if (isLoading || !data) return undefined

    // API error
    if (data.statusCode !== 200) return null

    // Return themeconfig — could be { themecode: null } or { themecode: "CONFIG", themedetails: {...} }
    return data.response?.themeconfig ?? null
}
