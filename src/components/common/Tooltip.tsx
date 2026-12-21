import type { ReactNode } from 'react';
import { cn } from '@/utils/misc';

interface TooltipProps {
  label: string;
  children: ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
}

/**
 * Lightweight hover/focus tooltip. The bubble is always in the accessibility
 * tree as a description; it becomes visible on hover or keyboard focus.
 */
export function Tooltip({ label, children, side = 'top', className }: TooltipProps) {
  return (
    <span className={cn('tooltip', side !== 'top' && `tooltip--${side}`, className)}>
      {children}
      <span className="tooltip__bubble" role="tooltip">
        {label}
      </span>
    </span>
  );
}
