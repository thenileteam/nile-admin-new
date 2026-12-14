import { useRef } from "react";
import { Button, ButtonRow } from "./Button";
import { Dialog } from "./Dialog";

export interface ConfirmDialogProps {
  open: boolean;
  /** Ask the question and name the item: "Delete Ankaro tote bag?" */
  title: string;
  /** Say what happens and whether it can be undone. */
  description: string;
  /** Say the action: "Delete product". */
  confirmLabel: string;
  cancelLabel?: string;
  /** Danger is the default: confirmation is for work that is hard to undo. */
  tone?: "danger" | "default";
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/**
 * Confirmation for an action the user cannot take back. Focus starts on Cancel,
 * so a stray Enter does not delete anything.
 */
export const ConfirmDialog = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "danger",
  loading = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) => {
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      hideClose
      initialFocusRef={cancelRef}
      footer={
        <ButtonRow>
          <Button ref={cancelRef} variant="secondary" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === "danger" ? "dangerSolid" : "primary"}
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </ButtonRow>
      }
    />
  );
};
