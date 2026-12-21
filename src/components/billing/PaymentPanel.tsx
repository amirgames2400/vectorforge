import { useCallback, useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import {
  Bitcoin,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { CopyButton } from '@/components/common/CopyButton';
import { useAuth } from '@/contexts/AuthContext';
import { PRO_BILLING_DAYS, PRO_PRICE } from '@/config/plans';
import {
  createZarinpalPayment,
  fetchMyPayments,
  submitCryptoPayment,
} from '@/services/billing/api';
import { formatBillingDateTime as formatDateTime, formatToman } from '@/services/billing/format';
import {
  CRYPTO_PAYMENT_ASSETS,
  getCryptoAsset,
  getWalletForAsset,
  validateTxHash,
  type CryptoAssetId,
} from '@/services/billing/crypto';
import type { PaymentRequest, PaymentStatus } from '@/types/account';

function errorText(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function statusLabel(status: PaymentStatus): string {
  if (status === 'approved') return 'Approved';
  if (status === 'rejected') return 'Rejected';
  return 'Pending review';
}

function statusTone(status: PaymentStatus): 'warning' | 'success' | 'error' {
  if (status === 'approved') return 'success';
  if (status === 'rejected') return 'error';
  return 'warning';
}

/**
 * Checkout and payment history for a signed-in user. Supports Zarinpal when the
 * server reports it enabled, and manual crypto review for USDT/ETH/BTC.
 * Pro is only granted by the server after payment verification/approval.
 */
export function PaymentPanel({ compact = false }: { compact?: boolean }) {
  const auth = useAuth();
  const {
    billingConfig,
    isPro,
    planExpiresAt,
    refreshProfile,
    refreshBillingConfig,
    user,
  } = auth;

  const proDays = billingConfig?.proDays ?? PRO_BILLING_DAYS;
  const priceUsd = billingConfig?.priceUsd ?? PRO_PRICE;
  const zarinpalEnabled = billingConfig?.zarinpalEnabled === true && billingConfig.amountIrr !== null;
  const amountIrr = billingConfig?.amountIrr ?? null;

  const [payments, setPayments] = useState<PaymentRequest[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [paymentsError, setPaymentsError] = useState<string | null>(null);

  const [zarinpalBusy, setZarinpalBusy] = useState(false);
  const [zarinpalError, setZarinpalError] = useState<string | null>(null);

  const [cryptoAsset, setCryptoAsset] = useState<CryptoAssetId>('USDT');
  const [txHash, setTxHash] = useState('');
  const [note, setNote] = useState('');
  const [cryptoBusy, setCryptoBusy] = useState(false);
  const [cryptoError, setCryptoError] = useState<string | null>(null);
  const [cryptoSuccess, setCryptoSuccess] = useState<string | null>(null);

  const assetSelectId = useId();
  const txInputId = useId();
  const txErrorId = useId();
  const noteInputId = useId();
  const zarinpalHeadingId = useId();
  const cryptoHeadingId = useId();
  const historyHeadingId = useId();

  const asset = getCryptoAsset(cryptoAsset) ?? CRYPTO_PAYMENT_ASSETS[0]!;
  const wallet = getWalletForAsset(asset);

  const loadPayments = useCallback(async () => {
    try {
      const rows = await fetchMyPayments();
      setPayments(rows);
      setPaymentsError(null);
    } catch (error) {
      setPaymentsError(errorText(error, 'Could not load your payment history.'));
    } finally {
      setPaymentsLoading(false);
    }
  }, []);

  useEffect(() => {
    setPaymentsLoading(true);
    void loadPayments();
    void refreshBillingConfig();
  }, [loadPayments, refreshBillingConfig, user?.id]);

  const hasPending = useMemo(() => payments.some((payment) => payment.status === 'pending'), [payments]);
  const pendingProviders = useMemo(
    () => new Set(payments.filter((payment) => payment.status === 'pending').map((payment) => payment.provider)),
    [payments],
  );

  useEffect(() => {
    if (!hasPending) return;
    const timer = window.setInterval(() => {
      void loadPayments();
      void refreshProfile();
    }, 20_000);
    return () => window.clearInterval(timer);
  }, [hasPending, loadPayments, refreshProfile]);

  const handleZarinpal = async () => {
    setZarinpalError(null);
    setZarinpalBusy(true);
    try {
      const { paymentUrl } = await createZarinpalPayment();
      window.location.assign(paymentUrl);
    } catch (error) {
      setZarinpalError(errorText(error, 'Could not start Zarinpal payment. Please try again.'));
      setZarinpalBusy(false);
    }
  };

  const handleCryptoSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCryptoError(null);
    setCryptoSuccess(null);
    const validationError = validateTxHash(asset.id, txHash);
    if (validationError) {
      setCryptoError(validationError);
      return;
    }
    setCryptoBusy(true);
    try {
      await submitCryptoPayment({ asset: asset.id, txHash, note });
      setCryptoSuccess(
        `Transaction submitted. We will verify the ${asset.label} transfer on-chain and activate Pro for ${proDays} days once it is approved.`,
      );
      setTxHash('');
      setNote('');
      await loadPayments();
      void refreshProfile();
    } catch (error) {
      setCryptoError(errorText(error, 'Could not submit the payment. Please try again.'));
    } finally {
      setCryptoBusy(false);
    }
  };

  const visiblePayments = compact ? payments.slice(0, 4) : payments;
  const expiryLabel = planExpiresAt ? formatDateTime(planExpiresAt) : '';

  return (
    <div className="payment-panel">
      {isPro ? (
        <div className="notice notice--success" role="status">
          <CheckCircle2 size={18} className="notice__icon" aria-hidden="true" />
          <div className="notice__body">
            <span className="notice__title">Pro is active</span>
            <span>
              {expiryLabel ? `Your Pro access runs until ${expiryLabel}.` : 'Your Pro access is active.'}{' '}
              Paying again extends Pro by {proDays} days from the current expiry.
            </span>
          </div>
        </div>
      ) : null}

      {hasPending ? (
        <div className="notice notice--info" role="status">
          <Clock size={18} className="notice__icon" aria-hidden="true" />
          <div className="notice__body">
            <span className="notice__title">Payment awaiting review</span>
            <span>
              {pendingProviders.has('zarinpal') && pendingProviders.has('crypto')
                ? 'Payments are verified before Pro is activated. Crypto payments are checked on-chain and Zarinpal payments confirm automatically when you return from checkout.'
                : pendingProviders.has('zarinpal')
                  ? 'Zarinpal payments are confirmed automatically when you return from checkout. If you closed the payment page, finish or retry checkout; this page refreshes automatically.'
                  : 'Crypto payments are checked on-chain before Pro is activated. This page refreshes automatically while a request is pending.'}
            </span>
          </div>
        </div>
      ) : null}

      <div className="payment-methods">
        {zarinpalEnabled ? (
          <section className="payment-method" aria-labelledby={zarinpalHeadingId}>
            <div className="payment-method__head">
              <span className="payment-method__icon" aria-hidden="true">
                <CreditCard size={19} />
              </span>
              <div>
                <h3 className="payment-method__title" id={zarinpalHeadingId}>
                  Zarinpal
                </h3>
                <p className="payment-method__text">
                  Pay with an Iranian bank card. You will be redirected to Zarinpal and returned
                  here automatically after payment.
                </p>
              </div>
            </div>
            <div className="payment-method__price">
              <strong>{formatToman(amountIrr)}</strong>
              <span>
                for {proDays} days of Pro · one-time payment, no auto-renewal
              </span>
            </div>
            <Button
              variant="primary"
              icon={CreditCard}
              loading={zarinpalBusy}
              disabled={zarinpalBusy}
              onClick={handleZarinpal}
            >
              {isPro ? 'Extend Pro with Zarinpal' : 'Pay with Zarinpal'}
            </Button>
            {zarinpalError ? (
              <p className="form-message form-message--error" role="alert">
                {zarinpalError}
              </p>
            ) : null}
          </section>
        ) : null}

        <section className="payment-method" aria-labelledby={cryptoHeadingId}>
          <div className="payment-method__head">
            <span className="payment-method__icon" aria-hidden="true">
              <Bitcoin size={19} />
            </span>
            <div>
              <h3 className="payment-method__title" id={cryptoHeadingId}>
                Crypto (USDT, ETH, or BTC)
              </h3>
              <p className="payment-method__text">
                Send the payment on-chain, then submit the transaction hash. Payments are reviewed
                manually before Pro is activated.
              </p>
            </div>
          </div>

          <div className="payment-method__price">
            <strong>${priceUsd.toFixed(2)} equivalent</strong>
            <span>
              for {proDays} days of Pro · one-time payment, no auto-renewal
            </span>
          </div>

          <div className="field">
            <label className="field__label" htmlFor={assetSelectId}>
              Asset and network
            </label>
            <select
              id={assetSelectId}
              className="select"
              value={cryptoAsset}
              onChange={(event) => {
                const next = getCryptoAsset(event.target.value);
                if (next) {
                  setCryptoAsset(next.id);
                  setCryptoError(null);
                  setCryptoSuccess(null);
                }
              }}
              disabled={cryptoBusy}
            >
              {CRYPTO_PAYMENT_ASSETS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label} · {item.networkLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="wallet-box">
            <div className="wallet-box__text">
              <span className="wallet-box__label">
                Send {asset.label} on {asset.networkLabel} to this address
              </span>
              <code className="wallet-box__address">{wallet.address}</code>
            </div>
            <CopyButton
              text={wallet.address}
              label={`Copy ${asset.label} payment address`}
              successMessage={`${wallet.name} address copied to clipboard.`}
              showLabel
              variant="secondary"
              size="sm"
            />
          </div>
          <p className="field__hint">
            <ShieldCheck size={13} aria-hidden="true" /> Send at least the equivalent of $
            {priceUsd.toFixed(2)} in {asset.id} on {asset.networkLabel}. Use only this network for{' '}
            {asset.id}; transfers on other networks or of other assets may be lost. Crypto transfers
            are irreversible.
          </p>

          <form className="payment-form" onSubmit={handleCryptoSubmit} noValidate>
            <div className="field">
              <label className="field__label" htmlFor={txInputId}>
                Transaction hash
              </label>
              <input
                id={txInputId}
                className="input input--mono"
                value={txHash}
                onChange={(event) => {
                  setTxHash(event.target.value);
                  if (cryptoError) setCryptoError(null);
                }}
                placeholder={asset.placeholder}
                autoComplete="off"
                spellCheck={false}
                disabled={cryptoBusy}
                aria-invalid={cryptoError ? 'true' : undefined}
                aria-describedby={cryptoError ? txErrorId : undefined}
              />
              {cryptoError ? (
                <span className="field__error" id={txErrorId} role="alert">
                  {cryptoError}
                </span>
              ) : null}
            </div>
            <div className="field">
              <label className="field__label" htmlFor={noteInputId}>
                Note for the reviewer <span className="field__label-text">(optional)</span>
              </label>
              <input
                id={noteInputId}
                className="input"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={200}
                placeholder="For example: sent from exchange, date, or tx link"
                disabled={cryptoBusy}
              />
            </div>
            <Button
              type="submit"
              variant="secondary"
              icon={Send}
              loading={cryptoBusy}
              disabled={cryptoBusy}
            >
              Submit transaction for review
            </Button>
          </form>

          {cryptoSuccess ? (
            <div className="notice notice--success" role="status">
              <CheckCircle2 size={17} className="notice__icon" aria-hidden="true" />
              <div className="notice__body">
                <span className="notice__title">Submitted</span>
                <span>{cryptoSuccess}</span>
              </div>
            </div>
          ) : null}
        </section>
      </div>

      <section className="payment-history" aria-labelledby={historyHeadingId}>
        <div className="payment-history__head">
          <div>
            <h3 className="payment-history__title" id={historyHeadingId}>
              Payment history
            </h3>
            <p className="payment-history__hint">Only your own requests are shown here.</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            icon={RefreshCw}
            loading={paymentsLoading}
            onClick={() => {
              void loadPayments();
              void refreshProfile();
            }}
          >
            Refresh
          </Button>
        </div>

        {paymentsError ? (
          <p className="form-message form-message--error" role="alert">
            {paymentsError}
          </p>
        ) : null}

        {!paymentsLoading && visiblePayments.length === 0 ? (
          <p className="payment-history__empty">No payments yet.</p>
        ) : (
          <ul className="payment-history__list">
            {visiblePayments.map((payment) => {
              const paymentAsset = payment.cryptoAsset ? getCryptoAsset(payment.cryptoAsset) : null;
              const explorerUrl =
                paymentAsset && payment.txHash ? `${paymentAsset.explorerTxBase}${payment.txHash}` : null;
              return (
                <li key={payment.id} className="payment-row">
                  <div className="payment-row__main">
                    <div className="payment-row__title">
                      <strong>
                        {payment.provider === 'zarinpal'
                          ? 'Zarinpal'
                          : `Crypto · ${payment.cryptoAsset ?? 'On-chain'}`}
                      </strong>
                      <span className={`badge badge--${statusTone(payment.status)}`}>
                        {statusLabel(payment.status)}
                      </span>
                    </div>
                    <span className="payment-row__meta">
                      {payment.provider === 'zarinpal'
                        ? formatToman(payment.amountIrr)
                        : `$${payment.amountUsd.toFixed(2)} in ${payment.cryptoAsset ?? 'crypto'}`}{' '}
                      · {payment.planDays} days · {formatDateTime(payment.createdAt)}
                    </span>
                    {explorerUrl && paymentAsset ? (
                      <a
                        className="payment-row__link"
                        href={explorerUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                      >
                        View transaction on {paymentAsset.explorerName}
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    ) : null}
                    {payment.adminNote ? (
                      <span className="payment-row__note">Reviewer note: {payment.adminNote}</span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {compact && payments.length > visiblePayments.length ? (
          <p className="field__hint">Older payments are listed on the Plan &amp; billing page.</p>
        ) : null}
      </section>
    </div>
  );
}
