export interface RadioButtonProps<T extends string> {
    options: { value: T; label: string }[]
    value: T
    onChange: (v: T) => void
    size?: 'xs' | 'sm' | 'md' | 'lg'
    className?: string
    disabled?: boolean
}
