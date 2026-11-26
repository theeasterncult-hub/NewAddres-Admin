import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon';
import { LOCALITIES } from '../lib/listingForm';
import { placesEnabled, placeSuggestions, placeDetails } from '../lib/places';

/**
 * Chennai location search with Google Places Autocomplete (Places API New).
 * Falls back to the built-in locality list when the Places key is not set or a
 * request fails, so the field always works. Free text is allowed.
 *
 * onPick(locality, place?) — `place` is { name, address, lat, lng } for a
 * Google selection, otherwise undefined.
 */
export default function LocalityInput({ value, onChange, onPick, placeholder = 'Search locality, e.g. Velachery', big = false, autoFocus }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [results, setResults] = useState(null); // Google suggestions or null
  const [status, setStatus] = useState('idle'); // idle | loading | error
  const box = useRef(null);
  const reqId = useRef(0);

  // Built-in Chennai list — used as fallback and while Google is loading.
  const staticItems = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return LOCALITIES.slice(0, 8);
    const starts = [];
    const has = [];
    for (const l of LOCALITIES) {
      const low = l.toLowerCase();
      if (low.startsWith(q)) starts.push(l);
      else if (low.includes(q)) has.push(l);
    }
    return [...starts, ...has].slice(0, 10);
  }, [value]);

  // Debounced Google Places lookup.
  useEffect(() => {
    if (!placesEnabled) return undefined;
    const q = value.trim();
    if (q.length < 2) {
      setResults(null);
      setStatus('idle');
      return undefined;
    }
    const id = ++reqId.current;
    setStatus('loading');
    const timer = setTimeout(async () => {
      try {
        const res = await placeSuggestions(q);
        if (id !== reqId.current) return;
        setResults(res);
        setStatus('idle');
      } catch {
        if (id !== reqId.current) return;
        setResults(null);
        setStatus('error');
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [value]);

  const useGoogle = placesEnabled && Array.isArray(results) && results.length > 0;
  const items = useGoogle
    ? results.map((r) => ({ key: r.placeId, primary: r.primary, secondary: r.secondary, g: r }))
    : staticItems.map((l) => ({ key: l, primary: l, secondary: 'Chennai' }));
  const exact = items.some((it) => it.primary.toLowerCase() === value.trim().toLowerCase());

  const choose = async (it) => {
    onChange(it.primary);
    setOpen(false);
    if (it.g) {
      try {
        const d = await placeDetails(it.g);
        onChange(d.name || it.primary);
        onPick?.(d.name || it.primary, d);
      } catch {
        onPick?.(it.primary);
      }
    } else {
      onPick?.(it.primary);
    }
  };
  const chooseText = (text) => {
    onChange(text);
    setOpen(false);
    onPick?.(text);
  };

  const showNote = placesEnabled && value.trim().length >= 2 && status !== 'idle' && !items.length;

  return (
    <div className="ac" ref={box} onBlur={(e) => !box.current?.contains(e.relatedTarget) && setOpen(false)}>
      <Icon name="pin" />
      <input
        className={`input ${big ? 'search-input' : ''}`}
        style={big ? undefined : { paddingLeft: 40 }}
        value={value}
        placeholder={placeholder}
        autoFocus={autoFocus}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (!open || !items.length) {
            if (e.key === 'Enter') onPick?.(value);
            return;
          }
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, items.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === 'Enter') {
            e.preventDefault();
            choose(items[active]);
          } else if (e.key === 'Escape') setOpen(false);
        }}
        aria-autocomplete="list"
      />
      {open && (items.length || value.trim() || showNote) ? (
        <div className="ac-list" role="listbox">
          {items.map((it, i) => (
            <button key={it.key} type="button" className={i === active ? 'on' : ''} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(it)}>
              <Icon name="pin" size="sm" />
              <span className="ac-text">
                <span className="ac-main">{it.primary}</span>
                {it.secondary ? <span className="ac-sub">{it.secondary}</span> : null}
              </span>
            </button>
          ))}
          {status === 'loading' && !items.length ? <div className="ac-note">Searching…</div> : null}
          {status === 'error' && !items.length ? <div className="ac-note">Couldn’t load suggestions — type your area and press Enter.</div> : null}
          {value.trim() && !exact ? (
            <button type="button" className="ac-custom" onMouseDown={(e) => e.preventDefault()} onClick={() => chooseText(value.trim())}>
              <Icon name="search" size="sm" />
              Search “{value.trim()}”
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
