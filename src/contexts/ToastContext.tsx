import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastInput, ToastItem, ToastTone } from '@/types';
import { uniqueId } from '@/utils/misc';

interface ToastContextValue {
  toast: (input: ToastInput | string) => string;
  success: (message: string, title?: string) => string;
  error: (message: string, title?: string) => string;
  warning: (message: string, title?: string) => string;
  info: (message: string, title?: string) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const MAX_VISIBLE = 4;

const ICONS: Record<ToastTone, typeof Info> = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<string, number>());

  const dismiss = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
    setItems((previous) => previous.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (input: ToastInput | string): string => {
      const normalized: ToastInput = typeof input === 'string' ? { message: input } : input;
      const id = uniqueId('toast');
      const item: ToastItem = {
        id,
        tone: normalized.tone ?? 'info',
        title: normalized.title,
        message: normalized.message,
        duration: normalized.duration ?? (normalized.tone === 'error' ? 7000 : 5000),
      };
      setItems((previous) => [...previous.slice(-(MAX_VISIBLE - 1)), item]);
      const duration = item.duration ?? 5000;
      if (duration > 0) {
        const timer = window.setTimeout(() => dismiss(id), duration);
        timers.current.set(id, timer);
      }
      return id;
    },
    [dismiss],
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      toast,
      dismiss,
      success: (message, title) => toast({ message, title, tone: 'success' }),
      error: (message, title) => toast({ message, title, tone: 'error' }),
      warning: (message, title) => toast({ message, title, tone: 'warning' }),
      info: (message, title) => toast({ message, title, tone: 'info' }),
    }),
    [toast, dismiss],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {typeof document !== 'undefined'
        ? createPortal(
            <div className="toast-viewport" aria-live="polite" aria-relevant="additions">
              {items.map((item) => {
                const Icon = ICONS[item.tone];
                return (
                  <div
                    key={item.id}
                    className={`toast toast--${item.tone}`}
                    role={item.tone === 'error' ? 'alert' : 'status'}
                  >
                    <Icon size={18} className="toast__icon" aria-hidden="true" />
                    <div className="toast__body">
                      {item.title ? <p className="toast__title">{item.title}</p> : null}
                      <p className="toast__message">{item.message}</p>
                    </div>
                    <button
                      type="button"
                      className="toast__close"
                      onClick={() => dismiss(item.id)}
                      aria-label="Dismiss notification"
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}
