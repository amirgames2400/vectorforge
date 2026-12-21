import type { ReactNode } from 'react';
import { cn } from '@/utils/misc';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'error' | 'info' | 'pro';

export function Badge({
  tone = 'neutral',
  children,
  className,
  title,
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <span className={cn('badge', `badge--${tone}`, className)} title={title}>
      {children}
    </span>
  );
}

export function ProBadge({ className }: { className?: string }) {
  return (
    <span className={cn('badge', 'badge--pro', className)} title="Available on the Pro plan">
      Pro
    </span>
  );
}

export function Spinner({ large = false, label }: { large?: boolean; label?: string }) {
  return (
    <span className={cn('spinner', large && 'spinner--lg')} role={label ? 'status' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />
  );
}

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  text?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, text, actions, className }: EmptyStateProps) {
  return (
    <div className={cn('empty-state', className)}>
      {icon ? <div className="empty-state__icon">{icon}</div> : null}
      <p className="empty-state__title">{title}</p>
      {text ? <p className="empty-state__text">{text}</p> : null}
      {actions ? <div className="empty-state__actions">{actions}</div> : null}
    </div>
  );
}

export type NoticeTone = 'neutral' | 'info' | 'warning' | 'error' | 'success';

export function Notice({
  tone = 'neutral',
  icon,
  title,
  children,
  className,
}: {
  tone?: NoticeTone;
  icon?: ReactNode;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('notice', tone !== 'neutral' && `notice--${tone}`, className)} role={tone === 'error' ? 'alert' : undefined}>
      {icon ? <span className="notice__icon">{icon}</span> : null}
      <div className="notice__body">
        {title ? <span className="notice__title">{title}</span> : null}
        {children ? <div>{children}</div> : null}
      </div>
    </div>
  );
}

export function Stat({
  label,
  value,
  sub,
  tone,
  mono = false,
  title,
}: {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  tone?: 'success' | 'warning' | 'error';
  mono?: boolean;
  title?: string;
}) {
  return (
    <div className={cn('stat', tone && `stat--${tone}`)} title={title}>
      <span className="stat__label">{label}</span>
      <span className={cn('stat__value', mono && 'stat__value--mono')}>{value}</span>
      {sub ? <span className="stat__sub">{sub}</span> : null}
    </div>
  );
}
