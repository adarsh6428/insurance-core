/**
 * CustomThemeModal Component
 *
 * Modal for creating and managing custom themes.
 * Features:
 * - Color pickers for primary and secondary colors
 * - Live theme preview
 * - Save/edit/delete custom themes
 * - sessionStorage persistence
 */

import React, { useState, useCallback, useMemo, useEffect } from 'react'
import { clsx } from 'clsx'
import {
    Palette,
    Save,
    Trash2,
    Edit2,
    Plus,
    RotateCcw,
    Sparkles,
} from 'lucide-react'
import { logger } from '@/utils/logger'
import { useTranslation } from '@/context/LanguageContext'
import { Button, IconButton } from './Button'
import { Modal } from './Modal'
import { ColorPicker } from './ColorPicker'
import { ThemePreview } from './ThemePreview'
import {
    generateColorShades,
    PRESET_COLORS,
    type ColorShades,
} from '@/utils/colorUtils'

// ============================================================================
// Types
// ============================================================================

export interface CustomTheme {
    id: string
    name: string
    primaryColor: string
    secondaryColor: string
    primaryShades: ColorShades
    secondaryShades: ColorShades
    createdAt: number
    updatedAt: number
}

interface CustomThemesStorage {
    themes: CustomTheme[]
    activeCustomId: string | null
}

export interface CustomThemeModalProps {
    isOpen: boolean
    onClose: () => void
    /** Callback when a theme is applied */
    onApplyTheme: (theme: CustomTheme) => void
    /** Currently active custom theme ID (if any) */
    activeThemeId?: string | null
}

// ============================================================================
// Storage Constants
// ============================================================================

const STORAGE_KEY = 'custom-themes'

const DEFAULT_COLORS = {
    primary: '#3b82f6', // Blue
    secondary: '#f59e0b', // Amber
}

// ============================================================================
// Storage Utilities
// ============================================================================

function loadCustomThemes(): CustomThemesStorage {
    try {
        const stored = sessionStorage.getItem(STORAGE_KEY)
        if (stored) {
            return JSON.parse(stored)
        }
    } catch (error) {
        logger.error('CustomThemeModal', 'Failed to load custom themes', error)
    }
    return { themes: [], activeCustomId: null }
}

function saveCustomThemes(storage: CustomThemesStorage): void {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(storage))
    } catch (error) {
        logger.error('CustomThemeModal', 'Failed to save custom themes', error)
    }
}

// ============================================================================
// Component
// ============================================================================

export const CustomThemeModal: React.FC<CustomThemeModalProps> = ({
    isOpen,
    onClose,
    onApplyTheme,
    activeThemeId,
}) => {
    const { t } = useTranslation()

    // State
    const [savedThemes, setSavedThemes] = useState<CustomTheme[]>([])
    const [editingTheme, setEditingTheme] = useState<CustomTheme | null>(null)
    const [themeName, setThemeName] = useState('')
    const [primaryColor, setPrimaryColor] = useState(DEFAULT_COLORS.primary)
    const [secondaryColor, setSecondaryColor] = useState(
        DEFAULT_COLORS.secondary
    )
    const [nameError, setNameError] = useState('')

    // Load themes on mount
    useEffect(() => {
        if (isOpen) {
            const storage = loadCustomThemes()
            setSavedThemes(storage.themes)
        }
    }, [isOpen])

    // Reset form when opening
    useEffect(() => {
        if (isOpen) {
            resetForm()
        }
    }, [isOpen])

    // Reset form to defaults
    const resetForm = useCallback(() => {
        setEditingTheme(null)
        setThemeName('')
        setPrimaryColor(DEFAULT_COLORS.primary)
        setSecondaryColor(DEFAULT_COLORS.secondary)
        setNameError('')
    }, [])

    // Generate a unique ID
    const generateId = useCallback(() => {
        return `custom-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
    }, [])

    // Validate theme name
    const validateName = useCallback(
        (name: string): boolean => {
            if (!name.trim()) {
                setNameError(t('theme.nameRequired', 'Theme name is required'))
                return false
            }
            if (name.length > 30) {
                setNameError(
                    t(
                        'theme.nameTooLong',
                        'Theme name must be 30 characters or less'
                    )
                )
                return false
            }
            // Check for duplicate names (excluding current editing theme)
            const duplicate = savedThemes.find(
                (theme) =>
                    theme.name.toLowerCase() === name.toLowerCase() &&
                    theme.id !== editingTheme?.id
            )
            if (duplicate) {
                setNameError(
                    t(
                        'theme.nameDuplicate',
                        'A theme with this name already exists'
                    )
                )
                return false
            }
            setNameError('')
            return true
        },
        [savedThemes, editingTheme, t]
    )

    // Save theme
    const handleSave = useCallback(() => {
        if (!validateName(themeName)) return

        const now = Date.now()
        const newTheme: CustomTheme = {
            id: editingTheme?.id || generateId(),
            name: themeName.trim(),
            primaryColor,
            secondaryColor,
            primaryShades: generateColorShades(primaryColor),
            secondaryShades: generateColorShades(secondaryColor),
            createdAt: editingTheme?.createdAt || now,
            updatedAt: now,
        }

        let updatedThemes: CustomTheme[]
        if (editingTheme) {
            updatedThemes = savedThemes.map((theme) =>
                theme.id === editingTheme.id ? newTheme : theme
            )
        } else {
            updatedThemes = [...savedThemes, newTheme]
        }

        // Save to storage
        const storage = loadCustomThemes()
        storage.themes = updatedThemes
        saveCustomThemes(storage)

        setSavedThemes(updatedThemes)
        resetForm()
    }, [
        themeName,
        primaryColor,
        secondaryColor,
        editingTheme,
        savedThemes,
        validateName,
        generateId,
        resetForm,
    ])

    // Edit theme
    const handleEdit = useCallback((theme: CustomTheme) => {
        setEditingTheme(theme)
        setThemeName(theme.name)
        setPrimaryColor(theme.primaryColor)
        setSecondaryColor(theme.secondaryColor)
        setNameError('')
    }, [])

    // Delete theme
    const handleDelete = useCallback(
        (themeId: string) => {
            const updatedThemes = savedThemes.filter(
                (theme) => theme.id !== themeId
            )

            // Update storage
            const storage = loadCustomThemes()
            storage.themes = updatedThemes
            if (storage.activeCustomId === themeId) {
                storage.activeCustomId = null
            }
            saveCustomThemes(storage)

            setSavedThemes(updatedThemes)

            // If we were editing this theme, reset form
            if (editingTheme?.id === themeId) {
                resetForm()
            }
        },
        [savedThemes, editingTheme, resetForm]
    )

    // Apply theme
    const handleApply = useCallback(
        (theme: CustomTheme) => {
            // Update storage with active theme
            const storage = loadCustomThemes()
            storage.activeCustomId = theme.id
            saveCustomThemes(storage)

            onApplyTheme(theme)
            onClose()
        },
        [onApplyTheme, onClose]
    )

    // Create and apply new theme
    const handleCreateAndApply = useCallback(() => {
        if (!validateName(themeName)) return

        const now = Date.now()
        const newTheme: CustomTheme = {
            id: editingTheme?.id || generateId(),
            name: themeName.trim(),
            primaryColor,
            secondaryColor,
            primaryShades: generateColorShades(primaryColor),
            secondaryShades: generateColorShades(secondaryColor),
            createdAt: editingTheme?.createdAt || now,
            updatedAt: now,
        }

        let updatedThemes: CustomTheme[]
        if (editingTheme) {
            updatedThemes = savedThemes.map((theme) =>
                theme.id === editingTheme.id ? newTheme : theme
            )
        } else {
            updatedThemes = [...savedThemes, newTheme]
        }

        // Save to storage and set as active
        const storage: CustomThemesStorage = {
            themes: updatedThemes,
            activeCustomId: newTheme.id,
        }
        saveCustomThemes(storage)

        setSavedThemes(updatedThemes)
        onApplyTheme(newTheme)
        onClose()
    }, [
        themeName,
        primaryColor,
        secondaryColor,
        editingTheme,
        savedThemes,
        validateName,
        generateId,
        onApplyTheme,
        onClose,
    ])

    // Check if form is valid
    const isFormValid = useMemo(() => {
        return themeName.trim().length > 0 && themeName.length <= 30
    }, [themeName])

    // Check if colors have changed from editing theme
    const hasChanges = useMemo(() => {
        if (!editingTheme) return themeName.trim().length > 0
        return (
            editingTheme.name !== themeName ||
            editingTheme.primaryColor !== primaryColor ||
            editingTheme.secondaryColor !== secondaryColor
        )
    }, [editingTheme, themeName, primaryColor, secondaryColor])

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t('theme.createCustom', 'Create Custom Theme')}
            subtitle={t('theme.customDesc', 'Define your own brand colors')}
            icon={<Palette className="w-5 h-5" />}
            size="lg"
            variant="elevated"
            stickyHeader
            stickyFooter
            footer={
                <div className="flex flex-col sm:flex-row gap-3 sm:justify-between">
                    {/* Reset Button */}
                    <Button
                        variant="ghost"
                        onClick={resetForm}
                        icon={<RotateCcw className="w-4 h-4" />}
                        className="rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                        {t('theme.resetToDefault', 'Reset')}
                    </Button>

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                        <Button
                            variant="outline"
                            onClick={handleSave}
                            disabled={!isFormValid || !hasChanges}
                            icon={<Save className="w-4 h-4" />}
                            className={clsx(
                                'rounded-xl',
                                'border-2 border-primary-200 dark:border-primary-700',
                                'text-primary-700 dark:text-primary-300',
                                'hover:bg-primary-50 dark:hover:bg-primary-900-30'
                            )}
                        >
                            {editingTheme
                                ? t('theme.update', 'Update')
                                : t('theme.saveTheme', 'Save')}
                        </Button>

                        <Button
                            variant="primary"
                            onClick={handleCreateAndApply}
                            disabled={!isFormValid}
                            icon={<Sparkles className="w-4 h-4" />}
                            className="rounded-xl"
                        >
                            {t('theme.apply', 'Apply Theme')}
                        </Button>
                    </div>
                </div>
            }
        >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left Column - Color Selection */}
                <div className="space-y-6">
                    {/* Theme Name */}
                    <div className="space-y-2">
                        <label
                            htmlFor="theme-name"
                            className="block text-sm font-semibold text-slate-700 dark:text-slate-300"
                        >
                            {t('theme.themeName', 'Theme Name')}
                        </label>
                        <input
                            id="theme-name"
                            type="text"
                            value={themeName}
                            onChange={(e) => {
                                setThemeName(e.target.value)
                                if (nameError) validateName(e.target.value)
                            }}
                            onBlur={() => validateName(themeName)}
                            placeholder={t(
                                'theme.namePlaceholder',
                                'My Custom Theme'
                            )}
                            maxLength={30}
                            className={clsx(
                                'w-full px-4 py-2.5 rounded-xl',
                                'bg-white dark:bg-slate-800',
                                'border-2 transition-all duration-200',
                                'text-sm font-medium',
                                'text-slate-800 dark:text-slate-200',
                                'placeholder:text-slate-400 dark:placeholder:text-slate-500',
                                'focus:outline-hidden',
                                nameError
                                    ? 'border-red-300 dark:border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                                    : 'border-slate-200 dark:border-slate-600 focus:border-primary-500 focus:ring-2 focus:ring-primary-500-20'
                            )}
                        />
                        {nameError && (
                            <p className="text-sm text-red-600 dark:text-red-400">
                                {nameError}
                            </p>
                        )}
                    </div>

                    {/* Primary Color Picker */}
                    <ColorPicker
                        label={t('theme.primaryColor', 'Primary Color')}
                        value={primaryColor}
                        onChange={setPrimaryColor}
                        presetColors={PRESET_COLORS.primary}
                    />

                    {/* Secondary Color Picker */}
                    <ColorPicker
                        label={t('theme.secondaryColor', 'Accent Color')}
                        value={secondaryColor}
                        onChange={setSecondaryColor}
                        presetColors={PRESET_COLORS.secondary}
                    />
                </div>

                {/* Right Column - Preview & Saved Themes */}
                <div className="space-y-6">
                    {/* Live Preview */}
                    <ThemePreview
                        primaryColor={primaryColor}
                        secondaryColor={secondaryColor}
                        themeName={themeName || t('theme.untitled', 'Untitled')}
                    />

                    {/* Saved Themes */}
                    {savedThemes.length > 0 && (
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                    {t('theme.savedThemes', 'Saved Themes')}
                                </span>
                                <span className="text-xs text-slate-400 dark:text-slate-500">
                                    {savedThemes.length}{' '}
                                    {savedThemes.length === 1
                                        ? 'theme'
                                        : 'themes'}
                                </span>
                            </div>

                            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                {savedThemes.map((theme) => (
                                    <div
                                        key={theme.id}
                                        className={clsx(
                                            'flex items-center gap-3 p-3 rounded-xl',
                                            'border transition-all duration-200',
                                            activeThemeId === theme.id
                                                ? 'border-primary-300 dark:border-primary-600 bg-primary-50-50 dark:bg-primary-900-20'
                                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
                                        )}
                                    >
                                        {/* Color Swatches */}
                                        <div className="flex -space-x-1.5 shrink-0">
                                            <div
                                                className="w-6 h-6 rounded-full border-2 border-white dark:border-slate-700 shadow-xs"
                                                style={{
                                                    backgroundColor:
                                                        theme.primaryColor,
                                                }}
                                                title="Primary"
                                            />
                                            <div
                                                className="w-6 h-6 rounded-full border-2 border-white dark:border-slate-700 shadow-xs"
                                                style={{
                                                    backgroundColor:
                                                        theme.secondaryColor,
                                                }}
                                                title="Secondary"
                                            />
                                        </div>

                                        {/* Theme Info */}
                                        <div className="flex-1 min-w-0">
                                            <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                                                {theme.name}
                                            </div>
                                            {activeThemeId === theme.id && (
                                                <span className="text-[10px] font-medium text-primary-600 dark:text-primary-400 uppercase">
                                                    {t(
                                                        'theme.active',
                                                        'Active'
                                                    )}
                                                </span>
                                            )}
                                        </div>

                                        {/* Actions */}
                                        <div className="flex items-center gap-1">
                                            <IconButton
                                                variant="ghost"
                                                size="xs"
                                                onClick={() =>
                                                    handleEdit(theme)
                                                }
                                                className={clsx(
                                                    'rounded-lg',
                                                    'text-slate-400 hover:text-slate-600',
                                                    'dark:text-slate-500 dark:hover:text-slate-300',
                                                    'hover:bg-slate-100 dark:hover:bg-slate-700'
                                                )}
                                                title={t('theme.edit', 'Edit')}
                                                aria-label={t(
                                                    'theme.edit',
                                                    'Edit'
                                                )}
                                                icon={
                                                    <Edit2 className="w-4 h-4" />
                                                }
                                            />
                                            <IconButton
                                                variant="ghost"
                                                size="xs"
                                                onClick={() =>
                                                    handleDelete(theme.id)
                                                }
                                                className={clsx(
                                                    'rounded-lg',
                                                    'text-slate-400 hover:text-red-600',
                                                    'dark:text-slate-500 dark:hover:text-red-400',
                                                    'hover:bg-red-50 dark:hover:bg-red-900/20'
                                                )}
                                                title={t(
                                                    'theme.deleteTheme',
                                                    'Delete'
                                                )}
                                                aria-label={t(
                                                    'theme.deleteTheme',
                                                    'Delete'
                                                )}
                                                icon={
                                                    <Trash2 className="w-4 h-4" />
                                                }
                                            />
                                            {activeThemeId !== theme.id && (
                                                <Button
                                                    variant="ghost"
                                                    size="xs"
                                                    onClick={() =>
                                                        handleApply(theme)
                                                    }
                                                    className={clsx(
                                                        'rounded-lg ml-1',
                                                        'bg-primary-100 dark:bg-primary-900-30',
                                                        'text-primary-700 dark:text-primary-300',
                                                        'hover:bg-primary-200 dark:hover:bg-primary-900-50'
                                                    )}
                                                >
                                                    {t('theme.use', 'Use')}
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Empty State for New Users */}
                    {savedThemes.length === 0 && (
                        <div className="text-center py-8 px-4 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                            <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                <Plus className="w-6 h-6 text-slate-400 dark:text-slate-500" />
                            </div>
                            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                                {t('theme.noThemes', 'No saved themes yet')}
                            </p>
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                                {t(
                                    'theme.createFirst',
                                    'Create your first custom theme above'
                                )}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </Modal>
    )
}

// ============================================================================
// Export Utilities for ThemeSwitcher
// ============================================================================

export { loadCustomThemes, saveCustomThemes, STORAGE_KEY }

CustomThemeModal.displayName = 'CustomThemeModal'

export default CustomThemeModal
