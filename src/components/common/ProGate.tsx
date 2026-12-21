import {
  useRef,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { Lock, Sparkles } from 'lucide-react';
import { usePlan } from '@/contexts/PlanContext';
import { cn } from '@/utils/misc';

/**
 * Wraps Pro-only controls. On the Free plan the real controls stay mounted but
 * are blurred, hidden from assistive technology, made inert, and guarded with
 * capture handlers, so they cannot be clicked, focused, selected, or reached
 * with the keyboard. A single unlock button sits on top and opens the upgrade
 * dialog; it never unlocks Pro on its own.
 */
export function ProGate({
  feature,
  children,
  className,
  compact = false,
}: {
  feature: string;
  children: ReactNode;
  className?: string;
  /** Shorter gate for small option groups such as converter formats/scales. */
  compact?: boolean;
}) {
  const { isPro, openUpgrade } = usePlan();
  const contentRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLButtonElement>(null);

  if (isPro) return <>{children}</>;

  const isInsideContent = (target: EventTarget | null): boolean =>
    target instanceof Node && Boolean(contentRef.current?.contains(target));

  const handleClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (!isInsideContent(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    openUpgrade(feature);
  };

  const handleFocusCapture = (event: FocusEvent<HTMLDivElement>) => {
    if (!isInsideContent(event.target)) return;
    event.stopPropagation();
    veilRef.current?.focus();
  };

  const handleKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!isInsideContent(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    veilRef.current?.focus();
    openUpgrade(feature);
  };

  return (
    <div
      className={cn('pro-gate pro-gate--locked', compact && 'pro-gate--compact')}
      data-pro-gate={feature}
      onClickCapture={handleClickCapture}
      onFocusCapture={handleFocusCapture}
      onKeyDownCapture={handleKeyDownCapture}
    >
      <div
        ref={contentRef}
        className={cn('pro-gate__content', className)}
        inert
        aria-hidden="true"
      >
        {children}
      </div>
      <button
        ref={veilRef}
        type="button"
        className="pro-gate__veil"
        onClick={() => openUpgrade(feature)}
        aria-label={`Unlock ${feature} with Pro`}
      >
        <span className="pro-gate__veil-badge">
          <Lock size={12} aria-hidden="true" />
          Pro feature
        </span>
        <span className="pro-gate__veil-text">Unlock these options with a Pro subscription.</span>
        <span className="pro-gate__veil-action">
          <Sparkles size={13} aria-hidden="true" />
          Unlock with Pro
        </span>
      </button>
    </div>
  );
}

/** Inline callout explaining that a group of controls needs Pro. */
export function ProUpsell({
  feature,
  text,
  className,
}: {
  feature: string;
  text: string;
  className?: string;
}) {
  const { isPro, openUpgrade } = usePlan();
  if (isPro) return null;
  return (
    <div className={cn('pro-unlock-row', className)}>
      <span>
        <strong>Pro:</strong> {text}
      </span>
      <button type="button" className="pro-lock-btn" onClick={() => openUpgrade(feature)}>
        <Sparkles size={12} aria-hidden="true" />
        Unlock
      </button>
    </div>
  );
}

export function ProPill({ label = 'Pro' }: { label?: string }) {
  return (
    <span className="pro-tag">
      <Lock size={10} aria-hidden="true" />
      {label}
    </span>
  );
}
