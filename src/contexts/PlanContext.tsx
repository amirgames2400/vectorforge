import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Plan } from '@/types';
import { PLANS, type PlanDefinition, type PlanLimits } from '@/config/plans';
import { removeStorage } from '@/utils/storage';
import { useAuthOptional } from '@/contexts/AuthContext';

interface PlanContextValue {
  /** The active plan definition (id, name, price, limits). */
  plan: PlanDefinition;
  /** Plan identifier, "free" or "pro". */
  planId: Plan;
  isPro: boolean;
  limits: PlanLimits;
  upgradeOpen: boolean;
  upgradeFeature: string | null;
  openUpgrade: (feature?: string) => void;
  closeUpgrade: () => void;
}

const PlanContext = createContext<PlanContextValue | null>(null);

/**
 * The active plan comes exclusively from the signed-in user's server profile
 * (`AuthContext`), which resolves to Free without a configured Supabase project
 * or a session. There is no local plan storage or unlock flag.
 *
 * An earlier prototype stored a `vf.plan.v1` preview flag; it is intentionally
 * ignored and cleared on mount so it can never unlock Pro controls.
 */
export function PlanProvider({ children }: { children: ReactNode }) {
  const auth = useAuthOptional();
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [upgradeFeature, setUpgradeFeature] = useState<string | null>(null);

  useEffect(() => {
    removeStorage('vf.plan.v1');
  }, []);

  const openUpgrade = useCallback((feature?: string) => {
    setUpgradeFeature(feature ?? null);
    setUpgradeOpen(true);
  }, []);

  const closeUpgrade = useCallback(() => {
    setUpgradeOpen(false);
  }, []);

  const planId: Plan = auth?.isPro ? 'pro' : 'free';
  const plan = PLANS[planId];

  const value = useMemo<PlanContextValue>(
    () => ({
      plan,
      planId,
      isPro: planId === 'pro',
      limits: plan.limits,
      upgradeOpen,
      upgradeFeature,
      openUpgrade,
      closeUpgrade,
    }),
    [plan, planId, upgradeOpen, upgradeFeature, openUpgrade, closeUpgrade],
  );

  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
}

export function usePlan(): PlanContextValue {
  const context = useContext(PlanContext);
  if (!context) throw new Error('usePlan must be used inside PlanProvider');
  return context;
}
