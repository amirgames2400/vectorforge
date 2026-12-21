import type { LucideIcon } from 'lucide-react';
import { Lock } from 'lucide-react';
import { cn } from '@/utils/misc';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
  /** Shows a small lock; selecting it should open the upgrade dialog. */
  locked?: boolean;
  title?: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  block?: boolean;
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  block = false,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      className={cn('segmented', block && 'segmented--block', className)}
      role="group"
      aria-label={ariaLabel}
    >
      {options.map((option) => {
        const Icon = option.icon;
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            className="segmented__option"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            title={option.title}
          >
            {Icon ? <Icon size={14} aria-hidden="true" /> : null}
            <span>{option.label}</span>
            {option.locked ? (
              <Lock size={11} aria-label="Pro feature" style={{ opacity: 0.75 }} />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
