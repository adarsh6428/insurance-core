/**
 * Suitability Sets Page
 * Standalone page for managing suggestion sets of a specific grid
 * Route: /config/suitability/:methodId/grids/:gridId/sets
 */

import { useParams, useNavigate } from 'react-router-dom'
import { SectionLoader } from '@/components/ui'
import { useSuggestMethods, useSuggestGrids } from '../hooks/useSuggestion'
import { SetsInlineView } from '../components/Suitability'
import { PATHS } from '@/routes/paths'

export function SuitabilitySetsPage() {
    const { methodId, gridId } = useParams<{
        methodId: string
        gridId: string
    }>()
    const navigate = useNavigate()

    const { data: methods = [], isLoading: isLoadingMethods } =
        useSuggestMethods({})
    const { data: grids = [], isLoading: isLoadingGrids } = useSuggestGrids(
        { prodsuggestmethodid: methodId! },
        !!methodId
    )

    const method = methods.find((m) => m.prodsuggestmethodid === methodId)
    const grid = grids.find((g) => g.prodsuggestgridid === gridId)

    if (isLoadingMethods || isLoadingGrids) return <SectionLoader />

    if (!method) {
        navigate(PATHS.CONFIG.SUITABILITY, { replace: true })
        return null
    }

    if (!grid) {
        navigate(
            PATHS.CONFIG.SUITABILITY_GRIDS.replace(':methodId', methodId!),
            { replace: true }
        )
        return null
    }

    return (
        <SetsInlineView
            method={method}
            grid={grid}
            onBackToMethods={() => navigate(PATHS.CONFIG.SUITABILITY)}
            onBackToGrids={() =>
                navigate(
                    PATHS.CONFIG.SUITABILITY_GRIDS.replace(
                        ':methodId',
                        methodId!
                    )
                )
            }
        />
    )
}
