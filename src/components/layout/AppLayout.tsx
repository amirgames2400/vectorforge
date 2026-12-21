import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Globe,
  LayoutDashboard,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { Brand } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { AccountMenu } from '@/components/account/AccountMenu';
import { Badge, ProBadge } from '@/components/common/primitives';
import { buttonClass } from '@/components/common/Button';
import { PageLoader } from '@/components/common/PageLoader';
import { TOOLS } from '@/content/tools';
import { usePlan } from '@/contexts/PlanContext';
import { useStatus } from '@/contexts/StatusContext';
import { cn } from '@/utils/misc';

function useDocumentTitlePrefix(): string {
  const location = useLocation();
  if (location.pathname === '/app') return 'Workspace';
  if (location.pathname === '/app/settings') return 'Settings';
  const tool = TOOLS.find((item) => location.pathname.startsWith(item.appPath));
  return tool ? tool.name : 'Workspace';
}

function WorkspaceSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { isPro, openUpgrade } = usePlan();
  const location = useLocation();

  return (
    <>
      <div className="app-sidebar__head">
        <span className="app-sidebar__title">Navigation</span>
        <button
          type="button"
          className="btn btn--ghost btn--icon btn--sm"
          onClick={onNavigate}
          aria-label="Close navigation"
        >
          <X size={17} aria-hidden="true" />
        </button>
      </div>

      <div className="side-group">
        <span className="side-group__label">Workspace</span>
        <NavLink
          to="/app"
          end
          className={({ isActive }) => cn('side-link', isActive && 'active')}
          onClick={onNavigate}
        >
          <LayoutDashboard size={17} className="side-link__icon" aria-hidden="true" />
          <span>Dashboard</span>
        </NavLink>
        <NavLink
          to="/app/settings"
          className={({ isActive }) => cn('side-link', isActive && 'active')}
          onClick={onNavigate}
        >
          <Settings size={17} className="side-link__icon" aria-hidden="true" />
          <span>Settings</span>
        </NavLink>
      </div>

      <div className="side-group">
        <span className="side-group__label">SVG tools</span>
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <NavLink
              key={tool.id}
              to={tool.appPath}
              className={({ isActive }) => cn('side-link', isActive && 'active')}
              onClick={onNavigate}
              data-tool-link={tool.id}
            >
              <Icon size={17} className="side-link__icon" aria-hidden="true" />
              <span>{tool.name}</span>
              {location.pathname === tool.appPath ? (
                <span className="sr-only">(current)</span>
              ) : null}
            </NavLink>
          );
        })}
      </div>

      <div className="sidebar-foot">
        <div className="sidebar-note">
          <ShieldCheck size={15} aria-hidden="true" />
          <span>Private by design. Files stay in this browser and are never uploaded.</span>
        </div>
        <div className="plan-card">
          <div className="plan-card__row">
            <span className="plan-card__name">VectorForge {isPro ? 'Pro' : 'Free'}</span>
            {isPro ? <ProBadge /> : <Badge tone="neutral">Free</Badge>}
          </div>
          <p className="plan-card__text">
            {isPro
              ? 'All Pro features are unlocked.'
              : 'Up to 3 files per batch, 2 MB files, and PNG exports up to 2048 px.'}
          </p>
          {isPro ? (
            <Link
              to="/app/billing"
              className={buttonClass({ variant: 'secondary', size: 'sm', block: true })}
              onClick={onNavigate}
            >
              Manage plan
            </Link>
          ) : (
            <button
              type="button"
              className={buttonClass({ variant: 'primary', size: 'sm', block: true })}
              onClick={() => {
                onNavigate?.();
                openUpgrade();
              }}
            >
              <Sparkles size={14} aria-hidden="true" />
              Explore Pro
            </button>
          )}
        </div>
      </div>
    </>
  );
}

function StatusBar() {
  const { message, tone, detail } = useStatus();
  return (
    <footer className="statusbar" role="status" aria-live="polite">
      <div className="statusbar__group">
        <span className="statusbar__item statusbar__local">
          <ShieldCheck size={14} aria-hidden="true" />
          <span>Local only</span>
        </span>
        <span className="statusbar__item grow">
          <span
            className={cn(
              'statusbar__dot',
              tone === 'busy' && 'statusbar__dot--busy',
              tone === 'error' && 'statusbar__dot--error',
            )}
            aria-hidden="true"
          />
          <span
            className={cn(
              'statusbar__message',
              tone === 'busy' && 'statusbar__message--busy',
              tone === 'success' && 'statusbar__message--success',
              tone === 'error' && 'statusbar__message--error',
            )}
          >
            {message}
          </span>
        </span>
      </div>
      <div className="statusbar__group">
        {detail ? <span className="statusbar__item statusbar__hide-sm">{detail}</span> : null}
        <span className="statusbar__hint statusbar__hide-sm">No uploads · Files stay local</span>
      </div>
    </footer>
  );
}

export function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const currentTitle = useDocumentTitlePrefix();
  const { isPro, openUpgrade } = usePlan();

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, left: 0 });
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [drawerOpen]);

  useEffect(() => {
    const query = window.matchMedia('(min-width: 1025px)');
    const listener = (event: MediaQueryListEvent) => {
      if (event.matches) setDrawerOpen(false);
    };
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
  }, []);

  return (
    <div className="app-shell">
      <a href="#app-main" className="skip-link">
        Skip to tool
      </a>
      <header className="app-header">
        <div className="app-header__left">
          <button
            type="button"
            className="btn btn--ghost btn--icon btn--sm app-header__menu"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            aria-controls="app-sidebar"
          >
            <Menu size={19} aria-hidden="true" />
          </button>
          <Brand to="/app" compact />
          <div className="app-header__crumb" aria-label="Breadcrumb">
            <span className="app-header__crumb-root">Workspace</span>
            <span className="app-header__crumb-sep" aria-hidden="true">
              /
            </span>
            <span className="app-header__crumb-current">{currentTitle}</span>
          </div>
        </div>
        <div className="app-header__right">
          <Link to="/" className={buttonClass({ variant: 'ghost', size: 'sm' }, 'app-header__link')}>
            <Globe size={16} aria-hidden="true" />
            <span>Website</span>
          </Link>
          <ThemeToggle />
          <AccountMenu compact />
          {isPro ? (
            <span className="app-header__plan" title="Pro plan active">
              <ProBadge />
            </span>
          ) : (
            <button
              type="button"
              className={buttonClass({ variant: 'secondary', size: 'sm' })}
              onClick={() => openUpgrade()}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span className="label-full">Upgrade</span>
              <span className="label-short">Pro</span>
            </button>
          )}
        </div>
      </header>

      <div className="app-body">
        <aside
          id="app-sidebar"
          className={cn('app-sidebar', drawerOpen && 'is-open')}
          aria-label="Workspace navigation"
        >
          <WorkspaceSidebar onNavigate={() => setDrawerOpen(false)} />
        </aside>
        {drawerOpen ? (
          <button
            type="button"
            className="sidebar-backdrop"
            aria-label="Close navigation"
            onClick={() => setDrawerOpen(false)}
          />
        ) : null}
        <main id="app-main" className="app-main" ref={mainRef} tabIndex={-1}>
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      <StatusBar />
    </div>
  );
}
