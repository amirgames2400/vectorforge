import { useState, type FormEvent } from 'react';
import { LogIn, Mail, Send } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/contexts/AuthContext';
import { googleAuthEnabled } from '@/lib/supabase';

/**
 * Passwordless sign-in used by the account dialog, the billing page, and the
 * upgrade dialog. Email magic links always work once Supabase is configured;
 * Google is shown only when VITE_GOOGLE_AUTH_ENABLED=true.
 */
export function SignInForm({ onSent }: { onSent?: () => void }) {
  const { signInWithEmail, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState<'google' | 'email' | null>(null);

  const handleGoogle = async () => {
    setError(null);
    setBusy('google');
    const result = await signInWithGoogle();
    if (result.error) {
      setError(result.error);
      setBusy(null);
    }
  };

  const handleEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Enter your email address.');
      return;
    }
    setBusy('email');
    const result = await signInWithEmail(trimmed);
    setBusy(null);
    if (result.error) {
      setError(result.error);
      return;
    }
    setSentTo(trimmed.toLowerCase());
    onSent?.();
  };

  if (sentTo) {
    return (
      <div className="signin-form">
        <div className="notice notice--info" role="status">
          <Mail size={18} className="notice__icon" aria-hidden="true" />
          <div className="notice__body">
            <span className="notice__title">Check your inbox</span>
            <span>
              We sent a sign-in link to <strong>{sentTo}</strong>. Open it in this browser to finish
              signing in. You can close this tab afterwards.
            </span>
          </div>
        </div>
        <p className="field__hint">
          The email can take a minute to arrive. Check spam if you don’t see it.
        </p>
        <Button
          variant="secondary"
          onClick={() => {
            setSentTo(null);
            setError(null);
          }}
        >
          Use a different email
        </Button>
      </div>
    );
  }

  return (
    <div className="signin-form">
      {googleAuthEnabled ? (
        <>
          <Button
            variant="secondary"
            block
            icon={LogIn}
            loading={busy === 'google'}
            disabled={busy !== null}
            onClick={handleGoogle}
          >
            Continue with Google
          </Button>
          <div className="signin-divider" aria-hidden="true">
            <span>or continue with email</span>
          </div>
        </>
      ) : null}

      <form className="signin-form__email" onSubmit={handleEmail} noValidate>
        <div className="field">
          <label className="field__label" htmlFor="signin-email">
            Email address
          </label>
          <input
            id="signin-email"
            type="email"
            className="input"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (error) setError(null);
            }}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? 'signin-email-error' : undefined}
            disabled={busy !== null}
            required
          />
          {error ? (
            <span className="field__error" id="signin-email-error" role="alert">
              {error}
            </span>
          ) : null}
        </div>
        <Button
          type="submit"
          variant="primary"
          block
          icon={Send}
          loading={busy === 'email'}
          disabled={busy !== null}
        >
          Email me a sign-in link
        </Button>
      </form>

      <p className="field__hint">
        No password needed. New accounts are created automatically on first sign-in. You can delete
        your account any time by contacting support.
      </p>
    </div>
  );
}
