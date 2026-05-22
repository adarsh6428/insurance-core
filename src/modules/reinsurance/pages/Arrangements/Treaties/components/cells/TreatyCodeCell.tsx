/**
 * Table cell for treaty code
 */
interface TreatyCodeCellProps {
    code: string
}

export function TreatyCodeCell({ code }: TreatyCodeCellProps) {
    return (
        <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
            {code}
        </span>
    )
}
