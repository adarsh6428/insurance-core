/**
 * Wizard Configuration Index
 * Exports all LOB-specific wizard configurations
 */

// Fire LOB (CPIP, SFSP)
export * from './fireConfig'

// Engineering LOB (CAR, EAR)
export * from './engineeringConfig'

// Health LOB (Health Edge, ProHealth Prime)
export * from './healthConfig'

// Life LOB (ILAP, PAR, ULIP, TERM, ANNUITY, LIFE_OTHR, NONPAR)
export * from './lifeConfig'

// Re-export types
export type {
    StepConfig,
    WizardConfig,
    StepValidationResult,
} from '../types/validation'
