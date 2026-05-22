/**
 * API Response Utilities
 * Centralized handling for API response validation and error extraction
 */
import { toast, HIDDEN_API_MESSAGE_KEYS } from './toast'

export interface APIResponseMessage {
    key: string
    value: string
    type?: string | null
}

export interface APIResponse<T = unknown> {
    statusCode: number
    statusMsg?: string
    response?: T
    message?: APIResponseMessage[]
}

/**
 * Custom error class that preserves structured API messages
 * Allows callers to display warnings and errors separately
 */
export class APIError extends Error {
    readonly apiMessages: APIResponseMessage[]
    readonly statusCode: number

    constructor(
        message: string,
        apiMessages: APIResponseMessage[],
        statusCode: number
    ) {
        super(message)
        this.name = 'APIError'
        this.apiMessages = apiMessages
        this.statusCode = statusCode
    }

    /** Get messages grouped by type */
    get warnings(): string[] {
        return this.apiMessages
            .filter((m) => m.type?.toUpperCase() === 'WARNING' && m.value)
            .map((m) => m.value)
    }

    get errors(): string[] {
        return this.apiMessages
            .filter(
                (m) => (!m.type || m.type.toUpperCase() === 'ERROR') && m.value
            )
            .map((m) => m.value)
    }
}

/**
 * Validates API response and extracts data
 * Replaces 10+ duplicate implementations across services
 * Shows toast notifications for errors with proper message extraction
 *
 * @throws APIError if response is invalid or statusCode !== 200
 */
export function validateAPIResponse<T>(
    response: APIResponse<T>,
    errorContext?: string
): T {
    // Check for non-200 status codes first
    if (response.statusCode !== 200) {
        // Show toast(s) for error messages in the response
        if (
            response.message &&
            Array.isArray(response.message) &&
            response.message.length > 0
        ) {
            toast.fromApiResponses(response.message)
        } else if (response.statusMsg && response.statusMsg !== 'Failed') {
            // Only show statusMsg if it's meaningful (not just "Failed")
            toast.error(response.statusMsg)
        }

        // Throw APIError with full message array preserved
        const errorMsg =
            response.message?.[0]?.value ||
            response.statusMsg ||
            `API request failed${errorContext ? `: ${errorContext}` : ''}`
        throw new APIError(
            errorMsg,
            response.message || [],
            response.statusCode
        )
    }

    // For statusCode 200, response can be null for some APIs (e.g., savePaymentInfo)
    // Return the response even if null - caller should handle appropriately
    return response.response as T
}

/**
 * Extracts validation errors from API response
 * Used for form validation error display
 */
export function extractValidationErrors(
    response: APIResponse
): Record<string, string> {
    const errors: Record<string, string> = {}

    response.message?.forEach((msg) => {
        if (msg.key === 'ErrorDetails' && msg.value) {
            try {
                const errorDetails = JSON.parse(msg.value)
                Object.entries(errorDetails).forEach(([key, value]) => {
                    errors[key] = String(value)
                })
            } catch {
                errors['general'] = msg.value
            }
        }
    })

    return errors
}

/**
 * Checks if API response indicates success
 */
export function isSuccessResponse(response: APIResponse): boolean {
    return response.statusCode === 200 && response.response !== undefined
}

/**
 * Extracts error message from API response
 */
export function getErrorMessage(
    response: APIResponse,
    fallback = 'An error occurred'
): string {
    if (response.statusMsg) return response.statusMsg

    const errorMessage = response.message?.find((m) => m.key === 'ErrorDetails')
    if (errorMessage?.value) return errorMessage.value

    // Try first message value
    if (response.message?.[0]?.value) return response.message[0].value

    return fallback
}

/**
 * Parsed API message with normalized type
 */
export interface ParsedAPIMessage {
    type: 'error' | 'warning' | 'info' | 'success'
    key: string
    message: string
}

/**
 * Parse API messages grouped by type
 */
export function parseAPIMessages(response: APIResponse): ParsedAPIMessage[] {
    if (!response.message || !Array.isArray(response.message)) {
        return []
    }

    return response.message
        .filter((msg) => msg.value)
        .map((msg) => {
            const rawType = String(msg.type || 'ERROR').toUpperCase()
            const type: ParsedAPIMessage['type'] =
                rawType === 'WARNING'
                    ? 'warning'
                    : rawType === 'INFO'
                      ? 'info'
                      : rawType === 'SUCCESS'
                        ? 'success'
                        : 'error'

            return {
                type,
                key: msg.key || 'Message',
                message: msg.value,
            }
        })
}

/**
 * Check if API response has specific message type
 */
export function hasMessageType(
    response: APIResponse,
    messageType: 'error' | 'warning' | 'info' | 'success'
): boolean {
    const messages = parseAPIMessages(response)
    return messages.some((msg) => msg.type === messageType)
}

/**
 * Get messages of specific type from API response
 */
export function getMessagesByType(
    response: APIResponse,
    messageType: 'error' | 'warning' | 'info' | 'success'
): ParsedAPIMessage[] {
    return parseAPIMessages(response).filter((msg) => msg.type === messageType)
}

/**
 * Extract error message strings from caught axios error
 * Works with GenericAPIResponse structure from backend
 *
 * @param error - The caught error (typically from axios catch block)
 * @returns Array of error message strings (values from message array)
 *
 * @example
 * try {
 *   await apiClient.post(endpoint, data);
 * } catch (error) {
 *   const errorDetails = extractApiErrorMessages(error);
 *   feedbackModal.error({
 *     title: 'Error',
 *     message: 'Operation failed',
 *     details: errorDetails.length > 0 ? errorDetails : undefined,
 *   });
 * }
 */
export function extractApiErrorMessages(error: unknown): string[] {
    const axiosError = error as {
        response?: {
            data?: APIResponse
        }
    }

    const messages = axiosError?.response?.data?.message

    if (!messages || !Array.isArray(messages)) {
        return []
    }

    return messages
        .filter(
            (m) =>
                !m.key || !HIDDEN_API_MESSAGE_KEYS.includes(m.key.toLowerCase())
        )
        .map((m) => m.value)
        .filter((v): v is string => typeof v === 'string' && v.length > 0)
}
