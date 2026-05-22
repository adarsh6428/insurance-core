import type { RateTableData } from "..";

export type RowFormData = Record<string, string>;

export interface RateTableRowModalProps {
    isOpen: boolean;
    onClose: () => void;
    columnKeys: string[];
    mode: 'add' | 'edit';
    editingRow: RateTableData | null;
    onSave: (rows: RowFormData[]) => Promise<void>;
    isSaving: boolean;
}

export interface UseRateTableRowFormParams {
    isOpen: boolean;
    columnKeys: string[];
    mode: 'add' | 'edit';
    editingRow: RateTableData | null;
    onSave: (rows: RowFormData[]) => Promise<void>;
}