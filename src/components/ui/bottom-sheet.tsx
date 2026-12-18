'use client';

import { type ReactNode, type RefObject, useId } from 'react';
import { Button } from './button';
import { ModalOverlay, type OverlayDismissReason } from './modal-overlay';

export type BottomSheetProps = {
  open: boolean;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  // none은 footer에 닫는 버튼을 직접 넣을 때 쓴다.
  closePlacement?: 'header' | 'footer' | 'none';
  closeLabel?: string;
  returnFocusRef?: RefObject<HTMLElement | null>;
  onClose: (reason: OverlayDismissReason | 'close') => void;
};

export function BottomSheet({
  open,
  title,
  children,
  footer,
  closePlacement = 'header',
  closeLabel = '닫기',
  returnFocusRef,
  onClose,
}: BottomSheetProps) {
  const titleId = useId();

  return (
    <ModalOverlay
      open={open}
      placement="bottom"
      onDismiss={onClose}
      returnFocusRef={returnFocusRef}
      aria-labelledby={titleId}
    >
      <div className="ui-overlay-sheet">
        <div className="ui-overlay-handle" aria-hidden="true" />
        <header className="ui-overlay-sheet-header">
          <h2
            id={titleId}
            className="ui-overlay-sheet-title"
            tabIndex={-1}
            data-overlay-initial-focus
          >
            {title}
          </h2>
          {closePlacement === 'header' && (
            <Button
              variant="secondary"
              className="ui-overlay-icon-close"
              aria-label={closeLabel}
              onClick={() => onClose('close')}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </Button>
          )}
        </header>
        <div className="ui-overlay-scroll-body" tabIndex={0}>
          {children}
        </div>
        {(footer != null || closePlacement === 'footer') && (
          <div className="ui-overlay-sheet-footer">
            {footer}
            {closePlacement === 'footer' && (
              <Button variant="secondary" onClick={() => onClose('close')}>
                {closeLabel}
              </Button>
            )}
          </div>
        )}
      </div>
    </ModalOverlay>
  );
}
