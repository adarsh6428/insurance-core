import { DraggableTable } from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'

import type {
    IValidationRuleRaw,
    ValidationRuleTableProps,
} from '../../../types'
import {
    useValidationRuleColumns,
    useValidationExpandedRow,
    VALIDATION_TABLE_PAGINATION,
} from '../../../hooks/Validation/useValidationRuleColumns'

export function ValidationRuleTable({
    data,
    isLoading,
    onEdit,
    onDelete,
    onReorder,
    emptyMessage,
}: ValidationRuleTableProps & { emptyMessage?: string }) {
    const { t } = useTranslation()
    const columns = useValidationRuleColumns(onEdit, onDelete)
    const renderExpandedRow = useValidationExpandedRow()

    return (
        <DraggableTable<IValidationRuleRaw>
            data={data}
            columns={columns}
            keyExtractor={(item) => `${item.validationruleuid}_${item.ruleseq}`}
            onReorder={onReorder}
            loading={isLoading}
            emptyMessage={
                emptyMessage ||
                t('config.validations.noRules', 'No validation rules found')
            }
            config={{
                enablePagination: true,
                enableSort: true,
                enableSearch: false,
                enableArrowReorder: true,
                enableDragDrop: true,
                enableSequenceInput: true,
                enableExpandableRows: true,
            }}
            pagination={VALIDATION_TABLE_PAGINATION}
            renderExpandedRow={renderExpandedRow}
            stickyHeader
        />
    )
}
