/**
 * Accordion Component for Collapsible Documentation Sections
 */
import { ChevronDown, ChevronRight } from 'lucide-react'
import type React from 'react'

interface IAccordionProps {
  title: string
  isOpen: boolean
  onToggle: () => void
  children: React.ReactNode
  icon?: React.ComponentType<{ className?: string }>
  level?: number
}

export const Accordion: React.FC<IAccordionProps> = ({
  title,
  isOpen,
  onToggle,
  children,
  icon: Icon,
  level = 1,
}) => {
  const paddingClass = level === 1 ? 'pl-0' : level === 2 ? 'pl-4' : 'pl-8'
  const textSizeClass = level === 1 ? 'text-lg font-semibold' : level === 2 ? 'text-base font-medium' : 'text-sm'

  return (
    <div className="border-b border-gray-200 dark:border-gray-700">
      <button
        type="button"
        onClick={onToggle}
        className={`w-full flex items-center justify-between py-4 ${paddingClass} text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors`}
      >
        <div className="flex items-center gap-3">
          {isOpen ? (
            <ChevronDown className="w-5 h-5 text-gray-500" />
          ) : (
            <ChevronRight className="w-5 h-5 text-gray-500" />
          )}
          {Icon && <Icon className="w-5 h-5 text-primary-600" />}
          <span className={`${textSizeClass} text-gray-900 dark:text-gray-100`}>{title}</span>
        </div>
      </button>
      {isOpen && (
        <div className={`pb-4 ${paddingClass} pl-12 animate-in slide-in-from-top-2 duration-200`}>{children}</div>
      )}
    </div>
  )
}
