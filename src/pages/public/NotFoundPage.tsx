import { ArrowLeft, ArrowRight, Compass, Home as HomeIcon, LayoutGrid } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonClass } from '@/components/common/Button';
import { useSeo } from '@/hooks/useSeo';

export function NotFoundPage() {
  useSeo({
    title: 'Page not found — VectorForge',
    description: 'The page you were looking for does not exist.',
    rawTitle: true,
    noindex: true,
  });

  return (
    <section className="not-found">
      <div className="container container--narrow not-found__inner">
        <span className="not-found__code mono" aria-hidden="true">
          404
        </span>
        <div className="not-found__icon" aria-hidden="true">
          <Compass size={26} />
        </div>
        <h1 className="not-found__title">This path isn’t in the workspace</h1>
        <p className="not-found__text">
          The page may have moved, or the address may be mistyped. Try one of these instead — or open
          the workspace and get straight to your SVGs.
        </p>
        <div className="not-found__actions">
          <Link to="/app" className={buttonClass({ variant: 'primary', size: 'lg' })}>
            <LayoutGrid size={17} aria-hidden="true" />
            Open workspace
          </Link>
          <Link to="/" className={buttonClass({ variant: 'secondary', size: 'lg' })}>
            <HomeIcon size={17} aria-hidden="true" />
            Back home
          </Link>
        </div>
        <div className="not-found__links">
          <span>Popular destinations:</span>
          <Link to="/tools">
            All tools <ArrowRight size={13} aria-hidden="true" />
          </Link>
          <Link to="/pricing">
            Pricing <ArrowRight size={13} aria-hidden="true" />
          </Link>
          <Link to="/docs">
            Documentation <ArrowRight size={13} aria-hidden="true" />
          </Link>
          <Link to="/contact">
            Contact <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>
        <Link to="/tools" className="text-link">
          <ArrowLeft size={14} aria-hidden="true" />
          Browse the six SVG tools
        </Link>
      </div>
    </section>
  );
}
