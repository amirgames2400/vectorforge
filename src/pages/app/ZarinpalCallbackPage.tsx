import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, CreditCard, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import { Button, buttonClass } from '@/components/common/Button';
import { PageLoader } from '@/components/common/PageLoader';
import { Notice, Spinner } from '@/components/common/primitives';
import { SignInForm } from '@/components/account/SignInForm';
import { useAuthOptional } from '@/contexts/AuthContext';
import { verifyZarinpalPayment } from '@/services/billing/api';
import {
  savePendingZarinpalCallback,
} from '@/services/billing/callback';
import { pendingZarinpalCallbackMessage } from '@/services/billing/format';
import { useSeo } from '@/hooks/useSeo';

type Phase = 'idle' | 'verifying' | 'success' | 'error';

/**
 * Zarinpal redirects here with ?Authority=...&Status=OK|NOK after checkout.
 * Verification happens server-side in the verify-zarinpal-payment function,
 * which checks the authority and amount with Zarinpal before granting Pro.
 */
export function ZarinpalCallbackPage() {
  const auth = useAuthOptional();
  const [searchParams] = useSearchParams();
  const authority = searchParams.get('Authority') ?? searchParams.get('authority') ?? '';
  const status = searchParams.get('Status') ?? searchParams.get('status') ?? '';

  const configured = auth?.configured ?? false;
  const loading = auth?.loading ?? false;
  const user = auth?.user ?? null;
  const refreshProfile = auth?.refreshProfile;
  const refreshBillingConfig = auth?.refreshBillingConfig;

  const [phase, setPhase] = useState<Phase>(authority ? 'idle' : 'error');
  const [message, setMessage] = useState(
    authority ? '' : 'Missing payment authority. Open Plan & billing to check your payment history.',
  );
  const [refId, setRefId] = useState<string | null>(null);
  const attemptKeyRef = useRef<string | null>(null);
  const savedRef = useRef(false);

  useSeo({
    title: 'Zarinpal payment verification',
    description: 'Verifying your Zarinpal payment.',
    noindex: true,
  });

  const runVerification = useCallback(async () => {
    if (!authority) return;
    setPhase('verifying');
    setMessage('');
    setRefId(null);
    try {
      const result = await verifyZarinpalPayment(authority, status !== 'OK');
      setPhase('success');
      setMessage(pendingZarinpalCallbackMessage(result));
      setRefId(result.refId ?? null);
      void refreshProfile?.();
      void refreshBillingConfig?.();
    } catch (error) {
      setPhase('error');
      setMessage(error instanceof Error ? error.message : 'Could not verify the payment.');
    }
  }, [authority, status, refreshProfile, refreshBillingConfig]);

  useEffect(() => {
    if (!configured || loading || !authority) return;
    if (!user) {
      if (!savedRef.current) {
        savedRef.current = true;
        savePendingZarinpalCallback({ authority, status });
      }
      return;
    }
    const key = `${authority}:${status}:${user.id}`;
    if (attemptKeyRef.current === key) return;
    attemptKeyRef.current = key;
    void runVerification();
  }, [configured, loading, authority, status, user, runVerification]);

  const handleRetry = () => {
    if (!authority || !user) return;
    attemptKeyRef.current = `${authority}:${status}:${user.id}`;
    void runVerification();
  };

  return (
    <div className="billing-page">
      <header className="dash-header">
        <div>
          <span className="eyebrow">
            <CreditCard size={14} aria-hidden="true" />
            Zarinpal
          </span>
          <h1 className="dash-header__title">Payment verification</h1>
          <p className="dash-header__text">
            Confirming your payment with Zarinpal and updating your Pro access.
          </p>
        </div>
      </header>

      <section className="panel">
        <div className="panel__body billing-callback">
          {!configured ? (
            <Notice tone="info" icon={<ShieldCheck size={18} />} title="Accounts are not enabled in this build">
              Zarinpal payments are only available when accounts are configured for this deployment.
            </Notice>
          ) : loading ? (
            <PageLoader label="Restoring your session…" />
          ) : !user ? (
            <div className="signin-form billing-callback__signin">
              <Notice
                tone="info"
                icon={<ShieldCheck size={18} />}
                title="Sign in to finish verifying this payment"
              >
                Sign in with the same email you used to buy Pro. Your payment reference is saved in
                this browser and will be verified automatically once you are signed in.
              </Notice>
              <SignInForm />
            </div>
          ) : phase === 'idle' || phase === 'verifying' ? (
            <div className="billing-callback__status" role="status" aria-live="polite">
              <Spinner large />
              <h2>Verifying your payment…</h2>
              <p>Please keep this page open while we confirm the payment with Zarinpal.</p>
            </div>
          ) : phase === 'success' ? (
            <div className="billing-callback__status">
              <CheckCircle2 size={42} className="billing-callback__icon billing-callback__icon--success" aria-hidden="true" />
              <h2>Payment confirmed</h2>
              <p>{message}</p>
              {refId ? (
                <p className="field__hint">
                  Zarinpal reference: <code>{refId}</code>
                </p>
              ) : null}
              <div className="billing-callback__actions">
                <Link to="/app/billing" className={buttonClass({ variant: 'primary' })}>
                  Go to Plan &amp; billing
                </Link>
                <Link to="/app" className={buttonClass({ variant: 'secondary' })}>
                  Open workspace
                </Link>
              </div>
            </div>
          ) : (
            <div className="billing-callback__status" role="alert">
              <XCircle size={42} className="billing-callback__icon billing-callback__icon--error" aria-hidden="true" />
              <h2>{status !== 'OK' ? 'Payment not completed' : 'Could not verify the payment'}</h2>
              <p>{message}</p>
              {status !== 'OK' ? (
                <p className="field__hint">No Pro access was added. You can try again from Plan &amp; billing.</p>
              ) : null}
              <div className="billing-callback__actions">
                {status === 'OK' ? (
                  <Button variant="primary" icon={RefreshCw} onClick={handleRetry}>
                    Try again
                  </Button>
                ) : null}
                <Link
                  to="/app/billing"
                  className={buttonClass({ variant: status === 'OK' ? 'secondary' : 'primary' })}
                >
                  Back to Plan &amp; billing
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
