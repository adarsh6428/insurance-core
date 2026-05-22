export type GradientColor =
    | 'primary'
    | 'emerald'
    | 'amber'
    | 'violet'
    | 'sky'
    | 'rose'
    | 'slate'

export interface IGradientColorConfig {
    card: string
    header: string
    iconBg: string
    iconColor: string
}

export interface IGradientSectionProps {
    icon: React.ElementType
    title: string
    color: GradientColor
    /** Optional element rendered on the right side of the section header (e.g. action button) */
    headerRight?: React.ReactNode
    /** Content padding style. 'compact' = px-4 py-1 (view modals), 'normal' = p-3.5 (form modals). Default: 'normal' */
    padding?: 'compact' | 'normal'
    /** Additional className for the content area */
    contentClassName?: string
    children: React.ReactNode
}
