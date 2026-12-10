'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentPropsWithRef, MouseEvent } from 'react';
import './button.css';

const button = cva('ui-button', {
  variants: {
    variant: {
      primary: 'ui-button-primary',
      secondary: 'ui-button-secondary',
      danger: 'ui-button-danger',
    },
  },
  defaultVariants: { variant: 'primary' },
});

export type ButtonProps = ComponentPropsWithRef<'button'> &
  VariantProps<typeof button> & { loading?: boolean };

export function Button({
  type = 'button',
  variant,
  className,
  disabled,
  loading = false,
  children,
  onClick,
  'aria-busy': ariaBusy,
  'aria-disabled': ariaDisabled,
  ...props
}: ButtonProps) {
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (loading || ariaDisabled === true || ariaDisabled === 'true') {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    onClick?.(event);
  }

  return (
    <button
      {...props}
      type={type}
      className={button({ variant, className })}
      disabled={disabled}
      aria-disabled={loading || ariaDisabled}
      aria-busy={loading || ariaBusy}
      onClick={handleClick}
    >
      {loading && <span aria-hidden="true" className="ui-button-spinner" />}
      {children}
    </button>
  );
}
