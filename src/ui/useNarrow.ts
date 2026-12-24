import { useSyncExternalStore } from 'react';

/** Keep in step with the narrow layout in styles.css. */
const NARROW = '(max-width: 60rem)';

function subscribe(changed: () => void) {
  const query = window.matchMedia(NARROW);
  query.addEventListener('change', changed);
  return () => query.removeEventListener('change', changed);
}

/** True on phones and in small windows, where the car stays on top and the rest is in tabs. */
export const useNarrow = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(NARROW).matches);
