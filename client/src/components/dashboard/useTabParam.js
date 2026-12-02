import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Opens the dashboard tab named in `?tab=` (e.g. links from notification emails).
 * `aliases` maps old/alternate names to real tab ids, e.g. { sessions: 'tutoring' }.
 * Unknown tab names are ignored.
 */
export default function useTabParam(validIds, setActiveTab, aliases = {}) {
  const [searchParams] = useSearchParams();
  const requested = searchParams.get('tab');
  const key = validIds.join('|');

  useEffect(() => {
    if (!requested) return;
    const id = aliases[requested] || requested;
    if (validIds.includes(id)) setActiveTab(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requested, key]);
}
