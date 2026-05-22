/**
 * Review Step
 * Final step of the Product Wizard - Review and confirm
 */

import { useFormContext } from 'react-hook-form'
import { formatDisplayDate } from '@/constants/date'
import { useTranslation } from '@/context/LanguageContext'
import {
    Package,
    FileText,
    Settings,
    Shield,
    Calendar,
    Tag,
    Lock,
    Unlock,
    CheckCircle,
    Edit3,
    Layers,
} from 'lucide-react'
import { clsx } from 'clsx'
import { Button } from '@/components/ui/Button'
import { useLobSubLobMaster } from '@/hooks/queries/useLobSubLobMaster'
import { getLobDisplay, getSubLobDisplay } from '@/services/lobService'
import type { ProductWizardFormData } from '../../schemas/productWizard.schema'

// ============================================================================
// Types
// ============================================================================

interface ReviewStepProps {
    onEdit: (step: number) => void
}

// ============================================================================
// Section Card Component
// ============================================================================

interface SectionCardProps {
    title: string
    icon: React.ElementType
    onEdit: () => void
    children: React.ReactNode
}

function SectionCard({
    title,
    icon: Icon,
    onEdit,
    children,
}: SectionCardProps) {
    const { t } = useTranslation()

    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
            <div className="px-5 py-4 bg-gray-50 dark:bg-slate-700/50 border-b border-gray-200 dark:border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-primary-900-20 flex items-center justify-center">
                        <Icon className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                    </div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                        {title}
                    </h3>
                </div>
                <Button
                    variant="link"
                    size="sm"
                    icon={<Edit3 />}
                    onClick={onEdit}
                >
                    {t('common.edit', 'Edit')}
                </Button>
            </div>
            <div className="p-5">{children}</div>
        </div>
    )
}

// ============================================================================
// Detail Row Component
// ============================================================================

interface DetailRowProps {
    label: string
    value: React.ReactNode
    icon?: React.ElementType
}

function DetailRow({ label, value, icon: Icon }: DetailRowProps) {
    return (
        <div className="flex items-start gap-3 py-2">
            {Icon && (
                <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                </div>
            )}
            <div className="flex-1 min-w-0">
                <div className="text-sm text-gray-500 dark:text-gray-400">
                    {label}
                </div>
                <div className="font-medium text-gray-900 dark:text-white mt-0.5">
                    {value || '-'}
                </div>
            </div>
        </div>
    )
}

// ============================================================================
// Badge Component
// ============================================================================

interface BadgeProps {
    active: boolean
    label: string
}

function Badge({ active, label }: BadgeProps) {
    return (
        <span
            className={clsx(
                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium',
                active
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                    : 'bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-gray-400'
            )}
        >
            {active && <CheckCircle className="w-3 h-3" />}
            {label}
        </span>
    )
}

// ============================================================================
// Main Component
// ============================================================================

export default function ReviewStep({ onEdit }: ReviewStepProps) {
    const { t } = useTranslation()
    const { watch } = useFormContext<ProductWizardFormData>()

    const productname = watch('productname')
    const producttype = watch('producttype')
    const productcode = watch('productcode')
    const uin = watch('uin')
    const lobcode = watch('lobcode')
    const sublobcode = watch('sublobcode')
    const effectivedate = watch('effectivedate')
    const islocked = watch('islocked')
    const description = watch('description')
    const iskypapplicable = watch('iskypapplicable')
    const iscisapplicable = watch('iscisapplicable')
    const ispasaapplicable = watch('ispasaapplicable')
    const istransactionapplicable = watch('istransactionapplicable')
    const riskItems: string[] = watch('riskItems') ?? []
    const coverages: string[] = watch('coverages') ?? []

    const { data: lobSubLobData = [] } = useLobSubLobMaster()

    const lobName = getLobDisplay(lobSubLobData, lobcode)
    const sublobName = getSubLobDisplay(lobSubLobData, sublobcode)

    const productTypeLabels: Record<string, string> = {
        PRODUCT: t('config.products.type.product', 'Product'),
        RIDER: t('config.products.type.rider', 'Rider'),
        COMBO: t('config.products.type.combo', 'Combo'),
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="text-center mb-8">
                <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-primary-500 to-primary-700 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary-500/25">
                    <CheckCircle className="w-8 h-8 text-white" />
                </div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    {t('config.wizard.review.title', 'Review Your Product')}
                </h2>
                <p className="text-gray-500 dark:text-gray-400 mt-1">
                    {t(
                        'config.wizard.review.subtitle',
                        'Please review the details below before saving'
                    )}
                </p>
            </div>

            {/* Basic Information Section */}
            <SectionCard
                title={t('config.wizard.steps.basicInfo', 'Basic Information')}
                icon={FileText}
                onEdit={() => onEdit(0)}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <DetailRow
                        label={t(
                            'config.wizard.basicInfo.productName',
                            'Product Name'
                        )}
                        value={productname}
                        icon={Package}
                    />
                    <DetailRow
                        label={t(
                            'config.wizard.basicInfo.productType',
                            'Product Type'
                        )}
                        value={
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-700 dark:bg-primary-900-20 dark:text-primary-400">
                                {productTypeLabels[producttype]}
                            </span>
                        }
                        icon={Tag}
                    />
                    <DetailRow
                        label={t(
                            'config.wizard.basicInfo.productCode',
                            'Product Code'
                        )}
                        value={
                            productcode ||
                            t('common.autoGenerated', 'Auto-generated')
                        }
                    />
                    <DetailRow
                        label={t('config.wizard.basicInfo.uin', 'UIN')}
                        value={uin}
                    />
                    <DetailRow
                        label={t(
                            'config.wizard.basicInfo.lob',
                            'Line of Business'
                        )}
                        value={lobName}
                    />
                    <DetailRow
                        label={t('config.wizard.basicInfo.subLob', 'Sub LOB')}
                        value={sublobName}
                    />
                    <DetailRow
                        label={t(
                            'config.wizard.basicInfo.effectiveDate',
                            'Effective Date'
                        )}
                        value={formatDisplayDate(effectivedate)}
                        icon={Calendar}
                    />
                    <DetailRow
                        label={t(
                            'config.wizard.basicInfo.lockStatus',
                            'Lock Status'
                        )}
                        value={
                            <div className="flex items-center gap-2">
                                {islocked ? (
                                    <>
                                        <Lock className="w-4 h-4 text-amber-500" />
                                        <span className="text-amber-600 dark:text-amber-400">
                                            {t(
                                                'config.wizard.basicInfo.productLocked',
                                                'Locked'
                                            )}
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        <Unlock className="w-4 h-4 text-emerald-500" />
                                        <span className="text-emerald-600 dark:text-emerald-400">
                                            {t(
                                                'config.wizard.basicInfo.productUnlocked',
                                                'Unlocked'
                                            )}
                                        </span>
                                    </>
                                )}
                            </div>
                        }
                    />
                </div>
                {description && (
                    <div className="mt-4 pt-4 border-t border-gray-100 dark:border-slate-700">
                        <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                            {t(
                                'config.wizard.basicInfo.description',
                                'Description'
                            )}
                        </div>
                        <p className="text-gray-700 dark:text-gray-300">
                            {description}
                        </p>
                    </div>
                )}
            </SectionCard>

            {/* Settings Section */}
            <SectionCard
                title={t('config.wizard.steps.settings', 'Settings')}
                icon={Settings}
                onEdit={() => onEdit(1)}
            >
                <div className="space-y-4">
                    <div>
                        <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                            {t(
                                'config.wizard.settings.applicabilityTitle',
                                'Applicability Flags'
                            )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Badge
                                active={iskypapplicable}
                                label={t(
                                    'config.wizard.settings.kypApplicable',
                                    'KYP Applicable'
                                )}
                            />
                            <Badge
                                active={iscisapplicable}
                                label={t(
                                    'config.wizard.settings.cisApplicable',
                                    'CIS Applicable'
                                )}
                            />
                            <Badge
                                active={ispasaapplicable}
                                label={t(
                                    'config.wizard.settings.pasaApplicable',
                                    'PASA Applicable'
                                )}
                            />
                        </div>
                    </div>

                    <div>
                        <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                            {t(
                                'config.wizard.settings.transactionTitle',
                                'Enabled Transactions'
                            )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Badge
                                active={istransactionapplicable.quotation}
                                label={t(
                                    'config.wizard.settings.quotation',
                                    'Quotation'
                                )}
                            />
                            <Badge
                                active={istransactionapplicable.policy}
                                label={t(
                                    'config.wizard.settings.policy',
                                    'Policy'
                                )}
                            />
                            <Badge
                                active={istransactionapplicable.endorsement}
                                label={t(
                                    'config.wizard.settings.endorsement',
                                    'Endorsement'
                                )}
                            />
                            <Badge
                                active={istransactionapplicable.claim}
                                label={t(
                                    'config.wizard.settings.claim',
                                    'Claim'
                                )}
                            />
                            <Badge
                                active={istransactionapplicable.renewal}
                                label={t(
                                    'config.wizard.settings.renewal',
                                    'Renewal'
                                )}
                            />
                        </div>
                    </div>
                </div>
            </SectionCard>

            {/* Coverage Section */}
            <SectionCard
                title={t('config.wizard.steps.coverage', 'Coverage')}
                icon={Shield}
                onEdit={() => onEdit(2)}
            >
                <div className="space-y-4">
                    <div>
                        <div className="text-sm text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-2">
                            <Layers className="w-4 h-4" />
                            {t(
                                'config.wizard.coverage.riskItemsTitle',
                                'Risk Items'
                            )}
                        </div>
                        {riskItems.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                                {riskItems.map((item: string) => (
                                    <span
                                        key={item}
                                        className="px-3 py-1.5 bg-gray-100 dark:bg-slate-700 rounded-lg text-sm text-gray-700 dark:text-gray-300 capitalize"
                                    >
                                        {item}
                                    </span>
                                ))}
                            </div>
                        ) : (
                            <p className="text-gray-400 dark:text-gray-500 text-sm italic">
                                {t(
                                    'config.wizard.coverage.noRiskItems',
                                    'No risk items selected'
                                )}
                            </p>
                        )}
                    </div>

                    <div>
                        <div className="text-sm text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-2">
                            <Shield className="w-4 h-4" />
                            {t(
                                'config.wizard.coverage.coveragesTitle',
                                'Coverages'
                            )}
                        </div>
                        {coverages.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                                {coverages.map((coverage: string) => (
                                    <span
                                        key={coverage}
                                        className="px-3 py-1.5 bg-primary-100 dark:bg-primary-900-20 rounded-lg text-sm text-primary-700 dark:text-primary-300 capitalize"
                                    >
                                        {coverage}
                                    </span>
                                ))}
                            </div>
                        ) : (
                            <p className="text-gray-400 dark:text-gray-500 text-sm italic">
                                {t(
                                    'config.wizard.coverage.noCoverages',
                                    'No coverages selected'
                                )}
                            </p>
                        )}
                    </div>
                </div>
            </SectionCard>

            {/* Info Box */}
            <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4">
                <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-800 flex items-center justify-center shrink-0">
                        <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                        <h4 className="font-medium text-emerald-900 dark:text-emerald-200">
                            {t(
                                'config.wizard.review.readyTitle',
                                'Ready to Save'
                            )}
                        </h4>
                        <p className="text-sm text-emerald-700 dark:text-emerald-300 mt-1">
                            {t(
                                'config.wizard.review.readyDesc',
                                'Click "Save Product" to create this product. You can continue to configure keywords, rate tables, and formulas after saving.'
                            )}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
