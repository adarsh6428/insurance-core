export interface DependencyRow {
  ratetabledependencyuid: string;
  keyword: string;
  datatype: string;
  comparer: string;
  colindex: number;
  priorityscore: number | null;
  prioritysequence: number | null;
}
