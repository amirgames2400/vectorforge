import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { Brand } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { AccountMenu } from '@/components/account/AccountMenu';
import { buttonClass } from '@/components/common/Button';
import { TOOLS } from '@/content/tools';

const NAV_LINKS = [
  { to: '/tools', label: 'Tools', match: (path: string) => path.startsWith('/tools') },
  { to: '/pricing', label: 'Pricing', match: (path: string) => path.startsWith('/pricing') },
  { to: '/docs', label: 'Docs', match: (path: string) => path.startsWith('/docs') },
  { to: '/about', label: 'About', match: (path: string) => path.startsWith('/about') },
  { to: '/contact', label: 'Contact', match: (path: string) => path.startsWith('/contact') },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open]);

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Brand />
        <nav className="site-nav" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="site-nav__link"
              aria-current={link.match(location.pathname) ? 'page' : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="site-header__actions">
          <ThemeToggle />
          <AccountMenu compact />
          <Link to="/app" className={buttonClass({ variant: 'primary', size: 'sm' }, 'site-header__cta')}>
            <span className="label-full">Open workspace</span>
            <span className="label-short">Open app</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="btn btn--ghost btn--icon site-mobile-toggle"
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={open}
            aria-controls="site-mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open ? (
        <nav id="site-mobile-nav" className="site-mobile-nav" aria-label="Mobile">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="site-mobile-nav__link"
              aria-current={link.match(location.pathname) ? 'page' : undefined}
            >
              <span>{link.label}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ))}
          <span className="site-mobile-nav__label">Workspace tools</span>
          <div className="site-mobile-nav__tools">
            {TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link key={tool.id} to={tool.publicPath} className="site-mobile-nav__tool">
                  <Icon size={16} aria-hidden="true" />
                  <span>{tool.name}</span>
                </Link>
              );
            })}
          </div>
          <Link
            to="/app"
            className={buttonClass({ variant: 'primary', block: true }, 'site-mobile-nav__cta')}
          >
            Open workspace
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </nav>
      ) : null}
    </header>
  );
}

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Brand />
            <p className="footer-tagline">
              Make SVG work better. A local-first toolkit to optimize, preview, edit, convert, and
              inspect SVG files — right in your browser.
            </p>
          </div>
          <div>
            <h2 className="footer-col__title">Tools</h2>
            <ul className="footer-links">
              {TOOLS.map((tool) => (
                <li key={tool.id}>
                  <Link to={tool.publicPath}>{tool.name}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="footer-col__title">Product</h2>
            <ul className="footer-links">
              <li>
                <Link to="/pricing">Pricing</Link>
              </li>
              <li>
                <Link to="/app">Workspace</Link>
              </li>
              <li>
                <Link to="/docs">Documentation</Link>
              </li>
              <li>
                <Link to="/about">About</Link>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="footer-col__title">Company</h2>
            <ul className="footer-links">
              <li>
                <Link to="/contact">Contact</Link>
              </li>
              <li>
                <Link to="/pricing#support">Support the project</Link>
              </li>
              <li>
                <Link to="/privacy">Privacy policy</Link>
              </li>
              <li>
                <Link to="/terms">Terms of use</Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {year} VectorForge. Built for people who work with vectors.</span>
          <span className="footer-bottom__status">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
            </svg>
            Files are processed locally in your browser
          </span>
        </div>
      </div>
    </footer>
  );
}
