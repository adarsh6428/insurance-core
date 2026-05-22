/**
 * Toast utility for showing notifications
 * Uses the custom Toast component via UI store
 * Drop-in replacement for react-toastify
 */
import { useUIStore } from '@/store'

type ToastType = 'success' | 'error' | 'warning' | 'info'

/** API response object format: {key, value, type} */
interface ApiResponseMessage {
    key?: string
    value?: string
    type?: string | null
    message?: string
}

/**
 * Map API response type to toast type
 * API types: ERROR, SUCCESS, INFO, WARNING (or null → error)
 */
function mapApiTypeToToastType(apiType: string | null | undefined): ToastType {
    if (!apiType) return 'error' // null/undefined defaults to error

    const normalized = String(apiType).toUpperCase()
    switch (normalized) {
        case 'SUCCESS':
            return 'success'
        case 'INFO':
            return 'info'
        case 'WARNING':
            return 'warning'
        case 'ERROR':
        default:
            return 'error'
    }
}

/**
 * Convert message to string (handles objects from API responses)
 */
function toStringMessage(message: unknown): string {
    if (typeof message === 'string') {
        return message
    }
    if (message instanceof Error) {
        return message.message
    }
    if (typeof message === 'object' && message !== null) {
        const obj = message as ApiResponseMessage
        // Handle API response format: {key, value, type}
        if (obj.value && typeof obj.value === 'string') {
            return obj.value
        }
        // Handle standard error format: {message: '...'}
        if (obj.message && typeof obj.message === 'string') {
            return obj.message
        }
        // Fallback to JSON string for debugging
        try {
            return JSON.stringify(message)
        } catch {
            return 'An error occurred'
        }
    }
    return String(message)
}

/**
 * Show a toast notification
 * Can be called from anywhere (components, services, utils)
 */
function showToastMessage(
    message: unknown,
    type: ToastType,
    duration?: number
) {
    const { showToast } = useUIStore.getState()
    const strMessage = toStringMessage(message)
    showToast(strMessage, type, duration)
}

/** Keys that contain internal/debug info and should not be shown to users */
export const HIDDEN_API_MESSAGE_KEYS = ['stacktrace', 'innerexception']

/**
 * Check if a message should be hidden from toast display
 */
function shouldHideMessage(response: ApiResponseMessage): boolean {
    if (!response.key) return false
    return HIDDEN_API_MESSAGE_KEYS.includes(response.key.toLowerCase())
}

/**
 * Show toast from API response object
 * Automatically extracts message from 'value' and type from 'type'
 * Filters out internal messages like StackTrace
 */
function showApiResponseToast(response: ApiResponseMessage, duration?: number) {
    // Don't show internal/debug messages like StackTrace
    if (shouldHideMessage(response)) {
        return
    }

    const message = response.value || response.message || 'An error occurred'
    const type = mapApiTypeToToastType(response.type)
    const { showToast } = useUIStore.getState()
    showToast(message, type, duration)
}

/**
 * Toast API - matches react-toastify interface for easy migration
 *
 * Usage:
 * - toast.success('Message') - Show success toast
 * - toast.error('Message') - Show error toast
 * - toast.fromApiResponse({key, value, type}) - Auto-detect type from API response
 * - toast.fromApiResponses([{key, value, type}, ...]) - Show multiple toasts from API array
 */
export const toast = {
    success: (message: unknown, duration?: number) =>
        showToastMessage(message, 'success', duration),
    error: (message: unknown, duration?: number) =>
        showToastMessage(message, 'error', duration),
    warning: (message: unknown, duration?: number) =>
        showToastMessage(message, 'warning', duration),
    info: (message: unknown, duration?: number) =>
        showToastMessage(message, 'info', duration),

    /**
     * Show toast from API response object
     * Automatically extracts message from 'value' and type from 'type'
     * @example toast.fromApiResponse({key: 'SomeService', value: 'Error message', type: 'ERROR'})
     */
    fromApiResponse: (response: ApiResponseMessage, duration?: number) => {
        showApiResponseToast(response, duration)
    },

    /**
     * Show multiple toasts from API response array
     * Each item is shown as a separate toast with its own type
     * @example toast.fromApiResponses([{key, value, type: 'ERROR'}, {key, value, type: 'SUCCESS'}])
     */
    fromApiResponses: (responses: ApiResponseMessage[], duration?: number) => {
        responses.forEach((response, index) => {
            // Stagger toasts slightly so they stack nicely
            setTimeout(
                () => showApiResponseToast(response, duration),
                index * 100
            )
        })
    },
}

export type { ApiResponseMessage }
export default toast
