import { useEffect, useState } from 'react';

export function useHash(): string {
  const [hash, setHash] = useState<string>(() => window.location.hash.slice(1));

  useEffect(() => {
    const onHash = () => setHash(window.location.hash.slice(1));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return hash;
}

export function navigateHash(next: string): void {
  const normalized = next.startsWith('#') ? next : `#${next}`;
  if (window.location.hash === normalized) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = normalized;
  }
}
