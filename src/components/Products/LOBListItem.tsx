export interface LOBListItemProps {
    name: string
    description?: string
    productCount?: number
    isSelected: boolean
    onClick: () => void
    gradient?: string
}

const LOBListItem = ({
    name,
    description,
    productCount,
    isSelected,
    onClick,
    gradient = 'from-primary-500 to-primary-600',
}: LOBListItemProps) => {
    return (
        <div
            onClick={onClick}
            className={`
                group relative mb-3 rounded-xl cursor-pointer overflow-hidden
                transition-all duration-300 ease-out transform
                ${
                    isSelected
                        ? 'shadow-xl scale-[1.02] bg-white dark:bg-slate-800'
                        : 'shadow-md hover:shadow-lg hover:scale-[1.01] bg-white/95 dark:bg-slate-800/95 backdrop-blur-xs'
                }
            `}
        >
            {/* Gradient Background Overlay */}
            {isSelected && (
                <div
                    className={`absolute inset-0 bg-linear-to-r ${gradient} opacity-5`}
                />
            )}

            {/* Selection Indicator Bar - Only show when selected */}
            {isSelected && (
                <div
                    className={`absolute left-0 top-0 bottom-0 w-1.5 bg-linear-to-b ${gradient}`}
                />
            )}

            <div className="relative px-5 py-4">
                {/* Content */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                        <h3
                            className={`
                            font-semibold text-sm tracking-tight
                            transition-colors duration-300
                            ${isSelected ? 'text-primary-600 dark:text-primary-400' : 'text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-gray-100'}
                        `}
                        >
                            {name}
                        </h3>

                        {productCount !== undefined && (
                            <span
                                className={`
                                inline-flex items-center justify-center px-2 py-0.5 rounded-full text-xs font-medium
                                transition-all duration-300
                                ${
                                    isSelected
                                        ? `bg-linear-to-r ${gradient} text-white shadow-xs`
                                        : 'bg-gray-200 dark:bg-slate-700 text-gray-600 dark:text-gray-300 group-hover:bg-gray-300 dark:group-hover:bg-slate-600'
                                }
                            `}
                            >
                                {productCount}
                            </span>
                        )}
                    </div>

                    {description && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1">
                            {description}
                        </p>
                    )}
                </div>
            </div>

            {/* Shimmer effect on hover */}
            <div
                className={`
                absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500
                bg-linear-to-r from-transparent via-white/10 to-transparent
                -translate-x-full group-hover:translate-x-full
                pointer-events-none
            `}
                style={{
                    transition: 'transform 0.8s ease-in-out, opacity 0.3s',
                }}
            />
        </div>
    )
}

export default LOBListItem
