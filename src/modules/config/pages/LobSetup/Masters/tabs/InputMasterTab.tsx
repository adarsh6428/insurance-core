import { lazy, Suspense } from 'react'
import { PageLoader } from '@/components/ui/loading/PageLoader'
import type { MasterTabProps } from '../types'

const NewKeywordListV1 = lazy(
    () => import('../../../NewKeywordListV1/NewKeywordListV1')
)

export function InputMasterTab(_props: MasterTabProps) {
    return (
        <Suspense fallback={<PageLoader />}>
            <NewKeywordListV1 />
        </Suspense>
    )
}
