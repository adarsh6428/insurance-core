/**
 * CashDepositCustomFilters — Source + References filter sections
 * Rendered inside the SidebarFilterPanel via renderCustomFilters prop
 */
import type { SelectOption } from '@/components/ui/form-inputs'
import { Input, Select } from '@/components/ui/form-inputs'
import { useTranslation } from '@/context/LanguageContext'
import type { LobSubLobMasterItem } from '@/services/lobService'
import { getAllSubLobs, getUniqueLobs } from '@/services/lobService'
import type { ProductMaster } from '@/services/productService'
import { getProductsByScope } from '@/services/productService'
import {
    FilterGroup,
    FilterRow,
    GenSourceFilterSection,
} from '@modules/banking/components/GenSourceFilterSection'
import React, { useCallback, useMemo } from 'react'

// Keys from FINANCIALACCOUNTSCOPEKEYS that are handled as dedicated static fields above
const LIMIT_REFS_EXCLUDE_KEYS = ['LOB', 'SUBLOB', 'POLICYID', 'PRODUCTID']

interface CashDepositCustomFiltersProps {
    localValues: Record<string, string>
    onLocalChange: (id: string, value: string) => void
    sourceOptions: SelectOption[]
    lobSubLobData: LobSubLobMasterItem[]
    products: ProductMaster[]
    /** Options from getOptions('FINANCIALACCOUNTSCOPEKEYS') */
    limitRefOptions: SelectOption[]
}

// ===== Main Component =====

export const CashDepositCustomFilters: React.FC<
    CashDepositCustomFiltersProps
> = ({
    localValues,
    onLocalChange,
    sourceOptions,
    lobSubLobData,
    products,
    limitRefOptions,
}) => {
    const { t } = useTranslation()

    // ===== References section =====

    const lobOptions = useMemo(
        () =>
            getUniqueLobs(lobSubLobData).map((o) => ({
                value: o.value,
                label: o.label,
            })),
        [lobSubLobData]
    )

    const sublobOptions = useMemo(
        () =>
            getAllSubLobs(lobSubLobData).map((o) => ({
                value: o.value,
                label: o.label,
            })),
        [lobSubLobData]
    )

    const productOptions = useMemo(() => {
        const filtered = getProductsByScope(
            products,
            localValues.lob || undefined,
            localValues.sublob || undefined
        )
        return filtered.map((p) => ({
            value: String(p.productid),
            label: String(p.productid),
        }))
    }, [products, localValues.lob, localValues.sublob])

    const handleLobChange = useCallback(
        (value: string) => {
            onLocalChange('lob', value as string)
            onLocalChange('productId', '')
        },
        [onLocalChange]
    )

    const handleSublobChange = useCallback(
        (value: string) => {
            onLocalChange('sublob', value as string)
            onLocalChange('productId', '')
        },
        [onLocalChange]
    )

    const hasRefValues = !!(
        localValues.lob ||
        localValues.sublob ||
        localValues.productId ||
        localValues.policyId ||
        localValues.limitRefs
    )

    return (
        <>
            {/* ===== Source Section ===== */}
            <GenSourceFilterSection
                localValues={localValues}
                onLocalChange={onLocalChange}
                sourceOptions={sourceOptions}
            />

            {/* ===== References Section ===== */}
            <FilterGroup
                title={t('cashDeposits.limitReferences', 'Limit References')}
                defaultExpanded={hasRefValues}
                hasActiveFields={hasRefValues}
            >
                <div className="space-y-2">
                    {/* LOB */}
                    <FilterRow
                        label={t('common.lob', 'LOB')}
                        isActive={!!localValues.lob}
                    >
                        <Select
                            value={localValues.lob || ''}
                            onChange={(val) => handleLobChange(val as string)}
                            options={lobOptions}
                            placeholder={t('common.selectLob', 'Select LOB')}
                            size="sm"
                            clearable
                            searchable={lobOptions.length > 6}
                        />
                    </FilterRow>

                    {/* SubLOB */}
                    <FilterRow
                        label={t('common.sublob', 'SubLOB')}
                        isActive={!!localValues.sublob}
                    >
                        <Select
                            value={localValues.sublob || ''}
                            onChange={(val) =>
                                handleSublobChange(val as string)
                            }
                            options={sublobOptions}
                            placeholder={t(
                                'common.selectSublob',
                                'Select SubLOB'
                            )}
                            size="sm"
                            clearable
                            searchable={sublobOptions.length > 6}
                        />
                    </FilterRow>

                    {/* Product ID */}
                    <FilterRow
                        label={t('common.productId', 'Product ID')}
                        isActive={!!localValues.productId}
                    >
                        <Select
                            value={localValues.productId || ''}
                            onChange={(val) =>
                                onLocalChange('productId', val as string)
                            }
                            options={productOptions}
                            placeholder={t(
                                'common.selectProduct',
                                'Select Product'
                            )}
                            size="sm"
                            clearable
                            searchable={productOptions.length > 6}
                        />
                    </FilterRow>

                    {/* Policy ID */}
                    <FilterRow
                        label={t('common.policyId', 'Policy ID')}
                        isActive={!!localValues.policyId}
                    >
                        <Input
                            value={localValues.policyId || ''}
                            onChange={(e) =>
                                onLocalChange('policyId', e.target.value)
                            }
                            placeholder={t(
                                'common.enterPolicyId',
                                'Enter Policy ID'
                            )}
                            size="sm"
                        />
                    </FilterRow>
                </div>

                {/* Dynamic keyword-based reference filters */}
                <GenSourceFilterSection
                    localValues={localValues}
                    onLocalChange={onLocalChange}
                    sourceOptions={limitRefOptions}
                    excludeKeys={LIMIT_REFS_EXCLUDE_KEYS}
                    filterKey="limitRefs"
                    title={t(
                        'cashDeposits.additionalRefs',
                        'Additional References'
                    )}
                />
            </FilterGroup>
        </>
    )
}
