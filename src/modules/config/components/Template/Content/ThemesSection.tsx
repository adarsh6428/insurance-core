import {
    UploadCloud,
    Image as ImageIcon,
    Trash2,
    Save,
    Palette,
    X,
    Copy,
    Check,
    Pencil,
} from 'lucide-react'
import React, { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { clsx } from 'clsx'

import { Button, IconButton } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import {
    RHFRadio,
    RHFTextInput,
    RHFToggle,
} from '@/components/ui/form-inputs/rhf'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { Modal } from '@/components/ui/Modal'
import { Tabs, TabPanel } from '@/components/ui/Tabs'
import { toast } from '@/utils/toast'

import type {
    IThemesSectionProps,
    IThemeItem,
    IParsedThemeDetails,
} from '../../../types/Template/template.types'
import { useThemesSection } from './useThemesSection'

// ─── Logo Upload Zone ────────────────────────────────────────────────────────

const LogoUploadZone: React.FC<{
    isDragging: boolean
    onDragEnter: (e: React.DragEvent) => void
    onDragLeave: (e: React.DragEvent) => void
    onDragOver: (e: React.DragEvent) => void
    onDrop: (e: React.DragEvent) => void
    onClick: () => void
    t: (key: string, fallback: string) => string
}> = ({
    isDragging,
    onDragEnter,
    onDragLeave,
    onDragOver,
    onDrop,
    onClick,
    t,
}) => (
    <Button
        variant="ghost"
        className={clsx(
            'relative! flex! flex-col! items-center! justify-center! rounded-2xl! border-2! border-dashed! cursor-pointer! transition-all! duration-200! group overflow-hidden! h-auto!',
            'min-h-36! px-6! py-5! w-full!',
            isDragging
                ? 'border-primary-400! bg-primary-50! dark:bg-primary-950/20! dark:border-primary-500!'
                : 'border-slate-200! dark:border-slate-600! bg-gradient-to-br! from-slate-50! to-white! dark:from-slate-800/60! dark:to-slate-800/30! hover:border-primary-300! dark:hover:border-primary-600! hover:from-primary-50/60! hover:to-white! dark:hover:from-slate-800/80!'
        )}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onClick={onClick}
    >
        {/* Background decoration circles */}
        <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-primary-100/30 dark:bg-primary-900/10 blur-xl pointer-events-none" />
        <div className="absolute -bottom-4 -left-4 w-16 h-16 rounded-full bg-slate-200/40 dark:bg-slate-700/20 blur-lg pointer-events-none" />

        {/* Icon */}
        <div
            className={clsx(
                'relative mb-3 rounded-2xl p-3 transition-all duration-200',
                isDragging
                    ? 'bg-primary-100 dark:bg-primary-900/40 scale-110'
                    : 'bg-white dark:bg-slate-700 shadow-md shadow-slate-200/80 dark:shadow-black/20 group-hover:scale-105 group-hover:shadow-lg group-hover:bg-primary-50 dark:group-hover:bg-slate-600'
            )}
        >
            <UploadCloud
                className={clsx(
                    'w-8 h-8 transition-colors duration-200',
                    isDragging
                        ? 'text-primary-500 dark:text-primary-400'
                        : 'text-slate-400 group-hover:text-primary-500 dark:text-slate-400 dark:group-hover:text-primary-400'
                )}
            />
        </div>

        {/* Text */}
        <p className="text-sm text-slate-600 dark:text-slate-300 text-center font-medium">
            <span className="text-primary-600 dark:text-primary-400 font-semibold underline underline-offset-2 decoration-dotted">
                {t('documents.clickToUpload', 'Click to upload')}
            </span>
            <span className="text-slate-400 dark:text-slate-500 font-normal">
                {' '}
                {t('documents.orDragDrop', 'or drag and drop')}
            </span>
        </p>

        <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
            JPG, PNG · Max 2MB
        </p>

        {/* Drag active overlay */}
        {isDragging && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-primary-50/80 dark:bg-primary-950/50 backdrop-blur-sm rounded-2xl">
                <UploadCloud className="w-10 h-10 text-primary-500 dark:text-primary-400 animate-bounce" />
                <span className="text-sm font-bold text-primary-600 dark:text-primary-400">
                    {t('documents.dropHere', 'Drop to upload')}
                </span>
            </div>
        )}
    </Button>
)

// ─── Logo Preview ─────────────────────────────────────────────────────────────

const LogoPreview: React.FC<{
    previewUrl: string | null
    t: (key: string, fallback: string) => string
}> = ({ previewUrl, t }) => (
    <div className="flex flex-col h-full">
        <div className="flex-1 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-700/60 border border-slate-200 dark:border-slate-600 p-3 min-h-36">
            {previewUrl ? (
                <img
                    src={previewUrl}
                    alt={t(
                        'config.template.content.themes.partnerLogo',
                        'Partner Logo'
                    )}
                    className="max-w-full max-h-28 object-contain drop-shadow-sm"
                />
            ) : (
                <div className="flex flex-col items-center gap-2 text-slate-300 dark:text-slate-600">
                    <ImageIcon className="w-10 h-10" />
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                        {t(
                            'config.template.content.themes.noLogo',
                            'No logo uploaded'
                        )}
                    </span>
                </div>
            )}
        </div>
    </div>
)

// ─── Logo Tab Content ─────────────────────────────────────────────────────────

const LogoTabContent: React.FC<{
    fileInputRef: React.MutableRefObject<HTMLInputElement | null>
    previewUrl: string | null
    isDragging: boolean
    isSaving: boolean
    isDeleting: boolean
    handleFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void
    handleDragEnter: (e: React.DragEvent) => void
    handleDragLeave: (e: React.DragEvent) => void
    handleDragOver: (e: React.DragEvent) => void
    handleDrop: (e: React.DragEvent) => void
    handleClickUpload: () => void
    handleDelete: () => void
    handleSave: () => void
    t: (key: string, fallback: string) => string
    logoPositionOptions: { value: string; label: string }[]
}> = ({
    fileInputRef,
    previewUrl,
    isDragging,
    isSaving,
    isDeleting,
    handleFileSelect,
    handleDragEnter,
    handleDragLeave,
    handleDragOver,
    handleDrop,
    handleClickUpload,
    handleDelete,
    handleSave,
    t,
    logoPositionOptions,
}) => (
    <div className="space-y-4">
        {/* Section label */}
        <div className="flex items-center gap-2">
            <div className="w-1 h-5 rounded-full bg-primary-500" />
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                {t(
                    'config.template.content.themes.uploadLogo',
                    'Upload Partner Logo'
                )}
            </h3>
        </div>

        {/* Upload + Preview row */}
        <div className="grid grid-cols-5 gap-5">
            {/* Upload Zone */}
            <div className="col-span-3">
                <LogoUploadZone
                    isDragging={isDragging}
                    onDragEnter={handleDragEnter}
                    onDragLeave={handleDragLeave}
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    onClick={handleClickUpload}
                    t={t}
                />
                <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    accept=".jpg,.jpeg,.png"
                    onChange={handleFileSelect}
                />
            </div>

            {/* Preview Panel */}
            <div className="col-span-2">
                <LogoPreview previewUrl={previewUrl} t={t} />
            </div>
        </div>

        {/* Divider */}
        <div className="border-t border-slate-100 dark:border-slate-700/60" />

        {/* Logo Position */}
        <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl px-4 py-3 border border-slate-100 dark:border-slate-700/50">
            <RHFRadio
                name="isbeforemainlogo"
                label={t(
                    'config.template.content.themes.logoPosition',
                    'Partner Logo Position'
                )}
                options={logoPositionOptions}
                orientation="horizontal"
            />
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-1">
            <p className="text-xs text-slate-400 dark:text-slate-500">
                {t(
                    'config.template.content.themes.logoHint',
                    'Accepted formats: JPG, JPEG, PNG'
                )}
            </p>
            <div className="flex items-center gap-2.5">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDelete}
                    disabled={isSaving || !previewUrl}
                    loading={isDeleting}
                    className="gap-1.5"
                >
                    <Trash2 className="w-3.5 h-3.5" />
                    {t('common.delete', 'Delete')}
                </Button>
                <Button
                    variant="primary"
                    size="sm"
                    onClick={handleSave}
                    loading={isSaving}
                    disabled={isDeleting}
                    className="gap-1.5 bg-orange-500 hover:bg-orange-600 border-orange-500 hover:border-orange-600"
                >
                    <Save className="w-3.5 h-3.5" />
                    {t('common.save', 'Save')}
                </Button>
            </div>
        </div>
    </div>
)

// ─── Color Chip ──────────────────────────────────────────────────────────────

const ColorChip: React.FC<{
    label: string
    color: string
    onChange?: (newColor: string) => void
    onRemove?: () => void
}> = ({ label, color, onChange, onRemove }) => {
    const colorInputRef = React.useRef<HTMLInputElement>(null)

    const handleChipClick = () => {
        colorInputRef.current?.click()
    }

    return (
        <Button
            variant="outline"
            className={clsx(
                'group relative flex items-center gap-3 h-auto! w-full! justify-start!',
                'rounded-xl! p-3! border-slate-200! dark:border-slate-700!',
                'bg-white! dark:bg-slate-800!',
                'transition-all duration-200',
                'hover:shadow-md! hover:border-primary-300! dark:hover:border-primary-600!',
                'hover:-translate-y-0.5!'
            )}
            onClick={handleChipClick}
        >
            {/* Color swatch */}
            <div
                className={clsx(
                    'w-11 h-11 shrink-0',
                    'ring-1 ring-black/5 dark:ring-white/10',
                    'shadow-sm transition-transform duration-200',
                    'group-hover:scale-110 group-hover:shadow-md'
                )}
                style={{ backgroundColor: color }}
            />
            {/* Label + hex */}
            <div className="flex flex-col min-w-0 flex-1 text-left">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate leading-tight">
                    {label}
                </span>
                <span className="text-xs font-mono text-slate-400 dark:text-slate-500 uppercase mt-0.5">
                    {color}
                </span>
            </div>
            {/* Hidden native color picker */}
            <Input
                ref={colorInputRef}
                type="color"
                value={color}
                onChange={(e) => onChange?.(e.target.value)}
                wrapperClassName="sr-only"
                tabIndex={-1}
                aria-label={`Pick color for ${label}`}
            />
            {/* Remove button */}
            {onRemove ? (
                <IconButton
                    aria-label="Remove color"
                    icon={<X className="w-3 h-3" />}
                    onClick={(e: React.MouseEvent) => {
                        e.stopPropagation()
                        onRemove()
                    }}
                    className={clsx(
                        'absolute -top-1.5 -right-1.5 w-5! h-5! p-0! rounded-full!',
                        'bg-slate-400 hover:bg-red-500 text-white border-0',
                        'transition-all duration-200',
                        'opacity-0 group-hover:opacity-100',
                        'scale-75 group-hover:scale-100'
                    )}
                />
            ) : null}
        </Button>
    )
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Convert camelCase key like "bodyfontsize" to "Body Font Size" */
const formatLabel = (key: string): string =>
    key
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/fontsize$/i, ' Font Size')
        .replace(/fontfamily$/i, ' Font Family')
        .replace(/^\w/, (c) => c.toUpperCase())
        .replace(/\s+/g, ' ')
        .trim()

// ─── JSON Preview Panel ──────────────────────────────────────────────────────

const JsonPreviewPanel: React.FC<{
    mainColors: Record<string, string>
    commonColors: Record<string, string>
    t: (key: string, fallback: string) => string
}> = ({ mainColors, commonColors, t }) => {
    const [isCopied, setIsCopied] = useState(false)

    const jsonData = {
        color: {
            ...mainColors,
            common: commonColors,
        },
    }

    const jsonString = JSON.stringify(jsonData, null, 4)

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(jsonString)
            setIsCopied(true)
            setTimeout(() => setIsCopied(false), 2000)
        } catch (error) {
            console.error('Failed to copy JSON to clipboard:', error)
            toast.error(
                t(
                    'config.template.content.themes.copyFailed',
                    'Failed to copy JSON to clipboard'
                )
            )
        }
    }

    return (
        <div className="w-96 shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {t(
                        'config.template.content.themes.jsonPreview',
                        'JSON Preview'
                    )}
                </h3>
                <IconButton
                    aria-label={isCopied ? 'Copied' : 'Copy JSON'}
                    icon={
                        isCopied ? (
                            <Check className="w-4 h-4 text-emerald-500" />
                        ) : (
                            <Copy className="w-4 h-4" />
                        )
                    }
                    onClick={handleCopy}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                />
            </div>
            <pre className="p-4 text-xs font-mono text-emerald-600 dark:text-emerald-400 overflow-auto max-h-150 bg-slate-50 dark:bg-slate-900/50">
                {jsonString}
            </pre>
        </div>
    )
}

// ─── Save Theme Code Modal ───────────────────────────────────────────────────

const themeCodeSchema = (isCustomizedMode: boolean, currentThemeCode: string) =>
    z.object({
        themeCode: z
            .string()
            .trim()
            .min(1, 'Theme code is required')
            .refine(
                (val) => !isCustomizedMode || val !== currentThemeCode,
                'Please enter a new theme code'
            ),
    })

type ThemeCodeFormData = z.infer<ReturnType<typeof themeCodeSchema>>

const DEFAULT_THEME_CODE_VALUES: ThemeCodeFormData = { themeCode: '' }

const SaveThemeCodeModal: React.FC<{
    isOpen: boolean
    onClose: () => void
    currentThemeCode: string
    isCustomizedMode: boolean
    isSaving: boolean
    onSave: (themeCode: string) => void
    t: (key: string, fallback: string) => string
}> = ({
    isOpen,
    onClose,
    currentThemeCode,
    isCustomizedMode,
    isSaving,
    onSave,
    t,
}) => {
    const form = useForm<ThemeCodeFormData>({
        resolver: zodResolver(
            themeCodeSchema(isCustomizedMode, currentThemeCode)
        ),
        defaultValues: DEFAULT_THEME_CODE_VALUES,
    })

    React.useEffect(() => {
        if (isOpen) {
            form.reset({ themeCode: currentThemeCode })
        }
    }, [isOpen, currentThemeCode, form])

    const onValid = (data: ThemeCodeFormData) => {
        onSave(data.themeCode)
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t('config.template.content.themes.themeCode', 'Theme Code')}
            size="sm"
            footer={
                <div className="flex justify-end">
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={form.handleSubmit(onValid)}
                        loading={isSaving}
                        className="bg-orange-500 hover:bg-orange-600 border-orange-500 hover:border-orange-600"
                    >
                        {t(
                            'config.template.content.themes.saveThemeCode',
                            'Save Theme Code'
                        )}
                    </Button>
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="space-y-2">
                    <RHFTextInput
                        name="themeCode"
                        label=""
                        placeholder={
                            isCustomizedMode
                                ? t(
                                      'config.template.content.themes.enterNewThemeCode',
                                      'Enter new theme code'
                                  )
                                : currentThemeCode
                        }
                    />
                    {isCustomizedMode && (
                        <p className="text-xs text-amber-600 dark:text-amber-400">
                            {t(
                                'config.template.content.themes.customizeHint',
                                'You are customizing a theme. Please enter a new unique theme code.'
                            )}
                        </p>
                    )}
                </div>
            </FormProvider>
        </Modal>
    )
}

// ─── Choose Theme Modal ──────────────────────────────────────────────────────

const ChooseThemeModal: React.FC<{
    isOpen: boolean
    onClose: () => void
    themes: IThemeItem[]
    isLoading: boolean
    currentThemeCode: string
    onContinue: (theme: IThemeItem) => void
    onCustomize: (theme: IThemeItem) => void
    isContinuing?: boolean
    isCustomizing?: boolean
    t: (key: string, fallback: string) => string
}> = ({
    isOpen,
    onClose,
    themes,
    isLoading,
    currentThemeCode,
    onContinue,
    onCustomize,
    isContinuing,
    isCustomizing,
    t,
}) => {
    const chooseThemeSchema = z.object({
        selectedThemeId: z.string(),
    })

    const form = useForm<z.infer<typeof chooseThemeSchema>>({
        resolver: zodResolver(chooseThemeSchema),
        defaultValues: { selectedThemeId: '' },
    })

    const selectedThemeId = form.watch('selectedThemeId')

    // Auto-select current theme when modal opens
    React.useEffect(() => {
        if (isOpen && themes.length > 0) {
            const current = themes.find(
                (th) => th.themecode === currentThemeCode
            )
            form.reset({ selectedThemeId: current ? String(current.id) : '' })
        }
    }, [isOpen, themes, currentThemeCode, form])

    const selectedTheme =
        themes.find((th) => String(th.id) === selectedThemeId) ?? null

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'config.template.content.themes.chooseYourTheme',
                'Choose your theme'
            )}
            size="xl"
            footer={
                <div className="flex items-center justify-end w-full gap-3">
                    <Button variant="outline" size="sm" onClick={onClose}>
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        disabled={!selectedTheme || isContinuing}
                        loading={isContinuing}
                        onClick={() =>
                            selectedTheme && onContinue(selectedTheme)
                        }
                    >
                        {t(
                            'config.template.content.themes.continue',
                            'Continue'
                        )}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        disabled={!selectedTheme || isCustomizing}
                        loading={isCustomizing}
                        onClick={() =>
                            selectedTheme && onCustomize(selectedTheme)
                        }
                    >
                        {t(
                            'config.template.content.themes.customize',
                            'Customize'
                        )}
                    </Button>
                </div>
            }
        >
            {isLoading ? (
                <SectionLoader />
            ) : themes.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Palette className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-3" />
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'config.template.content.themes.noThemesAvailable',
                            'No themes available'
                        )}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
                    {themes.map((theme) => {
                        const isSelected = selectedThemeId === String(theme.id)
                        const isCurrent = theme.themecode === currentThemeCode

                        return (
                            <Button
                                key={theme.id}
                                variant="ghost"
                                onClick={() =>
                                    form.setValue(
                                        'selectedThemeId',
                                        String(theme.id)
                                    )
                                }
                                className={clsx(
                                    'relative flex! items-center! gap-3! p-3! rounded-xl! border-2! text-left! h-auto! w-full! justify-start!',
                                    'transition-all duration-200',
                                    isSelected
                                        ? 'border-primary-500! bg-primary-50/50! dark:bg-primary-900/20! shadow-sm!'
                                        : 'border-slate-200! dark:border-slate-700! bg-white! dark:bg-slate-800! hover:border-slate-300! dark:hover:border-slate-600! hover:shadow-sm!'
                                )}
                            >
                                {/* Selection indicator */}
                                <div
                                    className={clsx(
                                        'w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center transition-all',
                                        isSelected
                                            ? 'border-primary-500 bg-primary-500'
                                            : 'border-slate-300 dark:border-slate-600'
                                    )}
                                >
                                    {isSelected ? (
                                        <Check className="w-3 h-3 text-white" />
                                    ) : null}
                                </div>

                                {/* Theme icon */}
                                <div
                                    className={clsx(
                                        'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
                                        isSelected
                                            ? 'bg-primary-500'
                                            : 'bg-primary-50 dark:bg-primary-900/30'
                                    )}
                                >
                                    <Palette
                                        className={clsx(
                                            'w-4 h-4',
                                            isSelected
                                                ? 'text-white'
                                                : 'text-primary-500 dark:text-primary-400'
                                        )}
                                    />
                                </div>

                                {/* Theme info */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={clsx(
                                                'text-sm font-semibold truncate',
                                                isSelected
                                                    ? 'text-primary-700 dark:text-primary-300'
                                                    : 'text-slate-800 dark:text-slate-200'
                                            )}
                                        >
                                            {theme.themecode || '—'}
                                        </span>
                                        {isCurrent ? (
                                            <span className="px-1.5 py-0.5 text-xs font-medium rounded bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 shrink-0">
                                                {t(
                                                    'config.template.content.themes.current',
                                                    'Current'
                                                )}
                                            </span>
                                        ) : null}
                                    </div>
                                    <span className="text-xs text-slate-400 dark:text-slate-500">
                                        {theme.regcode}
                                    </span>
                                </div>
                            </Button>
                        )
                    })}
                </div>
            )}
        </Modal>
    )
}

const ThemeTabContent: React.FC<{
    t: (key: string, fallback: string) => string
    parsedTheme: IParsedThemeDetails | null
    isLoading: boolean
    themeRegcode: string
    themeCode: string
    isSavingTheme: boolean
    isCustomizedMode: boolean
    onSaveTheme: (
        mainColors: Record<string, string>,
        commonColors: Record<string, string>,
        fontSizes: Record<string, string>,
        fontFamily: Record<string, string>,
        newThemeCode?: string
    ) => Promise<void>
    isChooseThemeOpen: boolean
    setIsChooseThemeOpen: (open: boolean) => void
    allThemeList: IThemeItem[]
    isLoadingThemeList: boolean
    isContinuingTheme: boolean
    onContinueTheme: (themecode: string) => Promise<void>
    isCustomizingTheme: boolean
    onCustomizeTheme: (themecode: string) => Promise<void>
    onEditTheme: () => void
}> = ({
    t,
    parsedTheme,
    isLoading,
    themeRegcode,
    themeCode,
    isSavingTheme,
    isCustomizedMode,
    onSaveTheme,
    isChooseThemeOpen,
    setIsChooseThemeOpen,
    allThemeList,
    isLoadingThemeList,
    isContinuingTheme,
    onContinueTheme,
    isCustomizingTheme,
    onCustomizeTheme,
    onEditTheme,
}) => {
    const [isSaveModalOpen, setIsSaveModalOpen] = useState(false)

    const jsonToggleForm = useForm({
        defaultValues: { isJsonView: false },
    })
    const isJsonView = jsonToggleForm.watch('isJsonView')

    // Editable state — initialized from API data
    const [mainColorState, setMainColorState] = useState<
        Record<string, string>
    >({})
    const [commonColorState, setCommonColorState] = useState<
        Record<string, string>
    >({})
    const [fontSizesState, setFontSizesState] = useState<
        Record<string, string>
    >({})
    const [fontFamilyState, setFontFamilyState] = useState<
        Record<string, string>
    >({})

    // Sync state from parsedTheme when it loads
    React.useEffect(() => {
        if (!parsedTheme) return
        const { color } = parsedTheme
        const mainColors: Record<string, string> = {}
        for (const [key, value] of Object.entries(color)) {
            if (key !== 'common') mainColors[key] = value as string
        }
        setMainColorState(mainColors)
        setCommonColorState({ ...(color.common ?? {}) })
        setFontSizesState({ ...(parsedTheme.fontsizes ?? {}) })
        setFontFamilyState({ ...(parsedTheme.fontfamily ?? {}) })
    }, [parsedTheme])

    if (isLoading) return <SectionLoader />

    if (!parsedTheme) {
        return (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400 dark:text-slate-500">
                <p className="text-sm font-medium">
                    {t(
                        'config.template.content.themes.noTheme',
                        'No theme data found'
                    )}
                </p>
            </div>
        )
    }

    const handleMainColorChange = (key: string, newColor: string) => {
        setMainColorState((prev) => ({ ...prev, [key]: newColor }))
    }

    const handleCommonColorChange = (key: string, newColor: string) => {
        setCommonColorState((prev) => ({ ...prev, [key]: newColor }))
    }

    const handleRemoveCommonColor = (key: string) => {
        setCommonColorState((prev) => {
            const next = { ...prev }
            delete next[key]
            return next
        })
    }

    const handleSaveClick = () => {
        setIsSaveModalOpen(true)
    }

    const handleSaveWithCode = async (newThemeCode: string) => {
        await onSaveTheme(
            mainColorState,
            commonColorState,
            fontSizesState,
            fontFamilyState,
            newThemeCode
        )
        setIsSaveModalOpen(false)
    }

    const handleSelectTheme = (theme: IThemeItem) => {
        try {
            const parsed = JSON.parse(theme.themedetails) as IParsedThemeDetails
            const { color } = parsed
            const mainColors: Record<string, string> = {}
            for (const [key, value] of Object.entries(color)) {
                if (key !== 'common') mainColors[key] = (value as string) ?? ''
            }
            setMainColorState(mainColors)
            setCommonColorState({ ...(color.common ?? {}) })
            setFontSizesState({ ...(parsed.fontsizes ?? {}) })
            setFontFamilyState({ ...(parsed.fontfamily ?? {}) })
            setIsChooseThemeOpen(false)
        } catch (error) {
            console.error('Failed to parse selected theme data:', error)
        }
    }

    const commonColorCount = Object.keys(commonColorState).length

    return (
        <div className="space-y-5">
            {/* ─── Header ─────────────────────────────────────────── */}
            <div className="flex items-start justify-between">
                <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center">
                            <Palette className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                        </div>
                        <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
                            {t('config.template.content.themes.color', 'Color')}
                        </h2>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-700/50 text-xs border border-slate-200/60 dark:border-slate-600/40">
                            <span className="text-slate-500 dark:text-slate-400">
                                {t(
                                    'config.template.content.themes.regcode',
                                    'Regcode'
                                )}
                                {' :'}
                            </span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                                {themeRegcode}
                            </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-700/50 text-xs border border-slate-200/60 dark:border-slate-600/40">
                            <span className="text-slate-500 dark:text-slate-400">
                                {t(
                                    'config.template.content.themes.themeCodeLabel',
                                    'Themecode'
                                )}
                                {' :'}
                            </span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                                {themeCode}
                            </span>
                        </span>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {isCustomizedMode ? (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onEditTheme}
                            className="gap-1.5"
                        >
                            <Pencil className="w-3.5 h-3.5" />
                            {t(
                                'config.template.content.themes.editTheme',
                                'Edit Theme'
                            )}
                        </Button>
                    ) : (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIsChooseThemeOpen(true)}
                            className="gap-1.5"
                        >
                            <Palette className="w-3.5 h-3.5" />
                            {t(
                                'config.template.content.themes.chooseTheme',
                                'Choose Theme'
                            )}
                        </Button>
                    )}
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={handleSaveClick}
                        loading={isSavingTheme}
                        className="gap-1.5"
                    >
                        <Save className="w-3.5 h-3.5" />
                        {t('common.save', 'Save')}
                    </Button>
                    <FormProvider {...jsonToggleForm}>
                        <RHFToggle
                            name="isJsonView"
                            label={t(
                                'config.template.content.themes.json',
                                'JSON'
                            )}
                        />
                    </FormProvider>
                </div>
            </div>

            {/* ─── Content + JSON Preview ─────────────────────────── */}
            <div
                className={clsx('flex gap-4', isJsonView ? 'items-start' : '')}
            >
                <div
                    className={clsx(
                        'space-y-4',
                        isJsonView ? 'flex-1 min-w-0' : 'w-full'
                    )}
                >
                    {/* ─── Colors Section ──────────────────────────────────── */}
                    <div className="space-y-5">
                        {/* Main Colors */}
                        <div className="space-y-3">
                            <div className="flex items-center gap-2">
                                <div className="w-1 h-4 rounded-full bg-primary-500" />
                                <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                                    {t(
                                        'config.template.content.themes.mainColors',
                                        'Main Colors'
                                    )}
                                </h4>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                                {Object.entries(mainColorState).map(
                                    ([key, value]) => (
                                        <ColorChip
                                            key={key}
                                            label={formatLabel(key)}
                                            color={value}
                                            onChange={(newColor) =>
                                                handleMainColorChange(
                                                    key,
                                                    newColor
                                                )
                                            }
                                        />
                                    )
                                )}
                            </div>
                        </div>

                        {/* Common Colors */}
                        <div className="space-y-3">
                            <div className="flex items-center gap-2">
                                <div className="w-1 h-4 rounded-full bg-orange-400" />
                                <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                                    {t(
                                        'config.template.content.themes.commonColors',
                                        'Common Colors'
                                    )}
                                    <span className="ml-1.5 text-xs font-normal normal-case tracking-normal text-slate-400">
                                        ({commonColorCount})
                                    </span>
                                </h4>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                                {Object.entries(commonColorState).map(
                                    ([key, value]) => (
                                        <ColorChip
                                            key={key}
                                            label={
                                                key.charAt(0).toUpperCase() +
                                                key.slice(1)
                                            }
                                            color={value}
                                            onChange={(newColor) =>
                                                handleCommonColorChange(
                                                    key,
                                                    newColor
                                                )
                                            }
                                            onRemove={() =>
                                                handleRemoveCommonColor(key)
                                            }
                                        />
                                    )
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* ─── JSON Preview Panel ─────────────────────────────── */}
                {isJsonView ? (
                    <JsonPreviewPanel
                        mainColors={mainColorState}
                        commonColors={commonColorState}
                        t={t}
                    />
                ) : null}
            </div>

            {/* ─── Choose Theme Modal ────────────────────────────────── */}
            <ChooseThemeModal
                isOpen={isChooseThemeOpen}
                onClose={() => setIsChooseThemeOpen(false)}
                themes={allThemeList}
                isLoading={isLoadingThemeList}
                currentThemeCode={themeCode}
                onContinue={async (theme) => {
                    await onContinueTheme(theme.themecode)
                    setIsChooseThemeOpen(false)
                }}
                onCustomize={async (theme) => {
                    await onCustomizeTheme(theme.themecode)
                    handleSelectTheme(theme)
                }}
                isContinuing={isContinuingTheme}
                isCustomizing={isCustomizingTheme}
                t={t}
            />

            {/* ─── Save Theme Code Modal ──────────────────────────────── */}
            <SaveThemeCodeModal
                isOpen={isSaveModalOpen}
                onClose={() => setIsSaveModalOpen(false)}
                currentThemeCode={themeCode}
                isCustomizedMode={isCustomizedMode}
                isSaving={isSavingTheme}
                onSave={handleSaveWithCode}
                t={t}
            />
        </div>
    )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export const ThemesSection: React.FC<IThemesSectionProps> = ({
    templateId,
    companycode,
}) => {
    const {
        t,
        form,
        // Sub-tabs
        subTabs,
        activeSubTab,
        setActiveSubTab,
        // Logo
        fileInputRef,
        previewUrl,
        isDragging,
        isSaving,
        isDeleting,
        isLoadingLogo,
        handleFileSelect,
        handleDragEnter,
        handleDragLeave,
        handleDragOver,
        handleDrop,
        handleClickUpload,
        handleDelete,
        handleSave,
        logoPositionOptions,
        // Theme
        parsedTheme,
        isLoadingTheme,
        themeRegcode,
        themeCode,
        isSavingTheme,
        handleSaveTheme,
        isCustomizedMode,
        handleEditTheme,
        // Choose Theme
        isChooseThemeOpen,
        setIsChooseThemeOpen,
        allThemeList,
        isLoadingThemeList,
        isContinuingTheme,
        handleContinueTheme,
        isCustomizingTheme,
        handleCustomizeTheme,
    } = useThemesSection({ templateId, companycode })

    if (isLoadingLogo) return <SectionLoader />

    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-4">
            {/* Sub-tabs: Logo | Theme */}
            <Tabs
                tabs={subTabs}
                activeTab={activeSubTab}
                onChange={setActiveSubTab}
                variant="boxed"
                size="sm"
                className="mb-6"
            />

            {/* Logo Tab */}
            <TabPanel tabId="logo" activeTab={activeSubTab}>
                <FormProvider {...form}>
                    <LogoTabContent
                        fileInputRef={fileInputRef}
                        previewUrl={previewUrl}
                        isDragging={isDragging}
                        isSaving={isSaving}
                        isDeleting={isDeleting}
                        handleFileSelect={handleFileSelect}
                        handleDragEnter={handleDragEnter}
                        handleDragLeave={handleDragLeave}
                        handleDragOver={handleDragOver}
                        handleDrop={handleDrop}
                        handleClickUpload={handleClickUpload}
                        handleDelete={handleDelete}
                        handleSave={handleSave}
                        t={t}
                        logoPositionOptions={logoPositionOptions}
                    />
                </FormProvider>
            </TabPanel>

            {/* Theme Tab */}
            <TabPanel tabId="theme" activeTab={activeSubTab}>
                <ThemeTabContent
                    t={t}
                    parsedTheme={parsedTheme}
                    isLoading={isLoadingTheme}
                    themeRegcode={themeRegcode}
                    themeCode={themeCode}
                    isSavingTheme={isSavingTheme}
                    isCustomizedMode={isCustomizedMode}
                    onSaveTheme={handleSaveTheme}
                    isChooseThemeOpen={isChooseThemeOpen}
                    setIsChooseThemeOpen={setIsChooseThemeOpen}
                    allThemeList={allThemeList}
                    isLoadingThemeList={isLoadingThemeList}
                    isContinuingTheme={isContinuingTheme}
                    onContinueTheme={handleContinueTheme}
                    isCustomizingTheme={isCustomizingTheme}
                    onCustomizeTheme={handleCustomizeTheme}
                    onEditTheme={handleEditTheme}
                />
            </TabPanel>
        </div>
    )
}
