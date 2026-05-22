import type { ReactNode } from 'react'

export interface Step {
    id: string
    label: string
    description?: string
    isComplete?: boolean
    hasErrors?: boolean
    image?: string
}

export interface StepIndicatorProps {
    steps: Step[]
    currentStep: string
    onStepClick?: (stepId: string) => void
    restrictNavigation?: boolean
    visitedSteps?: string[]
    compact?: boolean
    className?: string
    variant?: 'default' | 'bar'
    orientation?: 'horizontal' | 'vertical'
    /** Show stepper/card toggle buttons. Pass true to enable. Default: false */
    showViewToggle?: boolean
    /** Current view mode. Default: 'stepper' */
    viewMode?: 'stepper' | 'card'
    /** Callback when view mode changes via toggle */
    onViewModeChange?: (mode: 'stepper' | 'card') => void
    /** Icons for each step (keyed by step id), shown in card mode headers */
    stepIcons?: Record<string, ReactNode>
    /** Render callback for step content inside accordion cards. Required for card mode. */
    renderStepContent?: (stepId: string) => ReactNode
    /** Render callback for action buttons at the bottom of each accordion card. */
    renderStepFooter?: (stepId: string) => ReactNode
}
