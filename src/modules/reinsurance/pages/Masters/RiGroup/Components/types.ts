import { RiGroupType } from '@/types'

export interface RiGroupFormData {
    id?: string
    groupType: RiGroupType
    // Common fields
    code: string
    name: string
    lob: string
    isActive: boolean
    description: string
    // Date fields
    effectiveFrom: string
    effectiveTo: string
}
