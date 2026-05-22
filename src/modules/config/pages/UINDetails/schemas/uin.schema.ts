import { z } from 'zod'
import {
    filterGroupSchema,
    createEmptyCondition,
    createEmptyGroup,
    type ICondition,
    type IFilterGroup,
} from '../../../schemas/conditionBuilder.schema'
import type { UINFormData } from '../../../types/UINDetails/UINDetails.types'

// Re-export shared types so existing imports still work
export type { ICondition, IFilterGroup, UINFormData }
export { filterGroupSchema, createEmptyCondition, createEmptyGroup }

// ─── UIN Form schema ─────────────────────────────────────────────────────────

export const uinFormSchema = z.object({
    applyConditions: z.boolean(),
    filterGroup: filterGroupSchema,
    uin: z.string().trim().min(1, 'UIN is required'),
    hasCoverageCode: z.boolean(),
    coveragecode: z.string(),
    effectivefromdate: z.string(),
    effectivetilldate: z.string(),
    fromversion: z.string(),
    toversion: z.string(),
})

// ─── Defaults ────────────────────────────────────────────────────────────────

export const UIN_FORM_DEFAULTS: UINFormData = {
    applyConditions: false,
    filterGroup: createEmptyGroup(),
    uin: '',
    hasCoverageCode: false,
    coveragecode: '',
    effectivefromdate: '',
    effectivetilldate: '',
    fromversion: '',
    toversion: '',
}
