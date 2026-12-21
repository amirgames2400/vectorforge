import { Link } from 'react-router-dom';
import { cn } from '@/utils/misc';

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      className={cn('brand__mark', className)}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="32" height="32" rx="8.5" fill="var(--logo-mark-bg)" />
      <path
        d="M9.5 10.5 16 23l6.5-12.5"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9.5" cy="10.5" r="2.1" fill="#ffffff" />
      <circle cx="22.5" cy="10.5" r="2.1" fill="#ffffff" />
      <circle cx="16" cy="23" r="2.1" fill="#ffffff" />
    </svg>
  );
}

interface BrandProps {
  to?: string;
  compact?: boolean;
  onClick?: () => void;
  className?: string;
}

export function Brand({ to = '/', compact = false, onClick, className }: BrandProps) {
  return (
    <Link
      to={to}
      className={cn('brand', compact && 'brand--sm', className)}
      onClick={onClick}
      aria-label="VectorForge home"
    >
      <LogoMark />
      <span className="brand__text">VectorForge</span>
    </Link>
  );
}
