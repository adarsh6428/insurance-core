/**
 * SearchBar Component for Help Pages
 */
import { Search, X } from 'lucide-react'
import type React from 'react'
import { useTranslation } from '@/context/LanguageContext'

interface ISearchBarProps {
    value: string
    onChange: (value: string) => void
    placeholder?: string
    className?: string
}

export const SearchBar: React.FC<ISearchBarProps> = ({
    value,
    onChange,
    placeholder = 'Search documentation...',
    className = '',
}) => {
    const { t } = useTranslation()
    const handleClear = () => {
        onChange('')
    }

    return (
        <div className={`relative ${className}`}>
            <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    className="w-full pl-10 pr-10 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                />
                {value && (
                    <button
                        type="button"
                        onClick={handleClear}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                        aria-label={t(
                            'ui.reinsuranceSearch.clearSearch',
                            'Clear search'
                        )}
                    >
                        <X className="w-4 h-4" />
                    </button>
                )}
            </div>
        </div>
    )
}
