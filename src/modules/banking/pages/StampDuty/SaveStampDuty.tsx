/**
 * SaveStampDuty - Re-export from modular structure
 *
 * This file maintains backward compatibility with existing imports.
 * The component has been split into smaller, maintainable modules:
 * - types.ts - Type definitions
 * - constants.tsx - UI styling constants
 * - useSaveStampDutyForm.ts - Form state and handlers hook
 * - index.tsx - Main orchestrating component
 */
export {
    default,
    SaveStampDuty,
    SaveStampDutyBase,
} from './SaveStampDuty/index'
