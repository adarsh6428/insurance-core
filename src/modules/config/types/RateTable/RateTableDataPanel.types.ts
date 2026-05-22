import type { RateTableData } from '..';

export interface RateTableDataPanelProps {
    isOpen: boolean;
    onClose: () => void;
    ratetabletypeuid: string | number;
    ratetabledetailuid?: string | number | null;
    ratetablename?: string;
}

export interface FetchRateTableDataParams {
    ratetabletypeuid: string;
    ratetabledetailuid?: string | null;
    pageNumber?: number;
    pageSize?: number;
}

export interface FetchRateTableDataResponse {
    ratedata: RateTableData[];
    totalCount: number;
}

export interface DeleteRateTableRowParams {
    ratetabletypeuid: string;
    conditionvalue: string;
    isdelete: boolean;
}

export interface UpsertRateTableRowParams {
    ratetabledetailuid: string;
    rows: Array<{ rowindex?: number; rowdata: unknown[] }>;
}

export interface DownloadRateTableDataParams {
    ratetabletypeuid: string;
    ratetabledetailuid?: string | null;
}
