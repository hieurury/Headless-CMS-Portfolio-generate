import type { MouseEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { usePortfolioStore } from '../../features/portfolios/portfolioStore';

// A leading slash is relative to the current portfolio, including in editor preview.
export function useBlockLink() {
  const { username, portfolioSlug, portfolioId } = useParams();
  const previewSlug = usePortfolioStore(({ current }) =>
    portfolioId && current?._id === portfolioId ? current.slug : undefined,
  );
  const slug = portfolioSlug ?? previewSlug;
  const navigate = useNavigate();

  return (value: string, external = false) => {
    const raw = typeof value === 'string' ? value.trim() : '';
    const section = raw.startsWith('#');
    const page = /^\/(?![\\/])/.test(raw);
    const web = /^(?:https?:)?\/\/[^/\s\\]/i.test(raw);
    const contact = /^(?:mailto|tel):\S/i.test(raw);
    // Opening a live page from preview must not discard the unsaved editor session.
    const newTab = web || (page && (external || Boolean(portfolioId)));
    let href: string | undefined;
    if (page && username && slug) {
      href = '/' + encodeURIComponent(username) + '/' + encodeURIComponent(slug) + (raw === '/' ? '' : raw);
    } else if (section || web || contact) {
      href = raw;
    }

    function onClick(event: MouseEvent<HTMLAnchorElement>) {
      if (
        !href ||
        event.defaultPrevented ||
        newTab ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey
      )
        return;
      if (section) {
        event.preventDefault();
        document.getElementById(raw.slice(1))?.scrollIntoView({ behavior: 'smooth' });
      } else if (page) {
        event.preventDefault();
        navigate(href);
      }
    }

    return {
      href,
      onClick,
      target: newTab ? '_blank' : undefined,
      rel: newTab ? 'noopener noreferrer' : undefined,
    };
  };
}
