import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  CreditCard,
  ExternalLink,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Button, buttonClass } from '@/components/common/Button';
import { PageLoader } from '@/components/common/PageLoader';
import { Badge, Notice, ProBadge } from '@/components/common/primitives';
import { SignInForm } from '@/components/account/SignInForm';
import { PaymentPanel } from '@/components/billing/PaymentPanel';
import { useAuthOptional } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { PRO_BILLING_DAYS, PRO_PRICE } from '@/config/plans';
import { verifyZarinpalPayment } from '@/services/billing/api';
import {
  clearPendingZarinpalCallback,
  readPendingZarinpalCallback,
} from '@/services/billing/callback';
import { formatBillingDateTime, pendingZarinpalCallbackMessage } from '@/services/billing/format';
import { useSeo } from '@/hooks/useSeo';
import { CONTACT_EMAIL } from '@/config/support';

interface CallbackNotice {
  tone: 'info' | 'success' | 'error';
  message: string;
}

export function BillingPage() {
  const auth = useAuthOptional();
  const toast = useToast();
  const [callbackNotice, setCallbackNotice] = useState<CallbackNotice | null>(null);
  const callbackStartedRef = useRef(false);

  const configured = auth?.configured ?? false;
  const loading = auth?.loading ?? false;
  const user = auth?.user ?? null;

  useSeo({
    title: 'Plan & billing',
    description: 'Sign in, manage VectorForge Pro, pay with Zarinpal or crypto, and view payment history.',
    noindex: true,
  });

  // If Zarinpal sent the buyer back while their session was inactive, finish
  // verification automatically once they sign in on this page.
  useEffect(() => {
    if (!configured || loading || !user || !auth || callbackStartedRef.current) return;
    const payload = readPendingZarinpalCallback();
    if (!payload) return;
    callbackStartedRef.current = true;
    clearPendingZarinpalCallback();
    setCallbackNotice({ tone: 'info', message: 'Verifying your Zarinpal payment…' });
    void verifyZarinpalPayment(payload.authority, payload.status !== 'OK')
      .then((result) => {
        setCallbackNotice({ tone: 'success', message: pendingZarinpalCallbackMessage(result) });
        void auth.refreshProfile();
        void auth.refreshBillingConfig();
      })
      .catch((error: unknown) => {
        setCallbackNotice({
          tone: 'error',
          message: error instanceof Error ? error.message : 'Could not verify the Zarinpal payment.',
        });
      });
  }, [configured, loading, user, auth]);

  const handleSignOut = async () => {
    if (!auth) return;
    await auth.signOut();
    toast.info('Signed out. You are back on the Free plan on this device.');
  };

  const proDays = auth?.billingConfig?.proDays ?? PRO_BILLING_DAYS;
  const priceUsd = auth?.billingConfig?.priceUsd ?? PRO_PRICE;
  const isAdmin = auth?.billingConfig?.isAdmin ?? false;
  const expiryLabel = formatBillingDateTime(auth?.planExpiresAt ?? null);

  return (
    <div className="billing-page">
      <header className="dash-header">
        <div>
          <span className="eyebrow">
            <CreditCard size={14} aria-hidden="true" />
            Account
          </span>
          <h1 className="dash-header__title">Plan &amp; billing</h1>
          <p className="dash-header__text">
            Sign in to get Pro, pay with Zarinpal or crypto, and review your payment requests. Every
            SVG file still stays in this browser.
          </p>
        </div>
      </header>

      {callbackNotice ? (
        <Notice
          tone={callbackNotice.tone}
          className="billing-page__notice"
          icon={callbackNotice.tone === 'success' ? <Check size={18} /> : <ShieldCheck size={18} />}
          title={
            callbackNotice.tone === 'success'
              ? 'Zarinpal payment verified'
              : callbackNotice.tone === 'error'
                ? 'Zarinpal verification'
                : 'Zarinpal payment'
          }
        >
          {callbackNotice.message}
        </Notice>
      ) : null}

      {!configured ? (
        <section className="panel">
          <div className="panel__body billing-empty">
            <Notice
              tone="info"
              icon={<ShieldCheck size={18} />}
              title="Accounts and billing are not connected in this build"
            >
              This deployment is running as a pure static site. Pro stays locked on Free, no payment
              is collected, and Pro cannot be unlocked locally. The site owner can enable optional
              accounts and payments with Supabase, Zarinpal, and crypto.
            </Notice>
            <p className="field__hint">
              Questions? Email{' '}
              <a className="text-link" href={`mailto:${CONTACT_EMAIL}`}>
                {CONTACT_EMAIL}
              </a>
              .
            </p>
          </div>
        </section>
      ) : loading || !auth ? (
        <PageLoader label="Checking your account…" />
      ) : !user ? (
        <section className="panel billing-auth">
          <div className="panel__head">
            <h2 className="panel__title">Sign in to manage Pro</h2>
            <Badge tone="neutral">Free without an account</Badge>
          </div>
          <div className="panel__body billing-auth__body">
            <p className="field__hint">
              You can keep using all six tools on Free without signing in. Sign in only when you want
              to buy or restore Pro across devices.
            </p>
            <SignInForm />
          </div>
        </section>
      ) : (
        <div className="settings-grid">
          <div className="settings-col">
            <section className="panel">
              <div className="panel__head">
                <h2 className="panel__title">Checkout</h2>
                {auth.isPro ? <ProBadge /> : <Badge tone="neutral">Free plan</Badge>}
              </div>
              <div className="panel__body">
                <PaymentPanel />
              </div>
            </section>
          </div>

          <div className="settings-col">
            <section className="panel">
              <div className="panel__head">
                <h2 className="panel__title">Account</h2>
                <span className="badge badge--neutral tabular">${priceUsd.toFixed(2)} / {proDays} days</span>
              </div>
              <div className="panel__body settings-stack">
                <dl className="kv">
                  <div className="kv__row">
                    <dt>Email</dt>
                    <dd className="billing-account__email">{auth.email ?? '—'}</dd>
                  </div>
                  <div className="kv__row">
                    <dt>Plan</dt>
                    <dd>{auth.isPro ? <ProBadge /> : <Badge tone="neutral">Free</Badge>}</dd>
                  </div>
                  {auth.isPro ? (
                    <div className="kv__row">
                      <dt>Pro until</dt>
                      <dd>{expiryLabel || 'No expiry set'}</dd>
                    </div>
                  ) : null}
                  <div className="kv__row">
                    <dt>File processing</dt>
                    <dd>100% in this browser</dd>
                  </div>
                </dl>

                <p className="field__hint">
                  Signing in stores only your email and Pro entitlement on the account server. SVG
                  files are never uploaded. Pro is a one-time {proDays}-day purchase with no
                  auto-renewal; paying again adds {proDays} more days.
                </p>

                <div className="billing-account__actions">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={RefreshCw}
                    onClick={() => {
                      void auth.refreshProfile();
                      void auth.refreshBillingConfig();
                      toast.info('Account status refreshed.');
                    }}
                  >
                    Refresh status
                  </Button>
                  <Button variant="ghost" size="sm" icon={LogOut} onClick={() => void handleSignOut()}>
                    Sign out
                  </Button>
                </div>

                {isAdmin ? (
                  <Link to="/app/admin" className={buttonClass({ variant: 'secondary', size: 'sm', block: true })}>
                    <ShieldCheck size={15} aria-hidden="true" />
                    Payment approvals
                    <ExternalLink size={13} aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            </section>

            <section className="panel">
              <div className="panel__head">
                <h2 className="panel__title">Pro includes</h2>
                <Sparkles size={16} aria-hidden="true" />
              </div>
              <div className="panel__body settings-stack">
                <ul className="feature-checks">
                  <li>
                    <Check size={15} aria-hidden="true" />
                    <span>Advanced optimizer controls, sprite options, and palette export.</span>
                  </li>
                  <li>
                    <Check size={15} aria-hidden="true" />
                    <span>PNG, WebP, and JPEG exports up to 4× and 4096 px.</span>
                  </li>
                  <li>
                    <Check size={15} aria-hidden="true" />
                    <span>Inspector accessibility audit and JSON structure report.</span>
                  </li>
                  <li>
                    <Check size={15} aria-hidden="true" />
                    <span>Up to 25 files per batch and 10 MB per file.</span>
                  </li>
                </ul>
                <Link to="/pricing" className="text-link">
                  Compare Free and Pro
                </Link>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
