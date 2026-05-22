/**
 * FilterButtons Component for Help Pages
 */
import type React from 'react'

export interface IFilterOption {
  id: string
  label: string
  count?: number
}

interface IFilterButtonsProps {
  options: IFilterOption[]
  activeFilter: string
  onChange: (filterId: string) => void
  className?: string
}

export const FilterButtons: React.FC<IFilterButtonsProps> = ({ options, activeFilter, onChange, className = '' }) => {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          onClick={() => onChange(option.id)}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeFilter === option.id
              ? 'bg-primary-600 text-white shadow-md'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
          }`}
        >
          {option.label}
          {option.count !== undefined && (
            <span
              className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                activeFilter === option.id
                  ? 'bg-white/20 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
              }`}
            >
              {option.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
