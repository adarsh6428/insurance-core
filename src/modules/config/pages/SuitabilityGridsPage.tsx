/**
 * Suitability Grids Page
 * Standalone page for managing grids of a specific suggestion method
 * Route: /config/suitability/:methodId/grids
 */

import { useParams, useNavigate } from 'react-router-dom'
import { SectionLoader } from '@/components/ui'
import { useSuggestMethods } from '../hooks/useSuggestion'
import { GridsPanel } from '../components/Suitability'
import { PATHS } from '@/routes/paths'

export function SuitabilityGridsPage() {
    const { methodId } = useParams<{ methodId: string }>()
    const navigate = useNavigate()

    const { data: methods = [], isLoading } = useSuggestMethods({})

    const method = methods.find((m) => m.prodsuggestmethodid === methodId)

    if (isLoading) return <SectionLoader />

    if (!method) {
        navigate(PATHS.CONFIG.SUITABILITY, { replace: true })
        return null
    }

    return (
        <GridsPanel
            method={method}
            onBack={() => navigate(PATHS.CONFIG.SUITABILITY)}
        />
    )
}
