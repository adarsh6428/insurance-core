/**
 * Suitability Keywords Page
 * Standalone page for managing keyword details of a specific suggestion set
 * Route: /config/suitability/:methodId/grids/:gridId/sets/:setId/keywords
 */

import { useParams, useNavigate } from 'react-router-dom'
import { SectionLoader } from '@/components/ui'
import {
    useSuggestMethods,
    useSuggestGrids,
    useSuggestSets,
} from '../hooks/useSuggestion'
import { KeywordDetailsConfig } from './KeywordDetailsConfig'
import { PATHS } from '@/routes/paths'

export function SuitabilityKeywordsPage() {
    const { methodId, gridId, setId } = useParams<{
        methodId: string
        gridId: string
        setId: string
    }>()
    const navigate = useNavigate()

    const { data: methods = [], isLoading: isLoadingMethods } =
        useSuggestMethods({})
    const { data: grids = [], isLoading: isLoadingGrids } = useSuggestGrids(
        { prodsuggestmethodid: methodId! },
        !!methodId
    )
    const grid = grids.find((g) => g.prodsuggestgridid === gridId)
    const { data: sets = [], isLoading: isLoadingSets } = useSuggestSets(
        { setcode: grid?.setcode ?? '' },
        !!grid?.setcode
    )

    const method = methods.find((m) => m.prodsuggestmethodid === methodId)
    const set = sets.find((s) => s.prodsuggestsetid === setId)

    if (isLoadingMethods || isLoadingGrids || isLoadingSets)
        return <SectionLoader />

    if (!method) {
        navigate(PATHS.CONFIG.SUITABILITY, { replace: true })
        return null
    }

    const gridsPath = PATHS.CONFIG.SUITABILITY_GRIDS.replace(
        ':methodId',
        methodId!
    )

    if (!grid) {
        navigate(gridsPath, { replace: true })
        return null
    }

    const setsPath = PATHS.CONFIG.SUITABILITY_SETS.replace(
        ':methodId',
        methodId!
    ).replace(':gridId', gridId!)

    if (!set) {
        navigate(setsPath, { replace: true })
        return null
    }

    return (
        <KeywordDetailsConfig
            method={method}
            grid={grid}
            set={set}
            onBackToMethods={() => navigate(PATHS.CONFIG.SUITABILITY)}
            onBackToGrids={() => navigate(gridsPath)}
            onBackToSets={() => navigate(setsPath)}
        />
    )
}
