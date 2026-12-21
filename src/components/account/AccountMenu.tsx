import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, CreditCard, LogIn, LogOut, Settings, ShieldCheck } from 'lucide-react';
import { useAuthOptional } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Button } from '@/components/common/Button';
import { Badge, ProBadge } from '@/components/common/primitives';
import { cn } from '@/utils/misc';
import { AuthDialog } from './AuthDialog';

/**
 * Header account control. Hidden entirely when accounts are not configured so
 * the pure static build stays unchanged. When signed in it shows the plan and
 * links to billing, admin approvals (for admins), and settings.
 */
export function AccountMenu({ compact = false }: { compact?: boolean }) {
  const auth = useAuthOptional();
  const toast = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  if (!auth || !auth.configured || auth.loading) return null;

  if (!auth.user) {
    return (
      <>
        <Button
          variant="secondary"
          size="sm"
          icon={LogIn}
          className={cn('account-signin', compact && 'account-signin--compact')}
          onClick={() => setDialogOpen(true)}
        >
          <span className="account-signin__label">Sign in</span>
        </Button>
        <AuthDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
      </>
    );
  }

  const label = auth.email ?? 'Account';
  const initial = label.slice(0, 1).toUpperCase();
  const isAdmin = auth.billingConfig?.isAdmin ?? false;

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await auth.signOut();
      toast.success('Signed out. You are back on the Free plan on this device.');
    } finally {
      setSigningOut(false);
      setMenuOpen(false);
    }
  };

  return (
    <div className="account-menu" ref={rootRef}>
      <button
        type="button"
        className="account-menu__trigger"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-label={`Account menu for ${label}`}
        onClick={() => setMenuOpen((value) => !value)}
      >
        <span className="account-avatar" aria-hidden="true">
          {initial}
        </span>
        <span className="account-menu__label">{auth.isPro ? 'Pro' : label}</span>
        {auth.isPro ? <ProBadge /> : null}
        <ChevronDown size={14} aria-hidden="true" />
      </button>

      {menuOpen ? (
        <div className="account-menu__dropdown" role="menu" aria-label="Account">
          <div className="account-menu__header">
            <span className="account-menu__email">{label}</span>
            {auth.isPro ? (
              <ProBadge />
            ) : (
              <Badge tone="neutral">Free</Badge>
            )}
          </div>
          <Link
            to="/app/billing"
            role="menuitem"
            className="account-menu__item"
            onClick={() => setMenuOpen(false)}
          >
            <CreditCard size={15} aria-hidden="true" />
            <span>Plan &amp; billing</span>
          </Link>
          {isAdmin ? (
            <Link
              to="/app/admin"
              role="menuitem"
              className="account-menu__item"
              onClick={() => setMenuOpen(false)}
            >
              <ShieldCheck size={15} aria-hidden="true" />
              <span>Payment approvals</span>
            </Link>
          ) : null}
          <Link
            to="/app/settings"
            role="menuitem"
            className="account-menu__item"
            onClick={() => setMenuOpen(false)}
          >
            <Settings size={15} aria-hidden="true" />
            <span>Settings</span>
          </Link>
          <div className="account-menu__divider" />
          <button
            type="button"
            role="menuitem"
            className="account-menu__item account-menu__item--danger"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            <LogOut size={15} aria-hidden="true" />
            <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
