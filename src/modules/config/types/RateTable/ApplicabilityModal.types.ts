import type { RateTableConfig } from '..';

export type ApplicabilityMode = 'editApplicability' | 'copyRateTable';

export interface ApplicabilityFormData {
  fromEffectiveDate: string;
  toEffectiveDate: string;
  fromVersionId: string;
  toVersionId: string;
}

export interface ApplicabilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: ApplicabilityFormData) => void;
  mode: ApplicabilityMode;
  rateTable: RateTableConfig | null;
  isSaving?: boolean;
  versionOptions?: { value: string; label: string }[];
}
