import { useEffect } from 'react'
import { FormProvider, useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { clsx } from 'clsx'
import {
    GitBranch,
    Network,
    FileText,
    Plus,
    Trash2,
    PlusCircle,
    Info,
} from 'lucide-react'
import { SlidePanel, SectionCard, Button, IconButton } from '@/components/ui'
import {
    RHFTextInput,
    RHFDateInput,
    RHFDropdown,
} from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import type {
    AddNewVersionProps,
    SaveProductVersionItem,
    SaveProductVersionPayload,
} from '../../types/ProductSetup/ProductSetup.types'
import {
    ADD_VERSION_FORM_DEFAULTS,
    DEFAULT_ENV_ROW,
    ENV_STATUS_OPTIONS,
    ENVIRONMENT_TABLE_HEADERS,
    VERSION_CHANGE_TYPE_OPTIONS,
    VERSION_STATUS_OPTIONS,
} from '../../constants/productVersion.constants'
import { useProductVersionSave } from '../../hooks/ProductSetup/useProductVersionSave'
import {
    addVersionSchema,
    type AddVersionFormData,
} from './schemas/addVersion.schema'

// ── Helpers ────────────────────────────────────────────────────────────────────

/**
 * Build the envstatus value required by SaveProductVersion API.
 * The API expects envstatus as a JSON-stringified string, not a raw array.
 * Returns null when no environments are configured.
 */
function buildEnvStatus(
    environments: AddVersionFormData['environments']
): SaveProductVersionItem['envstatus'] {
    if (!environments || environments.length === 0) return null
    const envArray = environments.map((env) => ({
        env: env.environment,
        status: env.status, // 'LIVE' | 'DISABLED'
        startdate: env.startfrom || null,
        todate: env.endby || null,
    }))
    return JSON.stringify(envArray)
}

// ── Main Component ────────────────────────────────────────────────────────────

export function AddNewVersion({
    isOpen,
    onClose,
    productId,
    existingVersion = null,
    onSaveSuccess,
}: AddNewVersionProps) {
    const { t } = useTranslation()
    const { user, selectedConfig } = useAuthStore()
    const { productname, productid } = selectedConfig

    // Edit mode when existing version data is provided
    const isEditMode = !!existingVersion

    const form = useForm<AddVersionFormData>({
        resolver: zodResolver(addVersionSchema),
        defaultValues: ADD_VERSION_FORM_DEFAULTS,
    })

    const {
        control,
        handleSubmit,
        reset,
        formState: { isSubmitting, errors },
    } = form

    const { fields, append, remove } = useFieldArray({
        control,
        name: 'environments',
    })

    // Mutation hook — invalidates version query on success
    const saveVersionMutation = useProductVersionSave(productId ?? null)

    // ── Pre-populate form when panel opens ─────────────────────────────────────
    useEffect(() => {
        if (!isOpen) return

        if (isEditMode && existingVersion) {
            // Map envstatus from API shape → form shape.
            // The API can return strings (env names only) or objects {env, status, startdate, todate}.
            const rawEnvs = Array.isArray(existingVersion.envstatus)
                ? existingVersion.envstatus
                : []

            // Map API envstatus shape → form shape.
            // If the existing version has no environments, keep the array empty
            // (environments are optional — user is not forced to add them).
            const envRows =
                rawEnvs.length > 0
                    ? rawEnvs.map((e) => {
                          if (typeof e === 'string') {
                              // Legacy string-only format (only env name stored)
                              return { ...DEFAULT_ENV_ROW, environment: e }
                          }
                          // Object format {env, status, startdate, todate}
                          const obj = e as {
                              env?: string
                              status?: string
                              startdate?: string | null
                              todate?: string | null
                          }
                          return {
                              environment: obj.env ?? '',
                              startfrom: obj.startdate ?? '',
                              endby: obj.todate ?? '',
                              status: (obj.status === 'LIVE'
                                  ? 'LIVE'
                                  : 'DISABLED') as 'LIVE' | 'DISABLED',
                          }
                      })
                    : [] // No environments saved — leave the list empty

            reset({
                versionid: String(existingVersion.versionid ?? ''),
                versionchangetype: existingVersion.versionchangetype ?? '',
                uin: existingVersion.uin ?? '',
                fromdate: existingVersion.fromeffectivedate ?? '',
                todate: existingVersion.toeffectivedate ?? '',
                versionstatus: existingVersion.versionstatus ?? 'ACTV',
                environments: envRows,
            })
        } else {
            // Add mode — start with clean defaults
            reset(ADD_VERSION_FORM_DEFAULTS)
        }
    }, [isOpen, isEditMode, existingVersion, reset])

    // ── Submit handler ──────────────────────────────────────────────────────────

    const handleValidSubmit = async (data: AddVersionFormData) => {
        if (!productId) return

        const { companycode } = selectedConfig
        const loggedInUser = user?.id ?? ''

        // Resolve the internal DB id from the existing version record (may be undefined)
        const existingId =
            existingVersion != null
                ? ((existingVersion as unknown as { id?: number | null }).id ??
                  null)
                : null

        // Build the version item for the API payload
        const versionItem: SaveProductVersionItem = {
            // Always include id (null for new records, numeric for updates)
            id: existingId,
            productid: productId,
            versionid: Number(data.versionid),
            versionchangetype: data.versionchangetype,
            // Pass null when UIN is empty so the API treats it as not set
            uin: data.uin?.trim() || null,
            fromeffectivedate: data.fromdate,
            toeffectivedate: data.todate || null,
            status: data.versionstatus,
            // envstatus must be a JSON-stringified string per the API contract
            envstatus: buildEnvStatus(data.environments),
            metadata: null,
            addedby: loggedInUser,
            // Include updatedby only when editing an existing version
            ...(isEditMode ? { updatedby: loggedInUser } : {}),
        }

        const payload: SaveProductVersionPayload = {
            productversionlist: [versionItem],
            companycode,
            appcode: selectedConfig.appcode,
        }

        await saveVersionMutation.mutateAsync(payload)

        // Notify parent for any additional refresh logic
        onSaveSuccess?.()
        onClose()
    }

    // ── Footer ────────────────────────────────────────────────────────────────

    const isBusy = isSubmitting || saveVersionMutation.isPending

    const footer = (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="text-xs text-slate-400 dark:text-slate-500 order-2 sm:order-1 font-medium italic">
                {fields.length}{' '}
                {fields.length === 1
                    ? t('config.productVersion.endpoint', 'endpoint')
                    : t('config.productVersion.endpoints', 'endpoints')}{' '}
                configured
            </span>
            <div className="flex items-center gap-3 w-full sm:w-auto order-1 sm:order-2">
                <Button
                    variant="outline"
                    onClick={onClose}
                    disabled={isBusy}
                    className="flex-1 sm:flex-initial"
                >
                    {t('common.cancel', 'Cancel')}
                </Button>
                <Button
                    variant="primary"
                    onClick={handleSubmit(handleValidSubmit)}
                    loading={isBusy}
                    disabled={isBusy}
                    className="flex-1 sm:flex-initial sm:px-8 shadow-sm hover:shadow-md transition-shadow"
                >
                    <Plus className="w-4 h-4 mr-1.5" />
                    {isEditMode
                        ? t('common.save', 'Save')
                        : t(
                              'config.productVersion.createVersion',
                              'Create Version'
                          )}
                </Button>
            </div>
        </div>
    )

    // ── Render ────────────────────────────────────────────────────────────────

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? t('config.productVersion.editVersion', 'Edit Version')
                    : t(
                          'config.productVersion.addNewVersion',
                          'Add New Version'
                      )
            }
            subtitle={t(
                'config.productVersion.addNewVersionSubtitle',
                'Configure version details and environment endpoints'
            )}
            headerIcon={<GitBranch className="w-5 h-5" />}
            size="2xl"
            position="right"
            closeOnBackdropClick
            footer={footer}
            contentClassName="px-4 py-5 sm:px-5 sm:py-6"
        >
            <FormProvider {...form}>
                <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                    {/* ── Basic Details ──────────────────────────────────── */}
                    <SectionCard
                        title={t(
                            'config.productVersion.basicDetails',
                            'Basic Details'
                        )}
                        subtitle={t(
                            'config.productVersion.basicDetailsSubtitle',
                            'Core version information and applicability'
                        )}
                        icon={FileText}
                        variant="primary"
                        showAction={false}
                        showCounter={false}
                        size="md"
                    >
                        <div className="space-y-4">
                            {/* Product context — display only, not editable */}
                            {productid ? (
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                                    <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />

                                    {/* Product Name — sourced from selectedConfig */}
                                    {productname ? (
                                        <>
                                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'config.productVersion.productName',
                                                    'Product'
                                                )}
                                                :{' '}
                                                <span className="font-semibold text-slate-700 dark:text-slate-200">
                                                    {productname}
                                                </span>
                                            </span>
                                            <span className="text-slate-300 dark:text-slate-600 text-xs select-none">
                                                ·
                                            </span>
                                        </>
                                    ) : null}

                                    {/* Product ID — sourced from prop */}
                                    <span className="text-xs text-slate-500 dark:text-slate-400">
                                        {t(
                                            'config.productVersion.productId',
                                            'Product ID'
                                        )}
                                        :{' '}
                                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                                            {productId}
                                        </span>
                                    </span>
                                </div>
                            ) : null}

                            {/* Version ID + Version Change Type */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {/* Version ID — user editable numeric */}
                                <RHFTextInput
                                    name="versionid"
                                    label={t(
                                        'config.productVersion.versionId',
                                        'Version ID'
                                    )}
                                    placeholder={t(
                                        'config.productVersion.versionIdPlaceholder',
                                        'e.g. 1'
                                    )}
                                    required
                                />

                                {/* Version Change Type — Major / Minor dropdown */}
                                <RHFDropdown
                                    name="versionchangetype"
                                    label={t(
                                        'config.productVersion.versionChangeType',
                                        'Version Change Type'
                                    )}
                                    options={VERSION_CHANGE_TYPE_OPTIONS}
                                    placeholder={t(
                                        'config.productVersion.selectChangeType',
                                        'Select type'
                                    )}
                                    required
                                />
                            </div>

                            {/* From Date / To Date */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <RHFDateInput
                                    name="fromdate"
                                    label={t(
                                        'config.productVersion.fromDate',
                                        'From Date'
                                    )}
                                    storeAsString
                                    placeholder="YYYY-MM-DD"
                                    required
                                />
                                <RHFDateInput
                                    name="todate"
                                    label={t(
                                        'config.productVersion.toDate',
                                        'To Date'
                                    )}
                                    storeAsString
                                    placeholder="YYYY-MM-DD"
                                />
                            </div>

                            {/* Divider */}
                            <div className="border-t border-slate-100 dark:border-slate-800" />

                            {/* UIN + Version Status */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {/* UIN — optional; empty string → null in API payload */}
                                <RHFTextInput
                                    name="uin"
                                    label={t(
                                        'config.productVersion.uin',
                                        'UIN'
                                    )}
                                    placeholder={t(
                                        'config.productVersion.uinPlaceholder',
                                        'Enter UIN (optional)'
                                    )}
                                />

                                {/* Version Status dropdown — optional */}
                                <RHFDropdown
                                    name="versionstatus"
                                    label={t(
                                        'config.productVersion.versionStatus',
                                        'Version Status'
                                    )}
                                    options={VERSION_STATUS_OPTIONS}
                                    placeholder={t(
                                        'config.productVersion.selectStatus',
                                        'Select status'
                                    )}
                                />
                            </div>
                        </div>
                    </SectionCard>

                    {/* ── Environment Endpoints ──────────────────────────── */}
                    <SectionCard
                        title={t(
                            'config.productVersion.environmentEndpoints',
                            'Environment Endpoints'
                        )}
                        subtitle={t(
                            'config.productVersion.environmentEndpointsSubtitle',
                            'Define environments and their active date ranges'
                        )}
                        icon={Network}
                        variant="blue"
                        showAction={false}
                        showCounter={false}
                        size="md"
                    >
                        <div className="space-y-2.5">
                            {/* Column headers — hidden on mobile */}
                            <div className="hidden lg:grid grid-cols-[1.2fr_1fr_1fr_1fr_auto] gap-x-2 px-0.5">
                                {ENVIRONMENT_TABLE_HEADERS.map((col, i) => (
                                    <span
                                        key={i}
                                        className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500"
                                    >
                                        {col}
                                    </span>
                                ))}
                            </div>

                            {/* Dynamic environment rows */}
                            {fields.map((field, index) => (
                                <div
                                    key={field.id}
                                    className={clsx(
                                        'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1fr_auto] gap-x-4 gap-y-3 lg:gap-x-2 items-start',
                                        'p-4 lg:p-3 rounded-xl border',
                                        'bg-slate-50/80 dark:bg-slate-800/50',
                                        'border-slate-200 dark:border-slate-700',
                                        'animate-in fade-in slide-in-from-top-1 duration-200 shadow-xs'
                                    )}
                                >
                                    {/* Environment name */}
                                    <div className="flex flex-col gap-1.5 min-w-0">
                                        <span className="lg:hidden text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            {t(
                                                'config.productVersion.environment',
                                                'Environment'
                                            )}
                                        </span>
                                        <RHFTextInput
                                            name={`environments.${index}.environment`}
                                            placeholder={t(
                                                'config.productVersion.enterEnvironment',
                                                'e.g. PRODUCTION'
                                            )}
                                        />
                                    </div>

                                    {/* Start From */}
                                    <div className="flex flex-col gap-1.5 min-w-0">
                                        <span className="lg:hidden text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            {t(
                                                'config.productVersion.startFrom',
                                                'Start From'
                                            )}
                                        </span>
                                        <RHFDateInput
                                            name={`environments.${index}.startfrom`}
                                            storeAsString
                                            placeholder="YYYY-MM-DD"
                                        />
                                    </div>

                                    {/* End By */}
                                    <div className="flex flex-col gap-1.5 min-w-0">
                                        <span className="lg:hidden text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            {t(
                                                'config.productVersion.endBy',
                                                'End By'
                                            )}
                                        </span>
                                        <RHFDateInput
                                            name={`environments.${index}.endby`}
                                            storeAsString
                                            placeholder="YYYY-MM-DD"
                                        />
                                    </div>

                                    {/* Status — LIVE / DISABLED */}
                                    <div className="flex flex-col gap-1.5 min-w-0">
                                        <span className="lg:hidden text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            {t(
                                                'config.productVersion.status',
                                                'Status'
                                            )}
                                        </span>
                                        <RHFDropdown
                                            name={`environments.${index}.status`}
                                            options={ENV_STATUS_OPTIONS}
                                            placeholder="Status"
                                        />
                                    </div>

                                    {/* Remove row — always enabled; environments are optional */}
                                    <div className="flex items-center justify-end pt-0.5 lg:pt-1">
                                        <IconButton
                                            icon={
                                                <Trash2 className="w-4 h-4" />
                                            }
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => remove(index)}
                                            aria-label={t(
                                                'config.productVersion.removeEndpoint',
                                                'Remove endpoint'
                                            )}
                                            className="!text-rose-400 hover:!text-rose-600 hover:!bg-rose-50 dark:hover:!bg-rose-500/10"
                                        />
                                    </div>
                                </div>
                            ))}

                            {/* Env-level validation error */}
                            {errors.environments?.root?.message ? (
                                <p className="text-xs text-rose-500">
                                    {errors.environments.root.message}
                                </p>
                            ) : null}

                            {/* Add environment row */}
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => append({ ...DEFAULT_ENV_ROW })}
                                className="w-full !border-2 !border-dashed !border-slate-200 dark:!border-slate-700 !rounded-xl !text-slate-400 dark:!text-slate-500 hover:!border-primary-400 hover:!text-primary-500 dark:hover:!border-primary-600 dark:hover:!text-primary-400 !py-2.5 !transition-colors !duration-200"
                            >
                                <PlusCircle className="w-4 h-4 mr-1.5" />
                                {t(
                                    'config.productVersion.addEndpoint',
                                    'Add Environment'
                                )}
                            </Button>
                        </div>
                    </SectionCard>
                </div>
            </FormProvider>
        </SlidePanel>
    )
}

export default AddNewVersion
