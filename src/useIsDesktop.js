import { useSyncExternalStore } from 'react';

const QUERY = '(min-width: 1024px)'; // same as Tailwind's `lg`

function subscribe(onChange) {
  const media = window.matchMedia?.(QUERY);
  media?.addEventListener('change', onChange);
  return () => media?.removeEventListener('change', onChange);
}

// True when there is room for two panels. Defaults to true if it cannot tell.
export function useIsDesktop() {
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(QUERY).matches ?? true);
}
