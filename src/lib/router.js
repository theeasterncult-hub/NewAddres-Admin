import { useEffect, useState } from 'react';

// Hash routing (#/owners/123) works on any static host without server rewrites.
const read = () => (window.location.hash.replace(/^#/, '') || '/').split('?')[0];

export function useHashPath() {
  const [path, setPath] = useState(read);
  useEffect(() => {
    const onChange = () => {
      setPath(read());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return path;
}

export function navigate(path) {
  if (read() !== path) window.location.hash = path;
}

/** match('/owners/:id', '/owners/42') -> { id: '42' } | null */
export function match(pattern, path) {
  const a = pattern.split('/').filter(Boolean);
  const b = path.split('/').filter(Boolean);
  if (a.length !== b.length) return null;
  const params = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}
