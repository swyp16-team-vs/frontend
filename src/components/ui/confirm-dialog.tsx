'use client';

import { type ReactNode, type RefObject, useId, useRef, useState } from 'react';
import { Button } from './button';
import { ModalOverlay, type OverlayDismissReason } from './modal-overlay';

export type ConfirmDialogProps = {
  open: boolean;
  title: string;
  eyebrow?: string;
  description?: string;
  children?: ReactNode;
  /** null이면 확인 버튼만 있는 안내다. */
  cancelLabel?: string | null;
  confirmLabel: string;
  confirmVariant?: 'primary' | 'danger';
  confirmDisabled?: boolean;
  loading?: boolean;
  returnFocusRef?: RefObject<HTMLElement | null>;
  onClose: (reason: OverlayDismissReason | 'cancel') => void;
  /** Handle recoverable errors in the caller and keep open to preserve input. */
  onConfirm: () => void | Promise<void>;
};

export function ConfirmDialog({
  open,
  title,
  eyebrow,
  description,
  children,
  cancelLabel = '취소',
  confirmLabel,
  confirmVariant = 'primary',
  confirmDisabled,
  loading = false,
  returnFocusRef,
  onClose,
  onConfirm,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const confirming = useRef(false);
  const [pending, setPending] = useState(false);
  const stackActions = Array.from((cancelLabel ?? '') + confirmLabel).length > 18;

  async function confirm() {
    if (confirming.current || loading || confirmDisabled) return;

    confirming.current = true;
    setPending(true);
    try {
      await onConfirm();
    } finally {
      confirming.current = false;
      setPending(false);
    }
  }

  return (
    <ModalOverlay
      open={open}
      placement="center"
      onDismiss={onClose}
      returnFocusRef={returnFocusRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
    >
      <div className="ui-overlay-confirm" data-tone={confirmVariant}>
        <div className="ui-overlay-scroll-body">
          {eyebrow && <p className="ui-overlay-eyebrow">{eyebrow}</p>}
          <h2
            id={titleId}
            className="ui-overlay-confirm-title"
            tabIndex={children != null ? -1 : undefined}
            data-overlay-initial-focus={children != null ? '' : undefined}
          >
            {title}
          </h2>
          {description && (
            <p className="ui-overlay-description" id={descriptionId}>
              {description}
            </p>
          )}
          {children}
        </div>
        <div className="ui-overlay-actions" data-stacked={stackActions || undefined}>
          {cancelLabel !== null && (
            <Button
              variant="secondary"
              onClick={() => onClose('cancel')}
              data-overlay-initial-focus={children == null ? '' : undefined}
            >
              {cancelLabel}
            </Button>
          )}
          <Button
            variant={confirmVariant}
            disabled={confirmDisabled && !pending && !loading}
            loading={pending || loading}
            onClick={confirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </ModalOverlay>
  );
}
