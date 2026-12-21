import { Spinner } from '@/components/common/primitives';

export function PageLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <Spinner large />
      <span>{label}</span>
    </div>
  );
}
