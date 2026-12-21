import { useCallback, useEffect, useState } from 'react';
import {
  Bitcoin,
  Check,
  Clock,
  CreditCard,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageLoader } from '@/components/common/PageLoader';
import { Badge, Notice } from '@/components/common/primitives';
import { SignInForm } from '@/components/account/SignInForm';
import { useAuthOptional } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { adminListPayments, adminReviewPayment } from '@/services/billing/api';
import { getCryptoAsset } from '@/services/billing/crypto';
import { formatBillingDateTime, formatToman } from '@/services/billing/format';
import { useSeo } from '@/hooks/useSeo';
import type { PaymentRequest } from '@/types/account';

interface ConfirmAction {
  requestId: string;
  action: 'approve' | 'reject';
}

function providerLabel(payment: PaymentRequest): string {
  return payment.provider === 'zarinpal'
    ? 'Zarinpal'
    : `Crypto · ${payment.cryptoAsset ?? 'On-chain'}`;
}

function amountLabel(payment: PaymentRequest): string {
  if (payment.provider === 'zarinpal') {
    return `${formatToman(payment.amountIrr)} ($${payment.amountUsd.toFixed(2)} listed)`;
  }
  const asset = payment.cryptoAsset ? getCryptoAsset(payment.cryptoAsset) : null;
  return `$${payment.amountUsd.toFixed(2)} equivalent in ${asset?.label ?? payment.cryptoAsset ?? 'crypto'}`;
}

export function AdminPaymentsPage() {
  const auth = useAuthOptional();
  const toast = useToast();

  const configured = auth?.configured ?? false;
  const authLoading = auth?.loading ?? false;
  const user = auth?.user ?? null;
  const isAdmin = auth?.billingConfig?.isAdmin === true;
  const billingLoaded = Boolean(auth?.billingConfig);

  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acting, setActing] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);

  useSeo({
    title: 'Payment approvals',
    description: 'Review pending crypto and Zarinpal payment requests and activate Pro.',
    noindex: true,
  });

  const load = useCallback(async () => {
    setListLoading(true);
    try {
      setRequests(await adminListPayments());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load payment requests.');
    } finally {
      setListLoading(false);
    }
  }, []);

  const ready = configured && !authLoading && Boolean(user) && isAdmin;
  useEffect(() => {
    if (!ready) return;
    void load();
  }, [ready, load]);

  const review = async (requestId: string, action: 'approve' | 'reject') => {
    setActing(`${action}:${requestId}`);
    setError(null);
    try {
      await adminReviewPayment(action, requestId, notes[requestId] ?? '');
      toast.success(
        action === 'approve'
          ? 'Payment approved. Pro access has been extended.'
          : 'Payment rejected. No Pro access was added.',
      );
      setNotes((previous) => {
        const next = { ...previous };
        delete next[requestId];
        return next;
      });
      await load();
      void auth?.refreshProfile();
      void auth?.refreshBillingConfig();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not update the payment request.';
      setError(message);
      toast.error(message);
    } finally {
      setActing(null);
    }
  };

  const pending = requests.filter((request) => request.status === 'pending');
  const reviewed = requests.filter((request) => request.status !== 'pending').slice(0, 30);
  const confirmTarget = confirmAction
    ? requests.find((request) => request.id === confirmAction.requestId) ?? null
    : null;

  return (
    <div className="billing-page admin-page">
      <header className="dash-header">
        <div>
          <span className="eyebrow">
            <ShieldCheck size={14} aria-hidden="true" />
            Admin
          </span>
          <h1 className="dash-header__title">Payment approvals</h1>
          <p className="dash-header__text">
            Verify crypto transactions on-chain before approving. Zarinpal payments are verified and
            activated automatically.
          </p>
        </div>
        {ready ? (
          <div className="dash-header__actions">
            <Button
              variant="secondary"
              icon={RefreshCw}
              loading={listLoading}
              onClick={() => void load()}
            >
              Refresh
            </Button>
          </div>
        ) : null}
      </header>

      {!configured ? (
        <section className="panel">
          <div className="panel__body">
            <Notice tone="info" icon={<ShieldCheck size={18} />} title="Accounts are not enabled in this build">
              Configure Supabase to review payment requests.
            </Notice>
          </div>
        </section>
      ) : authLoading || (user && !billingLoaded) ? (
        <PageLoader label="Checking admin access…" />
      ) : !user ? (
        <section className="panel billing-auth">
          <div className="panel__head">
            <h2 className="panel__title">Admin sign-in required</h2>
          </div>
          <div className="panel__body billing-auth__body">
            <p className="field__hint">
              Sign in with an administrator email to review pending payment requests.
            </p>
            <SignInForm />
          </div>
        </section>
      ) : !isAdmin ? (
        <section className="panel">
          <div className="panel__body">
            <Notice tone="warning" icon={<ShieldCheck size={18} />} title="Administrator access only">
              This account is not listed in the server-side admin allowlist. If you are the site
              owner, set the <code>ADMIN_EMAILS</code> secret for the Edge Functions.
            </Notice>
          </div>
        </section>
      ) : (
        <>
          {error ? (
            <Notice tone="error" title="Request failed">
              {error}
            </Notice>
          ) : null}

          <section className="panel">
            <div className="panel__head">
              <h2 className="panel__title">
                <Clock size={16} aria-hidden="true" /> Pending requests
              </h2>
              <Badge tone={pending.length > 0 ? 'warning' : 'neutral'}>{pending.length} pending</Badge>
            </div>
            <div className="panel__body">
              {listLoading && requests.length === 0 ? (
                <PageLoader label="Loading payment requests…" />
              ) : pending.length === 0 ? (
                <p className="field__hint">No pending payment requests.</p>
              ) : (
                <ul className="admin-payment-list">
                  {pending.map((payment) => {
                    const asset = payment.cryptoAsset ? getCryptoAsset(payment.cryptoAsset) : null;
                    const explorerUrl =
                      asset && payment.txHash ? `${asset.explorerTxBase}${payment.txHash}` : null;
                    const busy = acting !== null;
                    return (
                      <li key={payment.id} className="admin-payment">
                        <div className="admin-payment__head">
                          <div>
                            <strong className="admin-payment__email">
                              {payment.userEmail ?? 'Unknown user'}
                            </strong>
                            <span className="admin-payment__meta">
                              {providerLabel(payment)} · {amountLabel(payment)} · {payment.planDays}{' '}
                              days · {formatBillingDateTime(payment.createdAt)}
                            </span>
                          </div>
                          <span className="admin-payment__provider">
                            {payment.provider === 'zarinpal' ? (
                              <CreditCard size={15} aria-hidden="true" />
                            ) : (
                              <Bitcoin size={15} aria-hidden="true" />
                            )}
                            {payment.provider === 'zarinpal' ? 'Zarinpal' : asset?.networkLabel ?? 'Crypto'}
                          </span>
                        </div>

                        {payment.txHash ? (
                          <div className="admin-payment__tx">
                            <span className="field__label">Transaction hash</span>
                            <code className="admin-payment__hash">{payment.txHash}</code>
                            {explorerUrl && asset ? (
                              <a
                                className="payment-row__link"
                                href={explorerUrl}
                                target="_blank"
                                rel="noreferrer noopener"
                              >
                                Verify on {asset.explorerName}
                                <ExternalLink size={12} aria-hidden="true" />
                              </a>
                            ) : null}
                          </div>
                        ) : null}

                        {payment.userNote ? (
                          <p className="admin-payment__note">
                            <strong>User note:</strong> {payment.userNote}
                          </p>
                        ) : null}

                        <div className="admin-payment__review">
                          <div className="field">
                            <label className="field__label" htmlFor={`review-note-${payment.id}`}>
                              Reviewer note <span className="field__label-text">(optional, shown to the user)</span>
                            </label>
                            <input
                              id={`review-note-${payment.id}`}
                              className="input"
                              value={notes[payment.id] ?? ''}
                              maxLength={200}
                              placeholder="For example: verified on-chain, 1 confirmation"
                              disabled={busy}
                              onChange={(event) => {
                                const value = event.target.value;
                                setNotes((previous) => ({ ...previous, [payment.id]: value }));
                              }}
                            />
                          </div>
                          <div className="admin-payment__actions">
                            <Button
                              variant="primary"
                              icon={Check}
                              loading={acting === `approve:${payment.id}`}
                              disabled={busy}
                              onClick={() =>
                                setConfirmAction({ requestId: payment.id, action: 'approve' })
                              }
                            >
                              Approve &amp; activate Pro
                            </Button>
                            <Button
                              variant="danger"
                              icon={X}
                              loading={acting === `reject:${payment.id}`}
                              disabled={busy}
                              onClick={() =>
                                setConfirmAction({ requestId: payment.id, action: 'reject' })
                              }
                            >
                              Reject
                            </Button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2 className="panel__title">Recent decisions</h2>
              <Badge tone="neutral">{reviewed.length} shown</Badge>
            </div>
            <div className="panel__body">
              {reviewed.length === 0 ? (
                <p className="field__hint">Approved and rejected requests will appear here.</p>
              ) : (
                <ul className="admin-payment-list">
                  {reviewed.map((payment) => (
                    <li key={payment.id} className="admin-payment admin-payment--compact">
                      <div className="admin-payment__head">
                        <div>
                          <strong className="admin-payment__email">
                            {payment.userEmail ?? 'Unknown user'}
                          </strong>
                          <span className="admin-payment__meta">
                            {providerLabel(payment)} · {amountLabel(payment)} ·{' '}
                            {payment.planDays} days · reviewed {formatBillingDateTime(payment.reviewedAt) || '—'}
                          </span>
                        </div>
                        <Badge tone={payment.status === 'approved' ? 'success' : 'error'}>
                          {payment.status === 'approved' ? 'Approved' : 'Rejected'}
                        </Badge>
                      </div>
                      {payment.adminNote ? (
                        <p className="admin-payment__note">
                          <strong>Reviewer note:</strong> {payment.adminNote}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </>
      )}

      <ConfirmDialog
        open={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        title={confirmAction?.action === 'approve' ? 'Approve this payment?' : 'Reject this payment?'}
        description={
          confirmAction?.action === 'approve'
            ? `This marks the request approved and adds ${confirmTarget?.planDays ?? 30} days of Pro to ${confirmTarget?.userEmail ?? 'the user'}'s account. Make sure you verified the payment first — this cannot be undone from the site.`
            : 'The request is marked rejected and the user sees your reviewer note. No Pro access is added. This cannot be undone from the site.'
        }
        confirmLabel={confirmAction?.action === 'approve' ? 'Approve & activate Pro' : 'Reject request'}
        tone={confirmAction?.action === 'approve' ? 'primary' : 'danger'}
        onConfirm={() => {
          if (!confirmAction) return;
          const { requestId, action } = confirmAction;
          setConfirmAction(null);
          void review(requestId, action);
        }}
      />
    </div>
  );
}
