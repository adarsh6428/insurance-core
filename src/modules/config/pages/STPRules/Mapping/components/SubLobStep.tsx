import { useState } from 'react'
import { clsx } from 'clsx'
import { Layers, Search } from 'lucide-react'

import { Input } from '@/components/ui'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { Radio } from '@/components/ui/form-inputs/Radio'
import { useTranslation } from '@/context/LanguageContext'

import type { ISubLobStepProps } from '../../../../types/STPRules/stpRuleDetail.types'

export function SubLobStep({
    lob,
    options,
    selected,
    onSelect,
}: ISubLobStepProps) {
    const { t } = useTranslation()
    const [search, setSearch] = useState('')

    const filtered = search.trim()
        ? options.filter(
              (opt) =>
                  opt.label.toLowerCase().includes(search.toLowerCase()) ||
                  opt.value.toLowerCase().includes(search.toLowerCase())
          )
        : options

    return (
        <div className="space-y-3">
            <ListingHeader
                icon={Layers}
                title={t('config.stp.mapping.selectSubLob', 'Select Sub LOB')}
                subtitle={t(
                    'config.stp.mapping.selectSubLobDesc',
                    `Choose the applicable sub-line under ${lob}`
                )}
            />

            <Input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t(
                    'config.stp.mapping.searchSubLob',
                    'Search sub LOB...'
                )}
                leftIcon={<Search />}
                size="sm"
            />

            {filtered.length === 0 ? (
                <div className="py-6 text-center text-sm text-slate-400">
                    {t(
                        'config.stp.mapping.noSubLob',
                        'No sub LOBs available for this LOB'
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {filtered.map((opt) => (
                        <label
                            key={opt.value}
                            className={clsx(
                                'flex items-center gap-2.5 rounded-md border px-2.5 py-1.5 min-h-10 cursor-pointer transition-all',
                                selected === opt.value
                                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 dark:border-primary-400 ring-1 ring-primary-500/20'
                                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800'
                            )}
                        >
                            <Radio
                                label=""
                                checked={selected === opt.value}
                                onChange={() => onSelect(opt.value)}
                            />
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-200 flex-1 truncate">
                                {opt.label}
                            </span>
                            <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
                                {opt.value}
                            </span>
                        </label>
                    ))}
                </div>
            )}
        </div>
    )
}
