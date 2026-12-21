import { Moon, Sun } from 'lucide-react';
import { useSettings } from '@/contexts/SettingsContext';
import { Tooltip } from './Tooltip';
import { cn } from '@/utils/misc';

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, toggleTheme } = useSettings();
  const nextLabel = resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  return (
    <Tooltip label={nextLabel} side="bottom">
      <button
        type="button"
        className={cn('btn btn--ghost btn--icon', className)}
        onClick={toggleTheme}
        aria-label={nextLabel}
      >
        {resolvedTheme === 'dark' ? (
          <Sun size={18} aria-hidden="true" />
        ) : (
          <Moon size={18} aria-hidden="true" />
        )}
      </button>
    </Tooltip>
  );
}
