import { z } from 'zod'

// ============================================================================
// Endpoint Schema (for useFieldArray)
// ============================================================================

const endpointSchema = z.object({
    id: z.string(),
    environment: z.array(z.string()),
    methodName: z.string(),
    type: z.string(),
    url: z.string(),
})

// ============================================================================
// Encryption Row Schema (for useFieldArray)
// ============================================================================

const encryptionRowSchema = z.object({
    id: z.string(),
    environment: z.array(z.string()),
    requestEncryptionCode: z.array(z.string()),
    requestEncryptionProp: z.string(),
    requestEncryptionFlag: z.string(),
    apiLog: z.array(z.string()),
    apiResponseEncryptionCode: z.array(z.string()),
    apiResponseEncryptionProp: z.string(),
    responseEncryptionFlag: z.string(),
})

// ============================================================================
// Add API Schema
// ============================================================================

export const addApiSchema = z.object({
    // Basic Details
    apiSource: z.string(),
    code: z.string().min(1, 'Code is required'),
    apiCategory: z.string().min(1, 'API Category is required'),
    apiName: z.string(),
    module: z.string().nullable().default(''),
    moduleFormCode: z.array(z.string()).nullable().default([]),
    apiLevel: z.string().min(1, 'API Level is required'),
    lob: z.string(),
    sublob: z.string(),
    transactionCode: z.string(),
    productId: z.string(),
    companyCode: z.string(),

    // API Request & Response
    requestFormat: z.string(),
    responseFormat: z.string(),
    requestBody: z.string(),
    responseBody: z.string(),

    // Environment Endpoints
    endpoints: z.array(endpointSchema).min(1),

    // Additional Fields
    logFilterQuery: z.string(),
    dependentApi: z.array(z.string()),
    apiLog: z.array(z.string()),

    // Toggle Sections
    addAdditionalProperties: z.boolean(),
    addEncryptionDetails: z.boolean(),

    // Additional Properties (visible when addAdditionalProperties = true)
    defaultKeywords: z.string(),
    returnSampleResponse: z.array(z.string()),
    persistLogs: z.string(),
    expireDays: z.string(),
    reuseApi: z.string(),
    reuseApiExpiryTime: z.string(),

    // Encryption Details (visible when addEncryptionDetails = true)
    encryptionRows: z.array(encryptionRowSchema),
})

export type AddApiFormData = z.infer<typeof addApiSchema>
