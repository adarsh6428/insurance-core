/** Props for PageLevel component */
export interface IPageLevelProps {
    templateName: string
}

/** Props for AddTemplateModal component */
export interface IAddTemplateModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: (templateName: string, copyFromTemplateUid?: string) => void
    isSaving: boolean
    activeTabLabel: string
    templateOptions: { label: string; value: string }[]
}

/** Props for reusable TabbedTemplateTable component */
export interface ITabbedTemplateTableProps {
    /** Sub-tab definitions */
    tabs: { id: string; label: string }[]
    /** Currently active sub-tab key */
    activeTab: string
    /** Sub-tab change handler */
    onTabChange: (tabKey: string) => void
    /** Table data rows */
    data: import('./template.types').ITemplateRow[]
    /** Whether data is loading */
    isLoading: boolean
    /** Search term for filtering */
    searchTerm?: string
    /** Callback when row is clicked */
    onRowClick?: (row: import('./template.types').ITemplateRow) => void
    /** Callback when delete is clicked */
    onDelete?: (row: import('./template.types').ITemplateRow) => void
    /** Empty state message */
    emptyMessage?: string
}
