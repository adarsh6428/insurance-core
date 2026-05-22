/**
 * ReinsurerDeleteModal - Confirmation modal for deleting a reinsurer
 */
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { PartnerMaster } from "@/types/reinsurance";
import { AlertTriangle, Trash2 } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface ReinsurerDeleteModalProps {
  isOpen: boolean;
  reinsurer: PartnerMaster | null;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const ReinsurerDeleteModal = ({
  isOpen,
  reinsurer,
  isDeleting,
  onClose,
  onConfirm,
}: ReinsurerDeleteModalProps) => {
  const { t } = useLanguage();

  if (!reinsurer) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("reinsurance.pages.reinsurers.deleteReinsurer", "Delete Reinsurer")}
      icon={<Trash2 className="w-5 h-5 text-rose-500" />}
      size="sm"
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={isDeleting}>
            {t("common.cancel", "Cancel")}
          </Button>
          <Button
            variant="danger"
            onClick={onConfirm}
            loading={isDeleting}
            icon={<Trash2 />}
          >
            {t("common.delete", "Delete")}
          </Button>
        </div>
      }
    >
      <div className="text-center py-4">
        <div className="mx-auto w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center mb-4">
          <AlertTriangle className="w-6 h-6 text-rose-600 dark:text-rose-400" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
          {t("reinsurance.pages.reinsurers.confirmDelete", "Are you sure?")}
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {t(
            "reinsurance.pages.reinsurers.deleteWarning",
            'This will permanently delete the reinsurer "{{name}}" ({{code}}). This action cannot be undone.',
            { name: reinsurer.partnername, code: reinsurer.partnercode }
          )}
        </p>
      </div>
    </Modal>
  );
};
