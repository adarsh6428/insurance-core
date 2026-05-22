import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'

import { useTranslation } from '@/context/LanguageContext'
import { fileToBase64 } from '@/services/bulkUploadService'
import { getUser, useAuthStore } from '@/store/authStore'
import { toast } from '@/utils/toast'

import {
    LOGO_ACCEPTED_FORMATS,
    LOGO_MAX_FILE_SIZE_MB,
    LOGO_POSITION_OPTIONS,
    THEME_SUB_TABS,
} from '../../../constants'

import {
    useGetTemplateLogo,
    saveTemplateLogo,
    deleteTemplateLogo,
    useGetAllTheme,
    useGetAllThemeList,
    updateThemeMaster,
    saveThemeMaster,
    saveTemplateThemeMapping,
    useGetTemplateTheme,
} from '../../../services/Template/templateService'
import type {
    IUseThemesSectionParams,
    IParsedThemeDetails,
    IThemeColors,
} from '../../../types/Template/template.types'

// ============ SCHEMA ============

const logoFormSchema = z.object({
    isbeforemainlogo: z.string().min(1),
})

export type LogoFormData = z.infer<typeof logoFormSchema>

const DEFAULT_VALUES: LogoFormData = {
    isbeforemainlogo: 'false',
}

export const useThemesSection = ({
    templateId,
    companycode,
}: IUseThemesSectionParams) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const user = getUser()

    // ============ SUB-TAB STATE ============
    const [activeSubTab, setActiveSubTab] = useState(THEME_SUB_TABS[0].id)

    const subTabs = useMemo(
        () =>
            THEME_SUB_TABS.map((tab) => ({
                id: tab.id,
                label: t(`config.template.content.themes.${tab.id}`, tab.label),
            })),
        [t]
    )

    // ============ TRANSLATED LOGO POSITION OPTIONS ============
    const logoPositionOptions = useMemo(
        () =>
            LOGO_POSITION_OPTIONS.map((opt) => ({
                value: opt.value,
                label: t(
                    `config.template.content.themes.logoPosition.${opt.value}`,
                    opt.label
                ),
            })),
        [t]
    )

    // ============ FORM ============
    const form = useForm<LogoFormData>({
        resolver: zodResolver(logoFormSchema),
        defaultValues: DEFAULT_VALUES,
    })

    // ============ FETCH EXISTING LOGO ============
    const { data: logoData, isLoading: isLoadingLogo } = useGetTemplateLogo(
        {
            templateuid: templateId,
            companycode,
            addedby: user?.email ?? 'System',
        },
        !!templateId && !!companycode
    )

    // ============ LOGO STATE ============
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [logoFile, setLogoFile] = useState<File | null>(null)
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)
    const [templogocontentuid, setTemplogocontentuid] = useState<string | null>(
        null
    )
    const [isDragging, setIsDragging] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)

    // Populate state from API response
    useEffect(() => {
        const response = logoData?.data?.response
        if (response?.logobase64) {
            setPreviewUrl(`data:image/png;base64,${response.logobase64}`)
            setTemplogocontentuid(response.templogocontentuid || null)
            form.reset({
                isbeforemainlogo: response.isbeforemainlogo ? 'true' : 'false',
            })
        }
    }, [logoData, form])

    // ============ FILE VALIDATION ============
    const validateFile = useCallback(
        (file: File): boolean => {
            if (!LOGO_ACCEPTED_FORMATS.includes(file.type)) {
                toast.error(
                    t(
                        'config.template.content.themes.invalidFormat',
                        'Invalid file format. Only JPG, JPEG, PNG allowed.'
                    )
                )
                return false
            }
            if (file.size > LOGO_MAX_FILE_SIZE_MB * 1024 * 1024) {
                toast.error(
                    t(
                        'config.template.content.themes.fileTooLarge',
                        `File size must be less than ${LOGO_MAX_FILE_SIZE_MB}MB`
                    )
                )
                return false
            }
            return true
        },
        [t]
    )

    // ============ FILE HANDLING ============
    const processFile = useCallback(
        (file: File) => {
            if (!validateFile(file)) return
            setLogoFile(file)
            setPreviewUrl(URL.createObjectURL(file))
        },
        [validateFile]
    )

    const handleFileSelect = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0]
            if (file) processFile(file)
        },
        [processFile]
    )

    const handleDragEnter = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(true)
    }, [])

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)
    }, [])

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
    }, [])

    const handleDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault()
            e.stopPropagation()
            setIsDragging(false)
            const file = e.dataTransfer.files?.[0]
            if (file) processFile(file)
        },
        [processFile]
    )

    const handleClickUpload = useCallback(() => {
        fileInputRef.current?.click()
    }, [])

    // ============ DELETE ============
    const handleDelete = useCallback(async () => {
        if (templogocontentuid) {
            setIsDeleting(true)
            try {
                await deleteTemplateLogo({
                    templogocontentuid,
                    templateuid: templateId,
                    companycode,
                    deletedby: user?.email ?? 'System',
                })
                toast.success(
                    t(
                        'config.template.content.themes.deleteSuccess',
                        'Logo deleted successfully'
                    )
                )
                queryClient.invalidateQueries({
                    queryKey: ['template-logo', templateId, companycode],
                })
            } catch (error) {
                console.error('Failed to delete template logo:', error)
                toast.error(
                    t(
                        'config.template.content.themes.deleteFailed',
                        'Failed to delete logo'
                    )
                )
                return
            } finally {
                setIsDeleting(false)
            }
        }

        // Clear local state
        if (previewUrl && logoFile) {
            URL.revokeObjectURL(previewUrl)
        }
        setLogoFile(null)
        setPreviewUrl(null)
        setTemplogocontentuid(null)
        form.reset(DEFAULT_VALUES)
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }, [
        templogocontentuid,
        previewUrl,
        logoFile,
        templateId,
        companycode,
        user,
        queryClient,
        t,
        form,
    ])

    // ============ SAVE ============
    const handleSave = useCallback(async () => {
        if (!previewUrl) {
            toast.error(
                t(
                    'config.template.content.themes.noLogo',
                    'Please upload a logo first'
                )
            )
            return
        }

        setIsSaving(true)
        try {
            let logobase64: string

            if (logoFile) {
                logobase64 = await fileToBase64(logoFile)
            } else {
                logobase64 = previewUrl.replace(
                    /^data:image\/[a-z]+;base64,/,
                    ''
                )
            }

            const isbeforemainlogo =
                form.getValues('isbeforemainlogo') === 'true'

            await saveTemplateLogo({
                templateuid: templateId,
                companycode,
                logobase64,
                isbeforemainlogo,
                addedby: user?.email ?? 'System',
                ...(templogocontentuid
                    ? { templatelogocontentuid: templogocontentuid }
                    : {}),
                param: {
                    templateuid: templateId,
                    logobase64,
                    isbeforemainlogo,
                    ...(templogocontentuid
                        ? { templatelogocontentuid: templogocontentuid }
                        : {}),
                },
            })

            toast.success(
                t(
                    'config.template.content.themes.saveSuccess',
                    'Logo saved successfully'
                )
            )
            queryClient.invalidateQueries({
                queryKey: ['template-logo', templateId, companycode],
            })
        } catch (error) {
            console.error('Failed to save template logo:', error)
            toast.error(
                t(
                    'config.template.content.themes.saveFailed',
                    'Failed to save logo'
                )
            )
        } finally {
            setIsSaving(false)
        }
    }, [
        previewUrl,
        logoFile,
        form,
        templateId,
        companycode,
        user,
        templogocontentuid,
        queryClient,
        t,
    ])

    // ============ THEME DATA ============
    const { regcode } = useAuthStore((s) => s.selectedConfig)

    const [activeThemeCode, setActiveThemeCode] = useState('CONFIG')

    // Fetch the currently mapped theme for this template
    const { data: templateThemeData } = useGetTemplateTheme(
        templateId,
        !!templateId
    )

    // Sync activeThemeCode from API response
    useEffect(() => {
        const mappedCode = templateThemeData?.data?.response?.themecode
        if (mappedCode) {
            setActiveThemeCode(mappedCode)
        }
    }, [templateThemeData])

    const updateActiveThemeCode = useCallback((code: string) => {
        setActiveThemeCode(code)
    }, [])

    const { data: themeData, isLoading: isLoadingTheme } = useGetAllTheme(
        {
            themecode: activeThemeCode,
            regcode: regcode ?? '',
            sourcefilter: '',
        },
        activeSubTab === 'theme' && !!regcode
    )

    // ============ CHOOSE THEME (ALL THEMES LIST) ============
    const [isChooseThemeOpen, setIsChooseThemeOpen] = useState(false)

    const { data: allThemeListData, isLoading: isLoadingThemeList } =
        useGetAllThemeList(
            {
                regcode: regcode ?? '',
                param: { regcode: regcode ?? '' },
            },
            isChooseThemeOpen && !!regcode
        )

    const parsedTheme = useMemo<IParsedThemeDetails | null>(() => {
        const items = themeData?.data?.response
        if (!Array.isArray(items) || items.length === 0) return null
        try {
            return JSON.parse(items[0].themedetails) as IParsedThemeDetails
        } catch (error) {
            console.error('Failed to parse theme details JSON:', error)
            return null
        }
    }, [themeData])

    const themeId = themeData?.data?.response?.[0]?.id ?? null
    const themeRegcode =
        themeData?.data?.response?.[0]?.regcode ?? regcode ?? ''
    const themeCode = themeData?.data?.response?.[0]?.themecode ?? 'CONFIG'

    // ============ SAVE THEME ============
    const [isCustomizedMode, setIsCustomizedMode] = useState(false)
    const [isSavingTheme, setIsSavingTheme] = useState(false)

    const handleSaveTheme = useCallback(
        async (
            mainColors: Record<string, string>,
            commonColors: Record<string, string>,
            fontSizes: Record<string, string>,
            fontFamily: Record<string, string>,
            newThemeCode?: string
        ) => {
            const savingThemeCode = newThemeCode ?? themeCode

            setIsSavingTheme(true)
            try {
                const themedetails: IParsedThemeDetails = {
                    color: {
                        ...mainColors,
                        common: commonColors,
                    } as IThemeColors,
                    fontsizes: fontSizes,
                    fontfamily: fontFamily,
                }

                if (isCustomizedMode) {
                    // Customize flow: create NEW theme + map to template
                    // 1. Create new theme (SaveThemeMaster)
                    await saveThemeMaster({
                        regcode: themeRegcode,
                        themecode: savingThemeCode,
                        themedetails: JSON.stringify(themedetails),
                        addedby: user?.email ?? 'System',
                    })

                    // 2. Map new theme to template (SaveTemplateThemeMapping)
                    await saveTemplateThemeMapping({
                        themecode: savingThemeCode,
                        addedby: user?.email ?? 'System',
                        templateuid: templateId,
                        iscustomized: true,
                    })
                } else {
                    // Normal edit: update existing theme
                    if (themeId === null) return

                    await updateThemeMaster({
                        id: themeId,
                        regcode: themeRegcode,
                        themecode: savingThemeCode,
                        themedetails: JSON.stringify(themedetails),
                        addedby: user?.email ?? 'System',
                    })
                }

                toast.success(
                    t(
                        'config.template.content.themes.themeSaveSuccess',
                        'Theme saved successfully'
                    )
                )

                updateActiveThemeCode(savingThemeCode)
                setIsCustomizedMode(false)

                queryClient.invalidateQueries({
                    queryKey: ['all-theme', savingThemeCode, themeRegcode],
                })
                queryClient.invalidateQueries({
                    queryKey: ['template-theme', templateId],
                })
                queryClient.invalidateQueries({
                    queryKey: ['all-theme-list'],
                })
            } catch (error) {
                console.error('Failed to save theme:', error)
                toast.error(
                    t(
                        'config.template.content.themes.themeSaveFailed',
                        'Failed to save theme'
                    )
                )
            } finally {
                setIsSavingTheme(false)
            }
        },
        [
            themeId,
            themeRegcode,
            themeCode,
            user,
            queryClient,
            t,
            templateId,
            isCustomizedMode,
            updateActiveThemeCode,
        ]
    )

    // ============ CONTINUE THEME (SAVE MAPPING) ============
    const [isContinuingTheme, setIsContinuingTheme] = useState(false)

    const handleContinueTheme = useCallback(
        async (themecode: string) => {
            setIsContinuingTheme(true)
            try {
                await saveTemplateThemeMapping({
                    themecode,
                    addedby: user?.email ?? 'System',
                    templateuid: templateId,
                    iscustomized: false,
                })
                toast.success(
                    t(
                        'config.template.content.themes.themeMappingSuccess',
                        'Theme applied successfully'
                    )
                )
                updateActiveThemeCode(themecode)
                setIsCustomizedMode(false)
                queryClient.invalidateQueries({
                    queryKey: ['all-theme', themecode, regcode],
                })
                queryClient.invalidateQueries({
                    queryKey: ['template-theme', templateId],
                })
            } catch (error) {
                console.error('Failed to continue/apply theme mapping:', error)
                toast.error(
                    t(
                        'config.template.content.themes.themeMappingFailed',
                        'Failed to apply theme'
                    )
                )
            } finally {
                setIsContinuingTheme(false)
            }
        },
        [templateId, user, regcode, queryClient, t, updateActiveThemeCode]
    )

    // ============ CUSTOMIZE THEME (SAVE MAPPING + LOAD IN EDITOR) ============
    const [isCustomizingTheme, setIsCustomizingTheme] = useState(false)

    const handleCustomizeTheme = useCallback(
        async (themecode: string) => {
            setIsCustomizingTheme(true)
            try {
                await saveTemplateThemeMapping({
                    themecode,
                    addedby: user?.email ?? 'System',
                    templateuid: templateId,
                    iscustomized: true,
                })
                updateActiveThemeCode(themecode)
                setIsCustomizedMode(true)
                await queryClient.invalidateQueries({
                    queryKey: ['all-theme', themecode, regcode],
                })
                queryClient.invalidateQueries({
                    queryKey: ['template-theme', templateId],
                })
                setIsChooseThemeOpen(false)
            } catch (error) {
                console.error('Failed to customize theme mapping:', error)
                toast.error(
                    t(
                        'config.template.content.themes.themeMappingFailed',
                        'Failed to apply theme'
                    )
                )
            } finally {
                setIsCustomizingTheme(false)
            }
        },
        [templateId, user, regcode, queryClient, t, updateActiveThemeCode]
    )

    // ============ EDIT THEME (EXIT CUSTOMIZE MODE) ============
    const handleEditTheme = useCallback(() => {
        setIsCustomizedMode(false)
    }, [])

    return {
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
        themeId,
        isSavingTheme,
        handleSaveTheme,
        isCustomizedMode,
        handleEditTheme,
        // Choose Theme
        isChooseThemeOpen,
        setIsChooseThemeOpen,
        allThemeList: allThemeListData?.data?.response ?? [],
        isLoadingThemeList,
        isContinuingTheme,
        handleContinueTheme,
        isCustomizingTheme,
        handleCustomizeTheme,
    }
}
