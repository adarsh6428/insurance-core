/**
 * Custom hook for managing documentation state
 */
import { useCallback, useMemo, useState } from 'react'
import type { IHelpSearchResult } from '../types/documentation.types'

export interface IUseDocumentationReturn {
  searchQuery: string
  setSearchQuery: (query: string) => void
  expandedSections: Set<string>
  toggleSection: (sectionId: string) => void
  expandAll: () => void
  collapseAll: () => void
  activeSection: string | null
  setActiveSection: (sectionId: string | null) => void
  searchResults: IHelpSearchResult[]
  isSearching: boolean
}

export interface IUseDocumentationOptions {
  searchableContent?: IHelpSearchResult[]
  sectionIds?: string[]
}

export const useDocumentation = (options?: IUseDocumentationOptions): IUseDocumentationReturn => {
  const { searchableContent, sectionIds } = options || {}
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set())
  const [activeSection, setActiveSection] = useState<string | null>(null)
  const [isSearching] = useState(false)

  const toggleSection = useCallback((sectionId: string) => {
    setExpandedSections((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(sectionId)) {
        newSet.delete(sectionId)
      } else {
        newSet.add(sectionId)
      }
      return newSet
    })
  }, [])

  const expandAll = useCallback(() => {
    if (searchableContent) {
      setExpandedSections(new Set(searchableContent.map((item) => item.id)))
    } else if (sectionIds) {
      setExpandedSections(new Set(sectionIds))
    }
  }, [searchableContent, sectionIds])

  const collapseAll = useCallback(() => {
    setExpandedSections(new Set())
  }, [])

  const searchResults = useMemo(() => {
    if (!searchQuery.trim() || !searchableContent) {
      return []
    }

    const query = searchQuery.toLowerCase()
    return searchableContent
      .map((item) => {
        const titleMatch = item.title.toLowerCase().includes(query)
        const excerptMatch = item.excerpt.toLowerCase().includes(query)
        const relevance = titleMatch ? 2 : excerptMatch ? 1 : 0

        return { ...item, relevance }
      })
      .filter((item) => item.relevance > 0)
      .sort((a, b) => b.relevance - a.relevance)
  }, [searchQuery, searchableContent])

  return {
    searchQuery,
    setSearchQuery,
    expandedSections,
    toggleSection,
    expandAll,
    collapseAll,
    activeSection,
    setActiveSection,
    searchResults,
    isSearching,
  }
}
