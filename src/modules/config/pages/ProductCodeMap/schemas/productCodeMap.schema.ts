import { z } from 'zod'
import {
    filterGroupSchema,
    createEmptyGroup,
    type IFilterGroup,
} from '../../../schemas/conditionBuilder.schema'
import type { ProductCodeMapFormData } from '../../../types/ProductCodeMap/ProductCodeMap.types'

// Re-export shared types so existing imports still work
export type { IFilterGroup, ProductCodeMapFormData }
export { filterGroupSchema, createEmptyGroup }

// ─── Product Code Map Form schema ───────────────────────────────────────────

export const productCodeMapFormSchema = z.object({
    applyConditions: z.boolean(),
    filterGroup: filterGroupSchema,
    productcodemap: z.string().trim().min(1, 'Product Code Map is required'),
    effectivefromdate: z.string(),
    effectivetilldate: z.string(),
    fromversion: z.string(),
    toversion: z.string(),
})

// ─── Defaults ────────────────────────────────────────────────────────────────

export const PRODUCT_CODE_MAP_FORM_DEFAULTS: ProductCodeMapFormData = {
    applyConditions: false,
    filterGroup: createEmptyGroup(),
    productcodemap: '',
    effectivefromdate: '',
    effectivetilldate: '',
    fromversion: '',
    toversion: '',
}
