/**
 * Documentation Types for Reinsurance Help Pages
 */

export interface IDocumentationSection {
  id: string
  title: string
  icon?: React.ComponentType<{ className?: string }>
  content: React.ReactNode
  subsections?: IDocumentationSection[]
  searchKeywords?: string[]
}

export interface IFeatureGuide {
  id: string
  title: string
  category: 'business' | 'configuration' | 'operations'
  description: string
  icon?: React.ComponentType<{ className?: string }>
  steps?: IGuideStep[]
  tips?: string[]
  warnings?: string[]
  relatedFeatures?: string[]
}

export interface IGuideStep {
  stepNumber: number
  title: string
  description: string
  image?: string
  code?: string
  notes?: string[]
}

export interface IWorkflow {
  id: string
  title: string
  description: string
  steps: IWorkflowStep[]
  prerequisites?: string[]
  expectedOutcome?: string
  relatedMasters?: string[]
}

export interface IWorkflowStep {
  stepNumber: number
  title: string
  description: string
  action: string
  screenshot?: string
}

export interface IQuickReference {
  id: string
  title: string
  category: string
  description: string
  example?: string
  relatedTopics?: string[]
}

export interface IGlossaryTerm {
  term: string
  definition: string
  example?: string
  relatedTerms?: string[]
}

export interface IHelpSearchResult {
  id: string
  title: string
  type: 'guide' | 'reference' | 'glossary' | 'workflow'
  excerpt: string
  url: string
  relevance: number
}
