import { clsx } from 'clsx'
import {
    ImageIcon,
    MousePointerClick,
    RefreshCw,
    ToggleLeft,
    Upload,
    X,
} from 'lucide-react'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

import { Button, IconButton } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import {
    RHFTextInput,
    RHFDropdown,
    RHFToggle,
    RHFCheckbox,
} from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import { getUser } from '@/store/authStore'
import { toast } from '@/utils/toast'

import { fileToBase64 } from '@/services/bulkUploadService'

import {
    BANNER_ACCEPTED_FORMATS,
    BANNER_MAX_FILE_SIZE_MB,
    DEFAULT_APP_CODE,
    DEFAULT_BANNER_CODE,
} from '../../../constants'
import {
    getBannerFromBannerCode,
    getTemplateBanner,
    saveUIBannerContent,
} from '../../../services/Template/templateService'
import type {
    IAddBannerModalProps,
    IBannerControlValue,
} from '../../../types/Template/template.types'

// ─── Schema ──────────────────────────────────────────────────────────────────

const BANNER_CODE_OPTIONS = [{ label: 'Banner 1', value: 'BANNER1' }]

const addBannerSchema = z.object({
    bannerCode: z.string().min(1, 'This field is required'),
    bannerName: z.string().trim().min(1, 'This field is required'),
    bannerText: z.string().trim(),
    enableCTAText: z.boolean(),
    ctaText: z.string().trim(),
    redirectionUrl: z.string().trim(),
    openInNewTab: z.boolean(),
    enableBannerImage: z.boolean(),
    showCancelButton: z.boolean(),
})

type AddBannerFormData = z.infer<typeof addBannerSchema>

const DEFAULT_VALUES: AddBannerFormData = {
    bannerCode: 'BANNER1',
    bannerName: '',
    bannerText: '',
    enableCTAText: true,
    ctaText: '',
    redirectionUrl: '',
    openInNewTab: false,
    enableBannerImage: true,
    showCancelButton: false,
}

// ─── Component ───────────────────────────────────────────────────────────────

export const AddBannerModal: React.FC<IAddBannerModalProps> = ({
    isOpen,
    templateId,
    companycode,
    editItem,
    onClose,
    onSaveSuccess,
}) => {
    const { t } = useTranslation()
    const user = getUser()
    const [isSaving, setIsSaving] = useState(false)
    const [isFetchingBanner, setIsFetchingBanner] = useState(false)

    const isEditMode = !!editItem

    // ─── Image state ────────────────────────────────────────────────────────
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [imageFile, setImageFile] = useState<File | null>(null)
    const [imagePreview, setImagePreview] = useState<string | null>(null)
    const [isDragging, setIsDragging] = useState(false)

    const form = useForm<AddBannerFormData>({
        resolver: zodResolver(addBannerSchema),
        defaultValues: DEFAULT_VALUES,
    })

    const enableCTAText = form.watch('enableCTAText')
    const enableBannerImage = form.watch('enableBannerImage')

    // ─── Fetch banner data on modal open ────────────────────────────────────
    useEffect(() => {
        if (!isOpen) return

        form.reset({
            ...DEFAULT_VALUES,
            bannerName: editItem?.templatebannername ?? '',
        })
        setImageFile(null)
        setImagePreview(null)

        const fetchBanner = async () => {
            try {
                setIsFetchingBanner(true)

                const res = editItem
                    ? await getTemplateBanner({
                          bannercontentuid: editItem.bannercontentid,
                          companycode,
                      })
                    : await getBannerFromBannerCode({
                          bannercontentuid: null,
                          bannercode: DEFAULT_BANNER_CODE,
                          companycode,
                      })

                const response = res?.data?.response
                if (response?.bannercontrolvalue) {
                    const parsed: IBannerControlValue = JSON.parse(
                        response.bannercontrolvalue
                    )

                    // Populate Banner Text (BANNERTEXT.Text or BANNERICON.Text)
                    const bannerText =
                        parsed.BANNERTEXT?.Text ?? parsed.BANNERICON?.Text ?? ''
                    if (bannerText) {
                        form.setValue('bannerText', bannerText)
                    }

                    // Populate CTA Text
                    if (parsed.BANNERCTATEXT) {
                        form.setValue(
                            'ctaText',
                            parsed.BANNERCTATEXT.Text ?? ''
                        )
                        form.setValue(
                            'redirectionUrl',
                            parsed.BANNERCTATEXT.RedirectionURL ??
                                parsed.BANNERCTATEXT.ModuleForm ??
                                ''
                        )
                        if (
                            parsed.BANNERCTATEXT.OpenInNewTab &&
                            parsed.BANNERCTATEXT.OpenInNewTab !== 'false'
                        ) {
                            form.setValue('openInNewTab', true)
                        }
                    }

                    // Populate Banner Image (BANNERIMAGE.Image or BANNERICON.Image)
                    const bannerImage =
                        parsed.BANNERIMAGE?.Image ??
                        parsed.BANNERICON?.Image ??
                        ''
                    if (bannerImage) {
                        setImagePreview(`data:image/png;base64,${bannerImage}`)
                    }

                    // Populate Show Cancel Button
                    if (parsed.SHOWCANCELBUTTON) {
                        form.setValue('showCancelButton', true)
                    }
                }
            } catch (error) {
                console.error('Failed to fetch banner data:', error)
                toast.error(
                    t(
                        'config.template.content.banners.fetchFailed',
                        'Something went wrong while fetching banner data'
                    )
                )
            } finally {
                setIsFetchingBanner(false)
            }
        }

        fetchBanner()
    }, [isOpen, companycode, editItem, form, t])

    // ─── File handling ──────────────────────────────────────────────────────
    const validateFile = useCallback(
        (file: File): boolean => {
            if (!BANNER_ACCEPTED_FORMATS.includes(file.type)) {
                toast.error(
                    t(
                        'config.template.content.banners.invalidFormat',
                        'Invalid file format. Only JPG, JPEG, PNG allowed.'
                    )
                )
                return false
            }
            if (file.size > BANNER_MAX_FILE_SIZE_MB * 1024 * 1024) {
                toast.error(
                    t(
                        'config.template.content.banners.fileTooLarge',
                        `File size must be less than ${BANNER_MAX_FILE_SIZE_MB}MB`
                    )
                )
                return false
            }
            return true
        },
        [t]
    )

    const processFile = useCallback(
        (file: File) => {
            if (!validateFile(file)) return
            setImageFile(file)
            setImagePreview(URL.createObjectURL(file))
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

    const handleRemoveImage = useCallback(() => {
        setImageFile(null)
        setImagePreview(null)
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }, [])

    // ─── Save handler ───────────────────────────────────────────────────────
    const onValid = async (data: AddBannerFormData) => {
        try {
            setIsSaving(true)

            // Build image base64
            let bannerImageBase64 = ''
            if (data.enableBannerImage && imagePreview) {
                if (imageFile) {
                    bannerImageBase64 = await fileToBase64(imageFile)
                } else {
                    bannerImageBase64 = imagePreview.replace(
                        /^data:image\/[a-z]+;base64,/,
                        ''
                    )
                }
            }

            // Build bannercontrolvalues JSON
            const bannercontrolvalues = JSON.stringify({
                BANNERTEXT: { Text: data.bannerText },
                BANNERCTATEXT: data.enableCTAText
                    ? {
                          Text: data.ctaText,
                          RedirectionURL: data.redirectionUrl || null,
                          OpenInNewTab: data.openInNewTab ? 'true' : 'false',
                      }
                    : null,
                BANNERIMAGE:
                    data.enableBannerImage && bannerImageBase64
                        ? { Image: bannerImageBase64 }
                        : null,
                SHOWCANCELBUTTON: data.showCancelButton || null,
            })

            await saveUIBannerContent({
                tempbannercontentuid: editItem?.bannercontentid ?? null,
                fktemplateuid: templateId,
                referencecode: null,
                templatebannername: data.bannerName,
                bannercode: editItem?.bannercode ?? DEFAULT_BANNER_CODE,
                bannercontrolvalues,
                productid: null,
                appcode: DEFAULT_APP_CODE,
                addedby: user?.email ?? 'System',
                companycode,
            })

            toast.success(
                isEditMode
                    ? t(
                          'config.template.content.banners.updateSuccess',
                          'Banner updated successfully'
                      )
                    : t(
                          'config.template.content.banners.saveSuccess',
                          'Banner saved successfully'
                      )
            )
            onSaveSuccess?.()
            onClose()
        } catch (error) {
            console.error('Failed to save banner:', error)
            toast.error(
                t(
                    'config.template.content.banners.saveFailed',
                    'Something went wrong while saving banner'
                )
            )
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? t(
                          'config.template.content.banners.editBanner',
                          'Edit Banner'
                      )
                    : t(
                          'config.template.content.banners.addBanner',
                          'Add Banner'
                      )
            }
            size="lg"
            footer={
                <div className="flex items-center justify-end gap-2.5">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onClose}
                        disabled={isSaving}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={form.handleSubmit(onValid)}
                        loading={isSaving}
                        disabled={isFetchingBanner}
                        className="min-w-20"
                    >
                        {isEditMode
                            ? t('common.update', 'Update')
                            : t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            {isFetchingBanner ? (
                <div className="flex flex-col items-center gap-2 py-10 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/50">
                    <SectionLoader padding="none" />
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                        {t('common.loading', 'Loading...')}
                    </span>
                </div>
            ) : (
                <FormProvider {...form}>
                    <div className="space-y-4">
                        {/* ── Row 1: Banner Code + Banner Name ── */}
                        <div className="grid grid-cols-2 gap-4">
                            <RHFDropdown
                                name="bannerCode"
                                label={t(
                                    'config.template.content.banners.bannerCode',
                                    'Banner Code'
                                )}
                                required
                                options={BANNER_CODE_OPTIONS}
                                placeholder={t(
                                    'config.template.content.banners.bannerCodePlaceholder',
                                    'Banner Code'
                                )}
                                disabled
                            />
                            <RHFTextInput
                                name="bannerName"
                                label={t(
                                    'config.template.content.banners.bannerName',
                                    'Banner Name'
                                )}
                                required
                                placeholder={t(
                                    'config.template.content.banners.bannerNamePlaceholder',
                                    'Banner Name'
                                )}
                            />
                        </div>

                        {/* ── Row 2: Banner Text ── */}
                        <RHFTextInput
                            name="bannerText"
                            label={t(
                                'config.template.content.banners.bannerText',
                                'Banner Text'
                            )}
                            placeholder={t(
                                'config.template.content.banners.bannerTextPlaceholder',
                                'Enter banner text'
                            )}
                        />

                        {/* ── Row 2: CTA Card + Image Card ── */}
                        <div className="grid grid-cols-2 gap-4 items-start">
                            {/* Banner CTA Card */}
                            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 overflow-hidden">
                                {/* Card header */}
                                <div className="flex items-center gap-3 px-4 py-3 bg-slate-50 dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700/60">
                                    <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-violet-100 dark:bg-violet-900/30 shrink-0">
                                        <MousePointerClick className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                                    </div>
                                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 flex-1">
                                        {t(
                                            'config.template.content.banners.bannerCTAText',
                                            'Banner CTA'
                                        )}
                                    </span>
                                    <RHFToggle name="enableCTAText" />
                                </div>
                                {/* Card body */}
                                <div className="p-4">
                                    {enableCTAText ? (
                                        <div className="space-y-3">
                                            <RHFTextInput
                                                name="ctaText"
                                                label={t(
                                                    'config.template.content.banners.ctaText',
                                                    'CTA Text'
                                                )}
                                                placeholder={t(
                                                    'config.template.content.banners.ctaTextPlaceholder',
                                                    'e.g. Learn More'
                                                )}
                                                size="sm"
                                            />
                                            <RHFTextInput
                                                name="redirectionUrl"
                                                label={t(
                                                    'config.template.content.banners.redirectionUrl',
                                                    'Redirection URL'
                                                )}
                                                placeholder="https://"
                                                size="sm"
                                            />
                                            <RHFCheckbox
                                                name="openInNewTab"
                                                label={t(
                                                    'config.template.content.banners.openInNewTab',
                                                    'Open in new tab'
                                                )}
                                            />
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-400 dark:text-slate-500 py-1">
                                            {t(
                                                'config.template.content.banners.ctaDisabledHint',
                                                'Enable to configure the CTA button'
                                            )}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Banner Image Card */}
                            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 overflow-hidden">
                                {/* Card header */}
                                <div className="flex items-center gap-3 px-4 py-3 bg-slate-50 dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700/60">
                                    <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-sky-100 dark:bg-sky-900/30 shrink-0">
                                        <ImageIcon className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                                    </div>
                                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 flex-1">
                                        {t(
                                            'config.template.content.banners.bannerImage',
                                            'Banner Image'
                                        )}
                                    </span>
                                    <RHFToggle name="enableBannerImage" />
                                </div>
                                {/* Card body */}
                                <div className="p-4">
                                    {enableBannerImage ? (
                                        <div>
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                accept={BANNER_ACCEPTED_FORMATS.join(
                                                    ','
                                                )}
                                                onChange={handleFileSelect}
                                                className="hidden"
                                            />
                                            {imagePreview ? (
                                                /* Preview — shown exclusively when image exists */
                                                <div className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40">
                                                    <img
                                                        src={imagePreview}
                                                        alt={t(
                                                            'config.template.content.banners.bannerPreview',
                                                            'Banner preview'
                                                        )}
                                                        className="w-full max-h-36 object-contain p-3"
                                                    />
                                                    {/* Overlay actions */}
                                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200 rounded-xl" />
                                                    <div className="absolute top-2 right-2 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={
                                                                handleClickUpload
                                                            }
                                                            className="!h-6 !py-0 !px-2 !text-xs gap-1 shadow-sm"
                                                        >
                                                            <RefreshCw className="w-3 h-3" />
                                                            {t(
                                                                'common.replace',
                                                                'Replace'
                                                            )}
                                                        </Button>
                                                        <IconButton
                                                            aria-label={t(
                                                                'common.remove',
                                                                'Remove'
                                                            )}
                                                            icon={
                                                                <X className="w-3 h-3" />
                                                            }
                                                            onClick={
                                                                handleRemoveImage
                                                            }
                                                            className="!w-6 !h-6 !p-0 rounded-md bg-red-500 hover:bg-red-600 text-white shadow-sm border-0"
                                                        />
                                                    </div>
                                                    {/* Image name badge */}
                                                    {imageFile && (
                                                        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-center">
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-black/50 text-white text-xs font-medium truncate max-w-full">
                                                                {imageFile.name}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                /* Upload zone — shown exclusively when no image */
                                                <div
                                                    role="button"
                                                    tabIndex={0}
                                                    onClick={handleClickUpload}
                                                    onKeyDown={(e) => {
                                                        if (
                                                            e.key === 'Enter' ||
                                                            e.key === ' '
                                                        )
                                                            handleClickUpload()
                                                    }}
                                                    onDragEnter={
                                                        handleDragEnter
                                                    }
                                                    onDragLeave={
                                                        handleDragLeave
                                                    }
                                                    onDragOver={handleDragOver}
                                                    onDrop={handleDrop}
                                                    className={clsx(
                                                        'flex flex-col items-center justify-center gap-2.5 py-8 rounded-xl border-2 border-dashed cursor-pointer transition-all duration-200',
                                                        isDragging
                                                            ? 'border-primary-400 bg-primary-50 dark:bg-primary-900/20'
                                                            : 'border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/40 hover:border-primary-300 dark:hover:border-primary-600 hover:bg-primary-50/40 dark:hover:bg-primary-900/10'
                                                    )}
                                                >
                                                    <div
                                                        className={clsx(
                                                            'flex items-center justify-center w-10 h-10 rounded-xl transition-colors',
                                                            isDragging
                                                                ? 'bg-primary-100 dark:bg-primary-900/40'
                                                                : 'bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 shadow-sm'
                                                        )}
                                                    >
                                                        <Upload
                                                            className={clsx(
                                                                'w-4 h-4 transition-colors',
                                                                isDragging
                                                                    ? 'text-primary-500'
                                                                    : 'text-slate-400'
                                                            )}
                                                        />
                                                    </div>
                                                    <div className="text-center space-y-0.5">
                                                        <p className="text-sm font-semibold text-primary-600 dark:text-primary-400">
                                                            {t(
                                                                'config.template.content.banners.clickToUpload',
                                                                'Click to upload'
                                                            )}
                                                        </p>
                                                        <p className="text-xs text-slate-400 dark:text-slate-500">
                                                            {t(
                                                                'config.template.content.banners.orDragDrop',
                                                                'or drag and drop'
                                                            )}
                                                        </p>
                                                        <p className="text-xs text-slate-400 dark:text-slate-500">
                                                            JPG, PNG · Max 2MB
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-400 dark:text-slate-500 py-1">
                                            {t(
                                                'config.template.content.banners.imageDisabledHint',
                                                'Enable to upload a banner image'
                                            )}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* ── Show Cancel Button ── */}
                        <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80">
                            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-900/30 shrink-0">
                                <ToggleLeft className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            </div>
                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 flex-1">
                                {t(
                                    'config.template.content.banners.showCancelButton',
                                    'Show Cancel Button'
                                )}
                            </span>
                            <RHFToggle name="showCancelButton" />
                        </div>
                    </div>
                </FormProvider>
            )}
        </Modal>
    )
}
