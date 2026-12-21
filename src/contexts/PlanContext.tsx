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
 * Billing is not connected in this local-first build, so there is no verified
 * subscription and every browser stays on Free. Pro entitlements must only be
 * enabled here after a real purchase is verified by a billing provider.
 *
 * Earlier prototypes stored a `vf.plan.v1` preview flag. It is intentionally
 * ignored (and cleared on mount) so it can never unlock Pro controls.
 */
const ACTIVE_PLAN_ID: Plan = 'free';

export function PlanProvider({ children }: { children: ReactNode }) {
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

  const plan = PLANS[ACTIVE_PLAN_ID];

  const value = useMemo<PlanContextValue>(
    () => ({
      plan,
      planId: ACTIVE_PLAN_ID,
      isPro: ACTIVE_PLAN_ID === 'pro',
      limits: plan.limits,
      upgradeOpen,
      upgradeFeature,
      openUpgrade,
      closeUpgrade,
    }),
    [plan, upgradeOpen, upgradeFeature, openUpgrade, closeUpgrade],
  );

  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
}

export function usePlan(): PlanContextValue {
  const context = useContext(PlanContext);
  if (!context) throw new Error('usePlan must be used inside PlanProvider');
  return context;
}
