import type { ComponentPropsWithRef } from 'react';
import './selection-chip.css';

export type SelectionChipProps = Omit<ComponentPropsWithRef<'button'>, 'aria-pressed' | 'type'> & {
  selected: boolean;
  tone?: 'neutral' | 'side-a' | 'side-b';
};

export function SelectionChip({
  selected,
  tone = 'neutral',
  children,
  className,
  ...props
}: SelectionChipProps) {
  return (
    <button
      {...props}
      type="button"
      aria-pressed={selected}
      data-tone={tone}
      className={['ui-selection-chip', className].filter(Boolean).join(' ')}
    >
      <span className="ui-selection-chip-label">{children}</span>
    </button>
  );
}
