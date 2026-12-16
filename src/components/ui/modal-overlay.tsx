'use client';

import {
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type RefObject,
  useLayoutEffect,
  useRef,
} from 'react';
import './overlay.css';

export type OverlayDismissReason = 'backdrop' | 'escape';

type ModalOverlayProps = Pick<
  ComponentPropsWithoutRef<'dialog'>,
  'aria-labelledby' | 'aria-describedby' | 'children'
> & {
  open: boolean;
  placement: 'center' | 'bottom' | 'full';
  onDismiss: (reason: OverlayDismissReason) => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
};

const focusableSelector =
  'a[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable], [tabindex]';

function trapTab(event: KeyboardEvent<HTMLDialogElement>) {
  if (event.key !== 'Tab' || event.defaultPrevented || event.ctrlKey || event.metaKey) return;

  const dialog = event.currentTarget;
  const tabbable = Array.from(dialog.querySelectorAll<HTMLElement>(focusableSelector))
    .filter(
      (element) =>
        (element.tabIndex >= 0 ||
          (element.isContentEditable && !element.hasAttribute('tabindex'))) &&
        !element.matches(':disabled') &&
        !element.closest('[inert]') &&
        element.getClientRects().length > 0 &&
        getComputedStyle(element).visibility === 'visible',
    )
    .sort(
      (a, b) => (a.tabIndex > 0 ? a.tabIndex : Infinity) - (b.tabIndex > 0 ? b.tabIndex : Infinity),
    );
  const active = dialog.ownerDocument.activeElement;

  // Safari's default Tab behavior can skip buttons even inside a modal dialog.
  event.preventDefault();
  if (tabbable.length === 0) return;

  const activeIndex = tabbable.findIndex((element) => element === active);
  const previousIndex = activeIndex <= 0 ? tabbable.length - 1 : activeIndex - 1;
  const nextIndex = event.shiftKey ? previousIndex : (activeIndex + 1) % tabbable.length;
  tabbable[nextIndex].focus();
}

export function ModalOverlay({
  open,
  placement,
  onDismiss,
  returnFocusRef,
  ...props
}: ModalOverlayProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const backdropPress = useRef(false);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    const active = dialog.ownerDocument.activeElement;
    const trigger = returnFocusRef?.current ?? (active instanceof HTMLElement ? active : null);

    dialog.showModal();
    dialog
      .querySelector<HTMLElement>('[data-overlay-initial-focus]')
      ?.focus({ preventScroll: true });

    return () => {
      backdropPress.current = false;
      dialog.close();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [open, returnFocusRef]);

  return (
    <dialog
      {...props}
      aria-modal="true"
      className="ui-overlay"
      data-placement={placement}
      ref={dialogRef}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onDismiss('escape');
      }}
      onPointerDown={(event) => {
        backdropPress.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (backdropPress.current && event.target === event.currentTarget) {
          onDismiss('backdrop');
        }
        backdropPress.current = false;
      }}
      onKeyDown={trapTab}
    />
  );
}
