import type { KeywordGroup } from '../../../../types/LobSetup'
import type { IProductMapTableRow } from '../../../../types/Template/proposal.types'

/** Props for ProposalListingTab component */
export interface IProposalListingTabProps {
    paginatedData: KeywordGroup[]
    isLoading: boolean
    searchTerm: string
    currentPage: number
    onPageChange: (page: number) => void
    totalCount: number
    pageSize: number
    onRowClick: (group: KeywordGroup) => void
}

/** Props for ProposalProductMapTab component */
export interface IProposalProductMapTabProps {
    paginatedData: IProductMapTableRow[]
    isLoading: boolean
    searchTerm: string
    currentPage: number
    onPageChange: (page: number) => void
    totalCount: number
    pageSize: number
    proposalOptions: { value: string; label: string }[]
    onProposalSelect: (productId: number, keywordgroupid: string) => void
    getSelectedProposal: (row: IProductMapTableRow) => string
}
