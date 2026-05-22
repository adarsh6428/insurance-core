/**
 * Reinsurance Product Service
 * API operations for product-level reinsurance mapping
 *
 * NOTE: Currently using DUMMY DATA for testing the flow.
 * Replace with actual API calls when backend is ready.
 */

import {
    IReinsuranceProduct,
    IConditionField,
    ICessionRule,
    ISaveCessionRulesPayload,
    ICessionProgramMapping,
    ISaveProgramMappingsPayload,
} from '../types'

// ============================================================================
// DUMMY DATA FLAG - Set to false when backend APIs are ready
// ============================================================================
const USE_DUMMY_DATA = true

interface ServiceContext {
    companycode: string
    regcode: string
}

// ============================================================================
// DUMMY DATA
// ============================================================================

const DUMMY_PRODUCTS: IReinsuranceProduct[] = [
    {
        id: '1',
        productid: 1,
        productcode: 'TERM-001',
        productname: 'Term Life Insurance',
        lobcode: 'LIFE',
        lobname: 'Life Insurance',
        fromeffectivedate: '2024-01-01',
        toeffectivedate: '2025-12-31',
        cessionCount: 2,
        programStatus: 'mapped',
        mappingType: 'custom',
    },
    {
        id: '2',
        productid: 2,
        productcode: 'ENDOW-001',
        productname: 'Endowment Plan',
        lobcode: 'LIFE',
        lobname: 'Life Insurance',
        fromeffectivedate: '2024-01-01',
        toeffectivedate: '2025-12-31',
        cessionCount: 1,
        programStatus: 'partial',
        mappingType: 'product',
    },
    {
        id: '3',
        productid: 3,
        productcode: 'ULIP-001',
        productname: 'Unit Linked Insurance Plan',
        lobcode: 'LIFE',
        lobname: 'Life Insurance',
        fromeffectivedate: '2024-01-01',
        toeffectivedate: '',
        cessionCount: 0,
        programStatus: 'unmapped',
    },
    {
        id: '4',
        productid: 4,
        productcode: 'HEALTH-001',
        productname: 'Health Shield Plan',
        lobcode: 'HEALTH',
        lobname: 'Health Insurance',
        fromeffectivedate: '2024-01-01',
        toeffectivedate: '2025-12-31',
        cessionCount: 3,
        programStatus: 'mapped',
        mappingType: 'coverage',
    },
    {
        id: '5',
        productid: 5,
        productcode: 'MOTOR-001',
        productname: 'Comprehensive Motor Insurance',
        lobcode: 'MOTOR',
        lobname: 'Motor Insurance',
        fromeffectivedate: '2024-01-01',
        toeffectivedate: '2025-12-31',
        cessionCount: 0,
        programStatus: 'unmapped',
    },
    {
        id: '6',
        productid: 6,
        productcode: 'FIRE-001',
        productname: 'Fire Insurance Policy',
        lobcode: 'FIRE',
        lobname: 'Fire Insurance',
        fromeffectivedate: '2024-01-01',
        toeffectivedate: '2025-12-31',
        cessionCount: 1,
        programStatus: 'mapped',
        mappingType: 'product',
    },
    {
        id: '7',
        productid: 7,
        productcode: 'MARINE-001',
        productname: 'Marine Cargo Insurance',
        lobcode: 'MARINE',
        lobname: 'Marine Insurance',
        fromeffectivedate: '2024-01-01',
        toeffectivedate: '',
        cessionCount: 2,
        programStatus: 'partial',
        mappingType: 'custom',
    },
    {
        id: '8',
        productid: 8,
        productcode: 'PA-001',
        productname: 'Personal Accident Cover',
        lobcode: 'PA',
        lobname: 'Personal Accident',
        fromeffectivedate: '2024-01-01',
        toeffectivedate: '2025-12-31',
        cessionCount: 0,
        programStatus: 'unmapped',
    },
]

const DUMMY_PROGRAMS = [
    { id: 'prog-1', code: 'QS-2024', name: 'Quota Share 2024' },
    { id: 'prog-2', code: 'SURP-2024', name: 'Surplus Treaty 2024' },
    { id: 'prog-3', code: 'XOL-2024', name: 'Excess of Loss 2024' },
    { id: 'prog-4', code: 'FAC-2024', name: 'Facultative 2024' },
    { id: 'prog-5', code: 'QS-LIFE-2024', name: 'Life Quota Share 2024' },
    { id: 'prog-6', code: 'CAT-XOL-2024', name: 'Catastrophe XOL 2024' },
]

const DUMMY_COVERAGE_GROUPS = [
    { id: 'cg-1', code: 'CG-BASIC', name: 'Basic Coverage Group' },
    { id: 'cg-2', code: 'CG-PREMIUM', name: 'Premium Coverage Group' },
    { id: 'cg-3', code: 'CG-RIDERS', name: 'Riders Coverage Group' },
    { id: 'cg-4', code: 'CG-CRITICAL', name: 'Critical Illness Group' },
]

const DUMMY_CONDITION_FIELDS: IConditionField[] = [
    {
        fieldcode: 'SUMASSURED',
        fieldname: 'Sum Assured',
        datatype: 'number',
    },
    {
        fieldcode: 'PREMIUM',
        fieldname: 'Premium',
        datatype: 'number',
    },
    {
        fieldcode: 'AGE',
        fieldname: 'Age',
        datatype: 'number',
    },
    {
        fieldcode: 'COVERAGECODE',
        fieldname: 'Coverage',
        datatype: 'string',
        isMultiSelect: true,
        values: [
            { value: 'DEATH', label: 'Death Benefit' },
            { value: 'ACCIDENTAL', label: 'Accidental Death' },
            { value: 'CRITICAL', label: 'Critical Illness' },
            { value: 'DISABILITY', label: 'Disability' },
            { value: 'HOSPITALIZATION', label: 'Hospitalization' },
        ],
    },
    {
        fieldcode: 'TERRITORY',
        fieldname: 'Territory',
        datatype: 'string',
        isMultiSelect: true,
        values: [
            { value: 'NORTH', label: 'North Region' },
            { value: 'SOUTH', label: 'South Region' },
            { value: 'EAST', label: 'East Region' },
            { value: 'WEST', label: 'West Region' },
            { value: 'CENTRAL', label: 'Central Region' },
        ],
    },
    {
        fieldcode: 'OCCUPATION',
        fieldname: 'Occupation Class',
        datatype: 'string',
        isMultiSelect: true,
        values: [
            { value: 'CLASS1', label: 'Class 1 - Low Risk' },
            { value: 'CLASS2', label: 'Class 2 - Medium Risk' },
            { value: 'CLASS3', label: 'Class 3 - High Risk' },
            { value: 'CLASS4', label: 'Class 4 - Very High Risk' },
        ],
    },
    {
        fieldcode: 'POLICYTERM',
        fieldname: 'Policy Term',
        datatype: 'number',
    },
    {
        fieldcode: 'GENDER',
        fieldname: 'Gender',
        datatype: 'string',
        values: [
            { value: 'M', label: 'Male' },
            { value: 'F', label: 'Female' },
            { value: 'O', label: 'Other' },
        ],
    },
]

// ============================================================================
// SERVICE FUNCTIONS
// ============================================================================

/**
 * Get list of products for reinsurance mapping
 */
export async function getReinsuranceProducts(
    _context: ServiceContext,
    filters?: {
        productid?: number
        productcode?: string
        productname?: string
        lobcode?: string
    }
): Promise<IReinsuranceProduct[]> {
    if (USE_DUMMY_DATA) {
        // Simulate API delay
        await new Promise((resolve) => setTimeout(resolve, 500))

        let products = [...DUMMY_PRODUCTS]

        // Apply filters
        if (filters?.productname) {
            const search = filters.productname.toLowerCase()
            products = products.filter(
                (p) =>
                    p.productname.toLowerCase().includes(search) ||
                    p.productcode.toLowerCase().includes(search)
            )
        }
        if (filters?.lobcode) {
            products = products.filter((p) => p.lobcode === filters.lobcode)
        }

        return products
    }

    // Original API implementation would go here
    return []
}

/**
 * Get cession rules for a product
 */
export async function getCessionRules(
    _context: ServiceContext,
    _productId: number
): Promise<ICessionRule[]> {
    if (USE_DUMMY_DATA) {
        await new Promise((resolve) => setTimeout(resolve, 300))
        // Return empty for now - will be populated when user creates cessions
        return []
    }

    return []
}

/**
 * Save cession rules for a product
 */
export async function saveCessionRules(
    _context: ServiceContext,
    payload: ISaveCessionRulesPayload
): Promise<boolean> {
    if (USE_DUMMY_DATA) {
        await new Promise((resolve) => setTimeout(resolve, 500))
        console.log('[DUMMY] Saving cession rules:', payload)
        return true
    }

    return false
}

/**
 * Delete a cession rule
 */
export async function deleteCessionRule(
    _context: ServiceContext,
    ruleId: string
): Promise<boolean> {
    if (USE_DUMMY_DATA) {
        await new Promise((resolve) => setTimeout(resolve, 300))
        console.log('[DUMMY] Deleting cession rule:', ruleId)
        return true
    }

    return false
}

/**
 * Get program mappings for a product
 */
export async function getProgramMappings(
    _context: ServiceContext,
    _productId: number
): Promise<ICessionProgramMapping[]> {
    if (USE_DUMMY_DATA) {
        await new Promise((resolve) => setTimeout(resolve, 300))
        // Return empty for now
        return []
    }

    return []
}

/**
 * Save program mappings for a product
 */
export async function saveProgramMappings(
    _context: ServiceContext,
    payload: ISaveProgramMappingsPayload
): Promise<boolean> {
    if (USE_DUMMY_DATA) {
        await new Promise((resolve) => setTimeout(resolve, 500))
        console.log('[DUMMY] Saving program mappings:', payload)
        return true
    }

    return false
}

/**
 * Save direct product-program mapping
 */
export async function saveDirectMapping(
    _context: ServiceContext,
    productId: number,
    programId: string,
    fromDate: string,
    toDate: string
): Promise<boolean> {
    if (USE_DUMMY_DATA) {
        await new Promise((resolve) => setTimeout(resolve, 500))
        console.log('[DUMMY] Saving direct mapping:', {
            productId,
            programId,
            fromDate,
            toDate,
        })
        return true
    }

    return false
}

/**
 * Get condition fields for cession rules
 */
export async function getConditionFields(
    _context: ServiceContext
): Promise<IConditionField[]> {
    if (USE_DUMMY_DATA) {
        await new Promise((resolve) => setTimeout(resolve, 200))
        return DUMMY_CONDITION_FIELDS
    }

    return DUMMY_CONDITION_FIELDS
}

/**
 * Get available programs for mapping
 */
export async function getAvailablePrograms(
    _context: ServiceContext,
    _lobCode?: string
): Promise<Array<{ id: string; code: string; name: string }>> {
    if (USE_DUMMY_DATA) {
        await new Promise((resolve) => setTimeout(resolve, 300))
        return DUMMY_PROGRAMS
    }

    return []
}

/**
 * Get coverage groups for mapping
 */
export async function getCoverageGroups(
    _context: ServiceContext
): Promise<Array<{ id: string; code: string; name: string }>> {
    if (USE_DUMMY_DATA) {
        await new Promise((resolve) => setTimeout(resolve, 300))
        return DUMMY_COVERAGE_GROUPS
    }

    return []
}

/**
 * Save coverage group mapping
 */
export async function saveCoverageGroupMapping(
    _context: ServiceContext,
    productId: number,
    coverageGroupId: string,
    coverageGroupCode: string,
    programId: string,
    fromDate: string,
    toDate: string
): Promise<boolean> {
    if (USE_DUMMY_DATA) {
        await new Promise((resolve) => setTimeout(resolve, 500))
        console.log('[DUMMY] Saving coverage group mapping:', {
            productId,
            coverageGroupId,
            coverageGroupCode,
            programId,
            fromDate,
            toDate,
        })
        return true
    }

    return false
}
