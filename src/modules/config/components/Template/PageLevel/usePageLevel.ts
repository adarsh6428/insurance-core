import { useGetUISectionList } from '../../../services/Template/templateService'
import type { IUISectionItem } from '../../../types/Template/template.types'

export const usePageLevel = () => {
    const { data, isLoading, isError } = useGetUISectionList()

    const sections: IUISectionItem[] = data?.data?.response ?? []

    return {
        sections,
        isLoading,
        isError,
    }
}
