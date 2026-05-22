/**
 * BankMasterViewModal - Read-only modal showing all bank master record details
 * Dense layout with inline label-value pairs, no scrolling needed
 */
import {
    Building2,
    MapPin,
    Landmark,
    Hash,
    GitBranch,
    Phone,
    Barcode,
    Globe,
    MapPinned,
    Map,
    Navigation,
    CheckCircle,
    XCircle,
} from 'lucide-react'

import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import type { BankMaster } from '@/hooks/queries/useIfscLookup'

interface IBankMasterViewModalProps {
    isOpen: boolean
    onClose: () => void
    onStatusToggle?: (record: BankMaster) => void
    record: BankMaster | null
}

interface IFieldProps {
    icon: React.ReactNode
    label: string
    value: string | null | undefined
    mono?: boolean
    highlight?: boolean
}

const Field: React.FC<IFieldProps> = ({
    icon,
    label,
    value,
    mono,
    highlight,
}) => (
    <div className="flex items-center gap-2 py-2.5">
        <span className="shrink-0 text-slate-300 dark:text-slate-600">
            {icon}
        </span>
        <div className="min-w-0 flex-1">
            <p className="text-[11px] font-body font-medium text-slate-400 dark:text-slate-500 tracking-wide leading-none mb-1">
                {label}
            </p>
            <p
                className={`text-xs leading-tight break-words ${
                    highlight
                        ? 'font-semibold text-primary-600 dark:text-primary-400'
                        : 'text-slate-700 dark:text-slate-200'
                } ${mono ? 'font-mono tracking-wide' : 'font-body font-medium'}`}
            >
                {value?.trim() || (
                    <span className="text-slate-300 dark:text-slate-600">
                        —
                    </span>
                )}
            </p>
        </div>
    </div>
)

export const BankMasterViewModal: React.FC<IBankMasterViewModalProps> = ({
    isOpen,
    onClose,
    onStatusToggle,
    record,
}) => {
    const { t } = useTranslation()

    if (!record) return null

    const isActive = record.status === 'ACTV'

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t('bankMaster.viewBank', 'Bank Record Details')}
            icon={<Landmark className="w-4 h-4" />}
            headerVariant="gradient"
            size="xl"
            footer={
                <div className="flex justify-end">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        className="hover:!border-red-500 hover:!text-red-600 hover:!bg-red-50 dark:hover:!border-red-500 dark:hover:!text-red-400 dark:hover:!bg-red-950/30"
                    >
                        {t('common.close', 'Close')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-4">
                {/* Header card — bank identity + status */}
                <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-slate-50 via-slate-50 to-primary-50/30 dark:from-slate-800/80 dark:via-slate-800/60 dark:to-primary-900/20 border border-slate-200/80 dark:border-slate-700/60 px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 mb-0.5">
                                <Landmark className="w-4 h-4 text-primary-500 dark:text-primary-400 shrink-0" />
                                <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-50 truncate">
                                    {record.bankname}
                                </h3>
                            </div>
                            <div className="flex items-center gap-2 ml-6">
                                <GitBranch className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" />
                                <p className="text-xs font-body text-slate-500 dark:text-slate-400 truncate">
                                    {record.branchname}
                                </p>
                                {record.ifsccode && (
                                    <>
                                        <span className="text-slate-300 dark:text-slate-600">
                                            |
                                        </span>
                                        <span className="text-xs font-mono font-semibold text-primary-600 dark:text-primary-400 tracking-wide">
                                            {record.ifsccode}
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>
                        {/* Segmented status toggle */}
                        <div className="shrink-0 inline-flex rounded-full border border-slate-200 dark:border-slate-600 bg-white/80 dark:bg-slate-700/60 p-0.5 shadow-sm">
                            <button
                                type="button"
                                onClick={() =>
                                    !isActive && onStatusToggle?.(record)
                                }
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-body font-semibold tracking-wide transition-all duration-200 focus:outline-none ${
                                    isActive
                                        ? 'bg-emerald-500 text-white shadow-sm dark:bg-emerald-600'
                                        : 'text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer'
                                }`}
                                disabled={isActive}
                            >
                                <CheckCircle className="w-3 h-3" />
                                {t('status.active', 'Active')}
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    isActive && onStatusToggle?.(record)
                                }
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-body font-semibold tracking-wide transition-all duration-200 focus:outline-none ${
                                    !isActive
                                        ? 'bg-slate-500 text-white shadow-sm dark:bg-slate-500'
                                        : 'text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer'
                                }`}
                                disabled={!isActive}
                            >
                                <XCircle className="w-3 h-3" />
                                {t('status.inactive', 'Inactive')}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Bank Details */}
                <div className="relative overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-700/60 bg-gradient-to-br from-white via-slate-50/50 to-primary-50/20 dark:from-slate-800/80 dark:via-slate-800/40 dark:to-primary-900/10 shadow-sm">
                    <div className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-primary-500/8 to-transparent dark:from-primary-400/5 border-b border-slate-200/60 dark:border-slate-700/40">
                        <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-primary-500/10 dark:bg-primary-400/10">
                            <Building2 className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                        </div>
                        <h3 className="text-sm font-display font-bold text-slate-700 dark:text-slate-200 uppercase tracking-widest">
                            {t('bankMaster.bankDetails', 'Bank Details')}
                        </h3>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1 px-4 py-2.5">
                        <Field
                            icon={<Hash className="w-3 h-3" />}
                            label={t('bankMaster.ifscCode', 'IFSC Code')}
                            value={record.ifsccode}
                            mono
                            highlight
                        />
                        <Field
                            icon={<Landmark className="w-3 h-3" />}
                            label={t('bankMaster.bankName', 'Bank Name')}
                            value={record.bankname}
                        />
                        <Field
                            icon={<GitBranch className="w-3 h-3" />}
                            label={t('bankMaster.branchName', 'Branch Name')}
                            value={record.branchname}
                        />
                        <Field
                            icon={<Phone className="w-3 h-3" />}
                            label={t('bankMaster.stdCode', 'STD Code')}
                            value={record.stdcode}
                        />
                        <Field
                            icon={<Phone className="w-3 h-3" />}
                            label={t(
                                'bankMaster.contactNumber',
                                'Contact Number'
                            )}
                            value={record.contactnumber}
                        />
                        <Field
                            icon={<Barcode className="w-3 h-3" />}
                            label={t('bankMaster.micrCode', 'MICR Code')}
                            value={record.micrcode}
                            mono
                        />
                        <Field
                            icon={<Globe className="w-3 h-3" />}
                            label={t('bankMaster.swiftCode', 'SWIFT Code')}
                            value={record.swiftcode}
                            mono
                        />
                    </div>
                </div>

                {/* Address Details */}
                <div className="relative overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-700/60 bg-gradient-to-br from-white via-slate-50/50 to-emerald-50/20 dark:from-slate-800/80 dark:via-slate-800/40 dark:to-emerald-900/10 shadow-sm">
                    <div className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-500/8 to-transparent dark:from-emerald-400/5 border-b border-slate-200/60 dark:border-slate-700/40">
                        <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-500/10 dark:bg-emerald-400/10">
                            <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <h3 className="text-sm font-display font-bold text-slate-700 dark:text-slate-200 uppercase tracking-widest">
                            {t('bankMaster.addressDetails', 'Address Details')}
                        </h3>
                    </div>
                    <div className="px-4 py-2.5">
                        {/* Full-width address */}
                        <Field
                            icon={<MapPinned className="w-3 h-3" />}
                            label={t('common.address', 'Address')}
                            value={record.address}
                        />
                        {/* Location grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-0 border-t border-slate-200/40 dark:border-slate-700/30 -mx-4 px-4">
                            <Field
                                icon={<Map className="w-3 h-3" />}
                                label={t('common.state', 'State')}
                                value={record.statename}
                            />
                            <Field
                                icon={<Building2 className="w-3 h-3" />}
                                label={t('common.city', 'City')}
                                value={record.city}
                            />
                            <Field
                                icon={<Navigation className="w-3 h-3" />}
                                label={t('common.district', 'District')}
                                value={record.district}
                            />
                            <Field
                                icon={<Hash className="w-3 h-3" />}
                                label={t('bankMaster.pincode', 'Pincode')}
                                value={record.pincode}
                                mono
                            />
                        </div>
                    </div>
                </div>
            </div>
        </Modal>
    )
}
