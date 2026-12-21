import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

export type StatusTone = 'idle' | 'busy' | 'success' | 'error';

interface StatusState {
  message: string;
  tone: StatusTone;
  /** Short context such as "3 of 3 files ready". */
  detail: string | null;
}

interface StatusContextValue extends StatusState {
  setStatus: (message: string, tone?: StatusTone, detail?: string | null) => void;
  resetStatus: () => void;
}

const INITIAL: StatusState = { message: 'Ready', tone: 'idle', detail: null };

const StatusContext = createContext<StatusContextValue | null>(null);

export function StatusProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StatusState>(INITIAL);
  const counter = useRef(0);

  const setStatus = useCallback(
    (message: string, tone: StatusTone = 'idle', detail: string | null = null) => {
      counter.current += 1;
      setState({ message, tone, detail });
    },
    [],
  );

  const resetStatus = useCallback(() => {
    counter.current += 1;
    setState(INITIAL);
  }, []);

  const value = useMemo<StatusContextValue>(
    () => ({ ...state, setStatus, resetStatus }),
    [state, setStatus, resetStatus],
  );

  return <StatusContext.Provider value={value}>{children}</StatusContext.Provider>;
}

export function useStatus(): StatusContextValue {
  const context = useContext(StatusContext);
  if (!context) throw new Error('useStatus must be used inside StatusProvider');
  return context;
}
