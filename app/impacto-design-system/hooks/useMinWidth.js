import { useEffect, useState } from 'react';
import breakpoints from 'style-dictionary-dlite-tokens/web/breakpoints.json';

/**
 * Whether the window is at least one of dlite's breakpoints wide, kept up to
 * date as it is resized. For the few layout choices CSS can't make alone, such
 * as a side panel that becomes a dialog on a phone; everything else is CSS
 * (@custom-media --tk-dlite-bp-*, or a container query).
 *
 * Reports wide until the first effect runs, so the server render and the
 * desktop first paint match.
 *
 * @param {'sm'|'md'|'lg'|'xl'} breakpoint
 * @returns {boolean}
 */
export default function useMinWidth(breakpoint) {
  const [wide, setWide] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia(`(min-width: ${breakpoints[breakpoint]}px)`);
    setWide(query.matches);
    const onChange = (event) => setWide(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [breakpoint]);

  return wide;
}
