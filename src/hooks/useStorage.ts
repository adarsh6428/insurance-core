import logger from '@/utils/logger'

export type StorageType = 'session' | 'local'

const isBrowser = (): boolean => typeof window !== 'undefined'

const resolveStorage = (type: StorageType): Storage => {
    if (!isBrowser()) {
        throw new Error('Storage is not available on the server')
    }

    return type === 'local' ? window.sessionStorage : window.sessionStorage
}

export const useStorage = (defaultType: StorageType = 'session') => {
    const setData = <T>(
        key: string,
        value: T,
        type: StorageType = defaultType
    ): void => {
        try {
            const storage = resolveStorage(type)
            storage.setItem(key, JSON.stringify(value))
        } catch (error) {
            logger.error('Storage', `setData (${type}) ${key}`, error)
        }
    }

    const getData = <T>(
        key: string,
        defaultValue: T | null = null,
        type: StorageType = defaultType
    ): T | null => {
        try {
            const storage = resolveStorage(type)
            const item = storage.getItem(key)

            if (item === null) return defaultValue
            return JSON.parse(item) as T
        } catch (error) {
            logger.error('Storage', `getData (${type}) ${key}`, error)
            return defaultValue
        }
    }

    const updateObject = <T extends Record<string, any>>(
        key: string,
        partialValue: Partial<T>,
        type: StorageType = defaultType
    ): void => {
        try {
            const existing = getData<T>(key, {} as T, type) || ({} as T)

            if (typeof existing !== 'object' || Array.isArray(existing)) {
                logger.warn(
                    'Storage',
                    `updateObject: Value for "${key}" is not an object`
                )
                return
            }

            const updatedValue = {
                ...existing,
                ...partialValue,
            }

            setData(key, updatedValue, type)
        } catch (error) {
            logger.error('Storage', `updateObject (${type}) ${key}`, error)
        }
    }

    const removeData = (key: string, type: StorageType = defaultType): void => {
        try {
            const storage = resolveStorage(type)
            storage.removeItem(key)
        } catch (error) {
            logger.error('Storage', `removeData (${type}) ${key}`, error)
        }
    }

    const clearAll = (type: StorageType = defaultType): void => {
        try {
            const storage = resolveStorage(type)
            storage.clear()
        } catch (error) {
            logger.error('Storage', `clearAll (${type})`, error)
        }
    }

    return Object.freeze({
        setData,
        getData,
        updateObject,
        removeData,
        clearAll,
    })
}

// Create a storage utility instance for non-React contexts
export const storage = useStorage('session')
