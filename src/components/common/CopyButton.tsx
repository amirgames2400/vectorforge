import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyToClipboard } from '@/utils/clipboard';
import { useToast } from '@/contexts/ToastContext';
import { buttonClass, type ButtonSize, type ButtonVariant } from './Button';
import { cn } from '@/utils/misc';

interface CopyButtonProps {
  text: string;
  /** Accessible label, e.g. "Copy optimized SVG". */
  label?: string;
  /** Toast message shown after a successful copy. */
  successMessage?: string;
  showLabel?: boolean;
  size?: ButtonSize;
  variant?: ButtonVariant;
  className?: string;
  disabled?: boolean;
}

export function CopyButton({
  text,
  label = 'Copy to clipboard',
  successMessage = 'Copied to clipboard.',
  showLabel = false,
  size = 'sm',
  variant = 'ghost',
  className,
  disabled = false,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);
  const toast = useToast();

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const handleCopy = async () => {
    const ok = await copyToClipboard(text);
    if (!ok) {
      toast.error('Your browser blocked clipboard access. Select the text and copy it manually.');
      return;
    }
    setCopied(true);
    toast.success(successMessage);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  const iconSize = size === 'sm' ? 15 : 16;

  return (
    <button
      type="button"
      className={cn(
        buttonClass({ variant, size, iconOnly: !showLabel }, className),
        'copy-btn',
      )}
      onClick={handleCopy}
      disabled={disabled}
      aria-label={showLabel ? undefined : copied ? 'Copied' : label}
      title={label}
    >
      {copied ? (
        <Check size={iconSize} aria-hidden="true" className="text-success" />
      ) : (
        <Copy size={iconSize} aria-hidden="true" />
      )}
      {showLabel ? <span>{copied ? 'Copied' : 'Copy'}</span> : null}
    </button>
  );
}
