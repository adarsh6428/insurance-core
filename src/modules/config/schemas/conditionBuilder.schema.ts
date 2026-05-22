import { z } from 'zod'
import type {
    ICondition,
    IFilterGroup,
    ISelectOption,
} from '../types/ConditionBuilder/conditionBuilder.types'

// Re-export types so consumers can import from schema or types
export type { ICondition, IFilterGroup, ISelectOption }

// ─── Zod schemas ─────────────────────────────────────────────────────────────

const conditionSchema = z.object({
    attribute: z.string(),
    comparer: z.string(),
    values: z.string(),
})

export const filterGroupSchema: z.ZodType<IFilterGroup> = z.lazy(() =>
    z.object({
        logicalOperator: z.enum(['AND', 'OR']),
        conditions: z.array(z.union([conditionSchema, filterGroupSchema])),
    })
)

// ─── Defaults ────────────────────────────────────────────────────────────────

export const createEmptyCondition = (): ICondition => ({
    attribute: '',
    comparer: '',
    values: '',
})

export const createEmptyGroup = (): IFilterGroup => ({
    logicalOperator: 'AND',
    conditions: [createEmptyCondition()],
})
