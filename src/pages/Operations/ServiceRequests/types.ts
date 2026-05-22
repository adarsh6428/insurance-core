export interface IReviewModeProps {
  mode: 'review';
  reviewData: Record<string, unknown>;
  onSave: (updatedData: Record<string, unknown>) => Promise<void>;
  onCancel: () => void;
  isSaving: boolean;
  /** When true, all fields are read-only (view mode before clicking Edit) */
  readOnly?: boolean;
}
