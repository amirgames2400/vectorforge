import { Check, CreditCard, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Modal } from './Modal';
import { Button, buttonClass } from './Button';
import { ProBadge } from './primitives';
import { usePlan } from '@/contexts/PlanContext';
import { useAuthOptional } from '@/contexts/AuthContext';
import { PRO_BILLING_DAYS, PRO_FEATURES, PRO_PRICE } from '@/config/plans';
import { SignInForm } from '@/components/account/SignInForm';
import { PaymentPanel } from '@/components/billing/PaymentPanel';

/**
 * Global upgrade dialog. Without a configured Supabase project it explains that
 * Pro is locked in this build. With accounts enabled it offers sign-in and a
 * real one-time checkout (Zarinpal or manually reviewed crypto); Pro is granted
 * only by the server after payment verification.
 */
export function UpgradeDialog() {
  const { upgradeOpen, upgradeFeature, closeUpgrade, isPro } = usePlan();
  const auth = useAuthOptional();
  const configured = auth?.configured ?? false;
  const authLoading = auth?.loading ?? false;
  const signedIn = Boolean(auth?.user);
  const proDays = auth?.billingConfig?.proDays ?? PRO_BILLING_DAYS;

  const description = upgradeFeature
    ? `“${upgradeFeature}” is part of the Pro plan.`
    : 'Advanced controls and larger batches for production SVG work.';

  if (!configured) {
    return (
      <Modal
        open={upgradeOpen}
        onClose={closeUpgrade}
        title={
          <span className="upgrade-title">
            Unlock VectorForge Pro <ProBadge />
          </span>
        }
        description={
          upgradeFeature
            ? `“${upgradeFeature}” is part of the Pro plan and stays locked until a subscription is purchased.`
            : 'Advanced controls and larger batches for production SVG work — locked on Free.'
        }
        footer={
          <>
            <Button variant="ghost" onClick={closeUpgrade}>
              Close
            </Button>
            <Link to="/pricing" className={buttonClass({ variant: 'primary' })} onClick={closeUpgrade}>
              <CreditCard size={16} aria-hidden="true" />
              View Pro plan
            </Link>
          </>
        }
      >
        <div className="upgrade">
          <div className="upgrade__price">
            <div>
              <p className="upgrade__price-label">VectorForge Pro</p>
              <p className="upgrade__price-value">
                ${PRO_PRICE.toFixed(2)}
                <span>/month</span>
              </p>
            </div>
            <span className="badge badge--warning">Provisional price</span>
          </div>

          <ul className="upgrade__list">
            {Object.values(PRO_FEATURES).map((feature) => (
              <li key={feature}>
                <Check size={15} aria-hidden="true" />
                <span>{feature}</span>
              </li>
            ))}
            <li>
              <Check size={15} aria-hidden="true" />
              <span>Up to 25 files per batch, 10 MB files, 4× exports up to 4096 px</span>
            </li>
          </ul>

          <div className="notice notice--info">
            <Lock size={18} className="notice__icon" aria-hidden="true" />
            <div className="notice__body">
              <span className="notice__title">Locked until a subscription is purchased</span>
              <span>
                Billing is not connected in this build, so there is no checkout and no way to unlock
                Pro on this device. Pro controls stay blurred and inactive on Free. The $4.99/month
                price is provisional, and no payment has been taken.
              </span>
            </div>
          </div>

          <div className="upgrade__trust">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>Your files are still processed only in this browser.</span>
          </div>
        </div>
      </Modal>
    );
  }

  const footer = (
    <>
      <Button variant="ghost" onClick={closeUpgrade}>
        Close
      </Button>
      <Link
        to={signedIn ? '/app/billing' : '/pricing'}
        className={buttonClass({ variant: 'primary' })}
        onClick={closeUpgrade}
      >
        <CreditCard size={16} aria-hidden="true" />
        {signedIn ? 'Full billing page' : 'Compare plans'}
      </Link>
    </>
  );

  return (
    <Modal
      open={upgradeOpen}
      onClose={closeUpgrade}
      size={signedIn ? 'lg' : 'md'}
      title={
        <span className="upgrade-title">
          {isPro ? 'VectorForge Pro is active' : 'Unlock VectorForge Pro'} <ProBadge />
        </span>
      }
      description={
        isPro
          ? 'Your Pro controls are unlocked. Manage payments and renewal from Plan & billing.'
          : signedIn
            ? `Complete a one-time ${proDays}-day purchase. No subscription or automatic renewal.`
            : `${description} Sign in to pay with Zarinpal or crypto.`
      }
      footer={footer}
    >
      {authLoading ? (
        <p className="field__hint">Checking your account…</p>
      ) : isPro ? (
        <div className="upgrade">
          <div className="notice notice--success">
            <Sparkles size={18} className="notice__icon" aria-hidden="true" />
            <div className="notice__body">
              <span className="notice__title">Pro is unlocked</span>
              <span>
                All Pro controls are active while your entitlement is valid. Open Plan &amp; billing
                to see the expiry date, payment history, or extend Pro.
              </span>
            </div>
          </div>
          <div className="upgrade__trust">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>Your files are still processed only in this browser.</span>
          </div>
        </div>
      ) : signedIn ? (
        <div className="upgrade upgrade--checkout">
          <div className="upgrade__price">
            <div>
              <p className="upgrade__price-label">VectorForge Pro</p>
              <p className="upgrade__price-value">
                ${PRO_PRICE.toFixed(2)}
                <span>/{proDays} days</span>
              </p>
            </div>
            <span className="badge badge--pro">One-time</span>
          </div>
          <p className="field__hint">
            Pro adds advanced optimizer, sprite, color, converter, and inspector controls plus larger
            limits. Paying again before expiry adds {proDays} days to the remaining time.
          </p>
          <PaymentPanel compact />
          <div className="upgrade__trust">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>Your files are still processed only in this browser.</span>
          </div>
        </div>
      ) : (
        <div className="upgrade">
          <div className="upgrade__price">
            <div>
              <p className="upgrade__price-label">VectorForge Pro</p>
              <p className="upgrade__price-value">
                ${PRO_PRICE.toFixed(2)}
                <span>/{proDays} days</span>
              </p>
            </div>
            <span className="badge badge--pro">One-time</span>
          </div>

          <ul className="upgrade__list">
            {Object.values(PRO_FEATURES).map((feature) => (
              <li key={feature}>
                <Check size={15} aria-hidden="true" />
                <span>{feature}</span>
              </li>
            ))}
            <li>
              <Check size={15} aria-hidden="true" />
              <span>Up to 25 files per batch, 10 MB files, 4× exports up to 4096 px</span>
            </li>
          </ul>

          <div className="notice notice--info">
            <Lock size={18} className="notice__icon" aria-hidden="true" />
            <div className="notice__body">
              <span className="notice__title">Sign in to continue</span>
              <span>
                Pro is a one-time {proDays}-day purchase. Sign in with Google or an email magic link
                to pay with Zarinpal or crypto. No password is needed.
              </span>
            </div>
          </div>

          <SignInForm />

          <div className="upgrade__trust">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>Your files are still processed only in this browser.</span>
          </div>
        </div>
      )}
    </Modal>
  );
}
