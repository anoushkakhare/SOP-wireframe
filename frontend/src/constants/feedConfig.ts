export interface FeedTarget {
  section: 'review';
  tab: 'master' | 'transactional';
  sub?: 'product' | 'customer';
}

export const FEED_TARGETS: Record<string, FeedTarget> = {
  'product-master': { section: 'review', tab: 'master', sub: 'product' },
  'customer-master': { section: 'review', tab: 'master', sub: 'customer' },
  'price-master': { section: 'review', tab: 'master', sub: 'product' },
  'actuals': { section: 'review', tab: 'transactional' },
  'statistical-forecast': { section: 'review', tab: 'transactional' },
};

const FEED_DISPLAY_NAMES: Record<string, string> = {
  'price-master': 'Units of Measure',
};

export function getFeedDisplayName(feed: { id?: string; name: string }): string {
  if (feed.id && FEED_DISPLAY_NAMES[feed.id]) {
    return FEED_DISPLAY_NAMES[feed.id];
  }
  if (feed.name.trim().toLowerCase() === 'price master') {
    return 'Units of Measure';
  }
  return feed.name;
}

export const OPEN_FEED_EVENT = 'sop-open-feed';

export function openFeed(feedId: string, navigate: (to: string) => void): void {
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/data-review')) {
    window.dispatchEvent(new CustomEvent(OPEN_FEED_EVENT, { detail: feedId }));
    return;
  }
  navigate(`/data-review?feed=${encodeURIComponent(feedId)}#review`);
}
