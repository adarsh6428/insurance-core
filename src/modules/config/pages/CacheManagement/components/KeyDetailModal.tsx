import { Trash2 } from 'lucide-react'
import clsx from 'clsx'
import { Button } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { Loader } from '@/components/ui/Loader'
import { CopyButton } from '@/components/ui/CopyButton'
import { useTranslation } from '@/context/LanguageContext'
import type { IKeyDetailModalProps } from '../types'

export const KeyDetailModal = ({
    isOpen,
    isLoading,
    keyDetail,
    onClose,
    onDelete,
}: IKeyDetailModalProps) => {
    const { t } = useTranslation()

    const rows = keyDetail
        ? [
              { label: 'Key', value: keyDetail.key ?? '', mono: true },
              { label: 'Service', value: keyDetail.servicename ?? '' },
              { label: 'Table', value: keyDetail.tablename ?? '' },
              {
                  label: 'Size',
                  value: `${keyDetail.sizeformatted ?? '-'} (${keyDetail.sizebytes?.toLocaleString() ?? '0'} bytes)`,
              },
              { label: 'Type', value: keyDetail.valuetype ?? '' },
              ...(keyDetail.itemcount != null
                  ? [{ label: 'Items', value: String(keyDetail.itemcount) }]
                  : []),
          ]
        : []

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t('config.cache.keyDetails', 'Key Details')}
            size="lg"
        >
            {isLoading ? (
                <div className="flex justify-center py-10">
                    <Loader size="sm" />
                </div>
            ) : keyDetail ? (
                <div>
                    <div className="space-y-3.5">
                        {rows.map(({ label, value, mono }) => (
                            <div key={label} className="flex gap-3">
                                <span className="w-20 text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider shrink-0 pt-0.5">
                                    {label}
                                </span>
                                <span
                                    className={clsx(
                                        'text-sm text-slate-800 dark:text-slate-200 break-all',
                                        mono &&
                                            'font-mono text-xs bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded-md'
                                    )}
                                >
                                    {value}
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="mt-5">
                        <div className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                            {t('config.cache.valuePreview', 'Value Preview')}
                        </div>
                        <pre className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-4 text-xs font-mono max-h-72 overflow-auto whitespace-pre-wrap break-all text-slate-700 dark:text-slate-300 leading-relaxed">
                            {keyDetail?.valuepreview || 'null'}
                        </pre>
                    </div>

                    <div className="flex justify-end gap-2 pt-5 mt-5 border-t border-slate-200 dark:border-slate-700">
                        {keyDetail.valuepreview ? (
                            <CopyButton
                                text={keyDetail.valuepreview}
                                size="md"
                                title={t(
                                    'config.cache.copyValue',
                                    'Copy Value'
                                )}
                            />
                        ) : null}
                        <Button
                            variant="danger"
                            size="sm"
                            icon={<Trash2 className="w-3.5 h-3.5" />}
                            onClick={() =>
                                onDelete(
                                    keyDetail.key ?? '',
                                    keyDetail.servicename ?? ''
                                )
                            }
                        >
                            {t('config.cache.deleteKey', 'Delete Key')}
                        </Button>
                    </div>
                </div>
            ) : null}
        </Modal>
    )
}
