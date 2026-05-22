import { useMemo } from 'react'
import {
    Edit3,
    FileText,
    Calendar,
    Tag,
    Hash,
    Users,
    Globe,
    CheckCircle2,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { Button, Badge } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { GradientSection } from '@/components/ui/GradientSection'
import { formatDate } from '@/utils/formatters'
import { useLobSubLobMaster } from '@/hooks/queries/useLobSubLobMaster'
import { getLobDisplay, getSubLobDisplay } from '@/services/lobService'
import { useCoverageMaster } from '../../../hooks/useSuggestion'
import type {
    ITermConditionMasterResponse,
    TermType,
} from '../../../types/termsAndConditions.types'
import { TERM_TYPE_CONFIG } from '../constants'

// ============================================================================
// Main component
// ============================================================================
export function TermDetailModal({
    item,
    isOpen,
    onClose,
    onEdit,
}: {
    item: ITermConditionMasterResponse | null
    isOpen: boolean
    onClose: () => void
    onEdit: () => void
}) {
    const { t } = useTranslation()
    const { data: lobSubLobData = [] } = useLobSubLobMaster()
    const { data: coverageData = [] } = useCoverageMaster()
    const coverageName = useMemo(() => {
        if (!item?.coveragecode) return ''
        const found = coverageData.find(
            (c) => c.coveragecode === item.coveragecode
        )
        return found?.coveragename || item.coveragecode
    }, [coverageData, item?.coveragecode])
    const rawType = item?.termtype?.toUpperCase() as TermType
    const termType: TermType =
        rawType && rawType in TERM_TYPE_CONFIG ? rawType : 'CLAUSE'
    const termCfg = TERM_TYPE_CONFIG[termType]
    const TermIcon = termCfg.icon

    const fieldRow = (label: string, value: React.ReactNode) => (
        <div className="flex items-start gap-3 py-2.5 border-b border-slate-100/80 dark:border-slate-700/30 last:border-b-0">
            <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 w-32 shrink-0 pt-0.5 uppercase tracking-wider">
                {label}
            </span>
            <span className="text-sm text-slate-700 dark:text-slate-200 min-w-0 break-words">
                {value || (
                    <span className="text-slate-300 dark:text-slate-600">
                        —
                    </span>
                )}
            </span>
        </div>
    )

    if (!item) return null

    const customHeader = (
        <div
            className={clsx(
                'flex items-center gap-3 px-4 py-3.5 rounded-xl',
                termCfg.sectionVariant === 'blue' &&
                    'bg-gradient-to-r from-blue-50 to-blue-50/30 dark:from-blue-950/30 dark:to-blue-950/10',
                termCfg.sectionVariant === 'amber' &&
                    'bg-gradient-to-r from-amber-50 to-amber-50/30 dark:from-amber-950/30 dark:to-amber-950/10',
                termCfg.sectionVariant === 'emerald' &&
                    'bg-gradient-to-r from-emerald-50 to-emerald-50/30 dark:from-emerald-950/30 dark:to-emerald-950/10'
            )}
        >
            <div
                className={clsx(
                    'p-2.5 rounded-xl shadow-sm',
                    termCfg.statIconBg
                )}
            >
                <TermIcon className={clsx('w-5 h-5', termCfg.statIconColor)} />
            </div>
            <div className="flex-1 min-w-0">
                <h3 className="text-base font-display font-bold text-slate-900 dark:text-white truncate">
                    {item.termcode}
                </h3>
                <Badge variant={termCfg.badgeVariant} size="xs">
                    {termCfg.fallback}
                </Badge>
            </div>
            <Button variant="outline" size="sm" onClick={onEdit}>
                <Edit3 className="w-3.5 h-3.5 mr-1.5" />
                {t('common.edit', 'Edit')}
            </Button>
        </div>
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
            headerVariant="gradient"
            customHeader={customHeader}
        >
            <div className="space-y-4">
                {/* Identity & Scope */}
                <GradientSection
                    icon={FileText}
                    title={t(
                        'config.termsConditions.sections.identityScope',
                        'Identity & Scope'
                    )}
                    color="primary"
                    padding="compact"
                >
                    {fieldRow(
                        t('config.termsConditions.fields.code', 'Code'),
                        <span className="font-mono font-semibold text-primary-700 dark:text-primary-300">
                            {item.termcode}
                        </span>
                    )}
                    {fieldRow(
                        t('config.termsConditions.fields.type', 'Type'),
                        <Badge variant={termCfg.badgeVariant} size="xs">
                            {termCfg.fallback}
                        </Badge>
                    )}
                    {fieldRow(
                        t(
                            'config.termsConditions.fields.description',
                            'Description'
                        ),
                        item.description1
                    )}
                    {item.lob
                        ? fieldRow(
                              t('config.termsConditions.fields.lob', 'LOB'),
                              getLobDisplay(lobSubLobData, item.lob)
                          )
                        : null}
                    {item.sublob
                        ? fieldRow(
                              t(
                                  'config.termsConditions.fields.sublob',
                                  'Sub LOB'
                              ),
                              getSubLobDisplay(lobSubLobData, item.sublob)
                          )
                        : null}
                    {item.productid
                        ? fieldRow(
                              t(
                                  'config.termsConditions.fields.productId',
                                  'Product ID'
                              ),
                              String(item.productid)
                          )
                        : null}
                    {item.riderid
                        ? fieldRow(
                              t(
                                  'config.termsConditions.fields.riderId',
                                  'Rider ID'
                              ),
                              String(item.riderid)
                          )
                        : null}
                    {item.coveragecode
                        ? fieldRow(
                              t(
                                  'config.termsConditions.fields.coverage',
                                  'Coverage'
                              ),
                              coverageName
                          )
                        : null}
                    {fieldRow(
                        t(
                            'config.termsConditions.fields.mandatory',
                            'Mandatory'
                        ),
                        item.mandatoryflag === 'Y' ? (
                            <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
                                <CheckCircle2 className="w-3.5 h-3.5" />{' '}
                                {t('common.yes', 'Yes')}
                            </span>
                        ) : (
                            t('common.no', 'No')
                        )
                    )}
                    {fieldRow(
                        t(
                            'config.termsConditions.fields.displayOrder',
                            'Display Order'
                        ),
                        item.displayorder != null
                            ? String(item.displayorder)
                            : null
                    )}
                </GradientSection>

                {/* Dependencies & Rules */}
                {item.dependenttermcode ||
                item.dependenttype ||
                item.rulecondition ? (
                    <GradientSection
                        icon={Hash}
                        title={t(
                            'config.termsConditions.sections.dependenciesRules',
                            'Dependencies & Rules'
                        )}
                        color="amber"
                        padding="compact"
                    >
                        {fieldRow(
                            t(
                                'config.termsConditions.fields.dependentCode',
                                'Dependent Code'
                            ),
                            item.dependenttermcode
                        )}
                        {fieldRow(
                            t(
                                'config.termsConditions.fields.dependentType',
                                'Dependent Type'
                            ),
                            item.dependenttype
                        )}
                        {fieldRow(
                            t(
                                'config.termsConditions.fields.ruleCondition',
                                'Rule Condition'
                            ),
                            item.rulecondition ? (
                                <code className="text-xs bg-amber-50 dark:bg-slate-700 px-2 py-1 rounded font-mono border border-amber-200/60 dark:border-slate-600">
                                    {item.rulecondition}
                                </code>
                            ) : null
                        )}
                    </GradientSection>
                ) : null}

                {/* Dates & Versions */}
                {item.fromeffectivedate ||
                item.toeffectivedate ||
                item.fromversionid ||
                item.toversionid ? (
                    <GradientSection
                        icon={Calendar}
                        title={t(
                            'config.termsConditions.sections.datesVersions',
                            'Dates & Versions'
                        )}
                        color="emerald"
                        padding="compact"
                    >
                        {fieldRow(
                            t(
                                'config.termsConditions.fields.effectiveFrom',
                                'Effective From'
                            ),
                            formatDate(item.fromeffectivedate)
                        )}
                        {fieldRow(
                            t(
                                'config.termsConditions.fields.effectiveTo',
                                'Effective To'
                            ),
                            formatDate(item.toeffectivedate)
                        )}
                        {fieldRow(
                            t(
                                'config.termsConditions.fields.version',
                                'Version'
                            ),
                            item.termversion != null
                                ? String(item.termversion)
                                : null
                        )}
                        {fieldRow(
                            t(
                                'config.termsConditions.fields.fromVersionId',
                                'From Version ID'
                            ),
                            item.fromversionid != null
                                ? String(item.fromversionid)
                                : null
                        )}
                        {fieldRow(
                            t(
                                'config.termsConditions.fields.toVersionId',
                                'To Version ID'
                            ),
                            item.toversionid != null
                                ? String(item.toversionid)
                                : null
                        )}
                    </GradientSection>
                ) : null}

                {/* Additional Descriptions */}
                {item.description2 ||
                item.description3 ||
                item.description4 ||
                item.description5 ? (
                    <GradientSection
                        icon={FileText}
                        title={t(
                            'config.termsConditions.sections.additionalDescriptions',
                            'Additional Descriptions'
                        )}
                        color="violet"
                        padding="compact"
                    >
                        {item.description2
                            ? fieldRow(
                                  `${t('config.termsConditions.fields.description', 'Description')} 2`,
                                  item.description2
                              )
                            : null}
                        {item.description3
                            ? fieldRow(
                                  `${t('config.termsConditions.fields.description', 'Description')} 3`,
                                  item.description3
                              )
                            : null}
                        {item.description4
                            ? fieldRow(
                                  `${t('config.termsConditions.fields.description', 'Description')} 4`,
                                  item.description4
                              )
                            : null}
                        {item.description5
                            ? fieldRow(
                                  `${t('config.termsConditions.fields.description', 'Description')} 5`,
                                  item.description5
                              )
                            : null}
                    </GradientSection>
                ) : null}

                {/* Categories */}
                {item.category1 ||
                item.category2 ||
                item.category3 ||
                item.category4 ||
                item.category5 ? (
                    <GradientSection
                        icon={Tag}
                        title={t(
                            'config.termsConditions.sections.categories',
                            'Categories'
                        )}
                        color="sky"
                        padding="compact"
                    >
                        {item.category1
                            ? fieldRow(
                                  `${t('config.termsConditions.fields.category', 'Category')} 1`,
                                  item.category1
                              )
                            : null}
                        {item.category2
                            ? fieldRow(
                                  `${t('config.termsConditions.fields.category', 'Category')} 2`,
                                  item.category2
                              )
                            : null}
                        {item.category3
                            ? fieldRow(
                                  `${t('config.termsConditions.fields.category', 'Category')} 3`,
                                  item.category3
                              )
                            : null}
                        {item.category4
                            ? fieldRow(
                                  `${t('config.termsConditions.fields.category', 'Category')} 4`,
                                  item.category4
                              )
                            : null}
                        {item.category5
                            ? fieldRow(
                                  `${t('config.termsConditions.fields.category', 'Category')} 5`,
                                  item.category5
                              )
                            : null}
                    </GradientSection>
                ) : null}

                {/* Role Access */}
                {item.visibletoroles ||
                item.editablebyroles ||
                item.defaultselectedbyroles ? (
                    <GradientSection
                        icon={Users}
                        title={t(
                            'config.termsConditions.sections.roleAccess',
                            'Role Access'
                        )}
                        color="rose"
                        padding="compact"
                    >
                        {fieldRow(
                            t(
                                'config.termsConditions.fields.visibleTo',
                                'Visible To'
                            ),
                            item.visibletoroles
                        )}
                        {fieldRow(
                            t(
                                'config.termsConditions.fields.editableBy',
                                'Editable By'
                            ),
                            item.editablebyroles
                        )}
                        {fieldRow(
                            t(
                                'config.termsConditions.fields.defaultSelected',
                                'Default Selected'
                            ),
                            item.defaultselectedbyroles
                        )}
                    </GradientSection>
                ) : null}

                {/* Metadata */}
                {item.regcode || item.companycode || item.metadata ? (
                    <GradientSection
                        icon={Globe}
                        title={t(
                            'config.termsConditions.sections.other',
                            'Other'
                        )}
                        color="slate"
                        padding="compact"
                    >
                        {fieldRow(
                            t(
                                'config.termsConditions.fields.regCode',
                                'Reg Code'
                            ),
                            item.regcode
                        )}
                        {fieldRow(
                            t(
                                'config.termsConditions.fields.companyCode',
                                'Company Code'
                            ),
                            item.companycode
                        )}
                        {item.metadata
                            ? fieldRow(
                                  t(
                                      'config.termsConditions.fields.metadata',
                                      'Metadata'
                                  ),
                                  <code className="text-xs bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded font-mono block whitespace-pre-wrap max-w-full overflow-auto">
                                      {item.metadata}
                                  </code>
                              )
                            : null}
                    </GradientSection>
                ) : null}
            </div>
        </Modal>
    )
}
