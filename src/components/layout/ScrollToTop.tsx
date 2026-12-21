import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Reset scroll when navigating between pages, or scroll to a #hash target. */
export function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      let attempts = 0;
      let timer = window.setTimeout(function scrollToHash() {
        const target = document.getElementById(id);
        if (target) {
          target.scrollIntoView?.({ block: 'start' });
          return;
        }
        if (attempts < 10) {
          attempts += 1;
          timer = window.setTimeout(scrollToHash, 60);
        }
      }, 20);
      return () => window.clearTimeout(timer);
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}
