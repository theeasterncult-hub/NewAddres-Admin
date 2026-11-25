import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { avatarColor, displayName, initials, phoneText } from '../lib/format';

export function Button({ variant = 'outline', size, icon, loading = false, block = false, className = '', children, type = 'button', ...rest }) {
  const cls = ['btn', `btn-${variant}`, size && `btn-${size}`, block && 'btn-block', className].filter(Boolean).join(' ');
  return (
    <button {...rest} type={type} className={cls} disabled={loading || rest.disabled}>
      {loading ? <span className="spinner" /> : icon ? <Icon name={icon} size={size === 'sm' ? 'sm' : undefined} /> : null}
      {children}
    </button>
  );
}

export function IconButton({ icon, title, variant = 'ghost', className = '', ...rest }) {
  return (
    <button type="button" title={title} aria-label={title} className={`btn btn-${variant} icon-btn ${className}`} {...rest}>
      <Icon name={icon} />
    </button>
  );
}

export function Field({ label, required, hint, error, children, className = '' }) {
  return (
    <div className={`field ${className}`}>
      {label ? (
        <span className="field-label">
          {label}
          {required ? <span className="req"> *</span> : null}
        </span>
      ) : null}
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  );
}

export function Input({ invalid, className = '', ...rest }) {
  return <input className={`input ${invalid ? 'invalid' : ''} ${className}`} {...rest} />;
}

export function Textarea({ invalid, className = '', ...rest }) {
  return <textarea className={`textarea ${invalid ? 'invalid' : ''} ${className}`} {...rest} />;
}

export function Select({ value, onChange, options, invalid, placeholder, className = '', ...rest }) {
  return (
    <select className={`select ${invalid ? 'invalid' : ''} ${className}`} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest}>
      {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
      {options.map((o) => {
        const opt = typeof o === 'string' ? { value: o, label: o } : o;
        return (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        );
      })}
    </select>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search', ...rest }) {
  return (
    <div className="search">
      <Icon name="search" size="sm" />
      <input className="input" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} {...rest} />
    </div>
  );
}

export function PhoneInput({ value, onChange, invalid, ...rest }) {
  return (
    <div className="input-group">
      <span className="input-prefix">+91</span>
      <input
        className={`input ${invalid ? 'invalid' : ''}`}
        inputMode="numeric"
        autoComplete="tel-national"
        maxLength={14}
        placeholder="98765 43210"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d ]/g, ''))}
        {...rest}
      />
    </div>
  );
}

export function Checkbox({ checked, onChange, children, disabled }) {
  return (
    <label className="check">
      <input type="checkbox" checked={Boolean(checked)} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}

export function Switch({ checked, onChange, label }) {
  return (
    <label className="switch" title={label}>
      <input type="checkbox" checked={Boolean(checked)} onChange={(e) => onChange(e.target.checked)} aria-label={label} />
      <span />
    </label>
  );
}

export function Badge({ tone = '', dot = false, children, title }) {
  return (
    <span className={`badge ${tone}`} title={title}>
      {dot ? <i className="dot" /> : null}
      {children}
    </span>
  );
}

export function Card({ title, subtitle, actions, children, pad = true, className = '', id }) {
  return (
    <section className={`card ${className}`} id={id}>
      {title || actions ? (
        <div className="card-head">
          <div>
            {title ? <h3>{title}</h3> : null}
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          {actions ? <div className="row wrap">{actions}</div> : null}
        </div>
      ) : null}
      {pad ? <div className="card-body">{children}</div> : children}
    </section>
  );
}

export function Pills({ options, value, onChange, size }) {
  return (
    <div className="pills" role="radiogroup">
      {options.map((o) => {
        const opt = typeof o === 'string' ? { value: o, label: o } : o;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={value === opt.value}
            className={`pill ${size || ''} ${value === opt.value ? 'on' : ''}`}
            onClick={() => onChange(opt.value)}
          >
            {opt.icon ? <Icon name={opt.icon} size="sm" /> : null}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function Chips({ options, value, onChange }) {
  const set = new Set(value);
  return (
    <div className="chips">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          className={`chip ${set.has(o) ? 'on' : ''}`}
          aria-pressed={set.has(o)}
          onClick={() => onChange(set.has(o) ? value.filter((v) => v !== o) : [...value, o])}
        >
          {set.has(o) ? <Icon name="check" size="sm" /> : null}
          {o}
        </button>
      ))}
    </div>
  );
}

export function Tabs({ items, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {items.map((t) => (
        <button key={t.value} type="button" role="tab" aria-selected={value === t.value} className={`tab ${value === t.value ? 'active' : ''}`} onClick={() => onChange(t.value)}>
          {t.label}
          {t.count !== undefined && t.count !== null ? <span className="tab-count">{t.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Avatar({ name, seed, size }) {
  return (
    <span className={`avatar ${size || ''}`} style={{ background: avatarColor(seed || name) }}>
      {name ? initials(name) : <Icon name="user" size="sm" />}
    </span>
  );
}

export function Person({ person, onClick, sub }) {
  if (!person) return <span className="muted">—</span>;
  return (
    <div className={`row ${onClick ? 'link-row' : ''}`} onClick={onClick} style={{ cursor: onClick ? 'pointer' : undefined, minWidth: 0 }}>
      <Avatar name={displayName(person)} seed={person.id} size="sm" />
      <div style={{ minWidth: 0 }}>
        <div className="semibold ellipsis">{displayName(person)}</div>
        <div className="tiny muted">{sub ?? phoneText(person.phone)}</div>
      </div>
    </div>
  );
}

export function Stat({ icon, tone = 'brand', label, value, sub, subTone, onClick }) {
  return (
    <div className="card stat" onClick={onClick} style={{ cursor: onClick ? 'pointer' : undefined }}>
      <div className={`stat-icon tone-${tone}`}>
        <Icon name={icon} />
      </div>
      <div style={{ minWidth: 0 }}>
        <div className="stat-value">{value ?? '—'}</div>
        <div className="stat-label">{label}</div>
        {sub ? <div className="stat-sub" style={{ color: subTone || 'var(--success)' }}>{sub}</div> : null}
      </div>
    </div>
  );
}

export function Empty({ icon = 'layers', title, text, action }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name={icon} size="lg" />
      </div>
      <h3>{title}</h3>
      {text ? <p>{text}</p> : null}
      {action || null}
    </div>
  );
}

export function Loader({ label }) {
  return (
    <div className="center-load">
      <div className="stack sm" style={{ alignItems: 'center' }}>
        <span className="spinner dark" />
        {label ? <span className="muted small">{label}</span> : null}
      </div>
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="error-box">
      <Icon name="alert" />
      <div className="stack sm" style={{ flex: 1 }}>
        <div className="semibold">{error?.message || 'Something went wrong.'}</div>
        {onRetry ? (
          <div>
            <Button size="sm" icon="refresh" onClick={onRetry}>
              Try again
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function Pagination({ total, limit, offset, onChange }) {
  if (!total || total <= limit) return null;
  const page = Math.floor(offset / limit) + 1;
  const pages = Math.ceil(total / limit);
  return (
    <div className="pager">
      <span>
        {offset + 1}–{Math.min(offset + limit, total)} of {total}
      </span>
      <div className="row">
        <Button size="sm" icon="left" disabled={page <= 1} onClick={() => onChange(offset - limit)}>
          Prev
        </Button>
        <span className="small">
          Page {page} / {pages}
        </span>
        <Button size="sm" disabled={page >= pages} onClick={() => onChange(offset + limit)}>
          Next
          <Icon name="right" size="sm" />
        </Button>
      </div>
    </div>
  );
}

export function Modal({ open, title, onClose, children, footer, wide = false }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}>
        <div className="modal-head">
          <h3>{title}</h3>
          <IconButton icon="x" title="Close" onClick={onClose} />
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
}

export function CopyButton({ text, label = 'Copy' }) {
  const toast = useToast();
  return (
    <IconButton
      icon="copy"
      title={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          toast.success('Copied');
        } catch {
          toast.error('Could not copy');
        }
      }}
    />
  );
}

// ── Toasts ───────────────────────────────────────────────────────────────────
const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((kind, message) => {
    const id = Math.random().toString(36).slice(2);
    setItems((list) => [...list.slice(-3), { id, kind, message }]);
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), kind === 'error' ? 6500 : 3500);
  }, []);
  const api = useRef(null);
  if (!api.current) {
    api.current = {
      success: (m) => push('success', m),
      error: (m) => push('error', typeof m === 'string' ? m : m?.message || 'Something went wrong'),
      info: (m) => push('info', m),
    };
  }
  return (
    <ToastContext.Provider value={api.current}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            <Icon name={t.kind === 'error' ? 'alert' : t.kind === 'success' ? 'checkCircle' : 'info'} />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
export const useToast = () => useContext(ToastContext);

// ── Confirm / prompt dialogs ─────────────────────────────────────────────────
const DialogContext = createContext(null);

/**
 * confirm({ title, message, confirmText, danger, input: { label, placeholder, required, multiline },
 *           choices: [{ value, label }], typeToConfirm })
 * -> false when cancelled; true, or { value, choice } when an input/choices were asked.
 */
export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const [value, setValue] = useState('');
  const [choice, setChoice] = useState('');
  const [typed, setTyped] = useState('');
  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        setValue(options.input?.initial || '');
        setChoice(options.choices?.[0]?.value || '');
        setTyped('');
        setDialog({ ...options, resolve });
      }),
    [],
  );
  const close = (result) => {
    dialog?.resolve(result);
    setDialog(null);
  };
  const needsValue = dialog?.input?.required && !value.trim();
  const needsTyping = dialog?.typeToConfirm && typed.trim() !== dialog.typeToConfirm;
  const submit = () => {
    if (needsValue || needsTyping) return;
    close(dialog.input || dialog.choices ? { value: value.trim(), choice } : true);
  };
  return (
    <DialogContext.Provider value={confirm}>
      {children}
      <Modal
        open={Boolean(dialog)}
        title={dialog?.title}
        onClose={() => close(false)}
        footer={
          <>
            <Button onClick={() => close(false)}>{dialog?.cancelText || 'Cancel'}</Button>
            <Button variant={dialog?.danger ? 'danger-solid' : 'primary'} disabled={needsValue || needsTyping} onClick={submit}>
              {dialog?.confirmText || 'Confirm'}
            </Button>
          </>
        }
      >
        <div className="stack">
          {dialog?.message ? <div className="muted pre">{dialog.message}</div> : null}
          {dialog?.choices ? <Pills options={dialog.choices} value={choice} onChange={setChoice} /> : null}
          {dialog?.input ? (
            <Field label={dialog.input.label} required={dialog.input.required} hint={dialog.input.hint}>
              {dialog.input.multiline ? (
                <Textarea autoFocus value={value} placeholder={dialog.input.placeholder} onChange={(e) => setValue(e.target.value)} maxLength={300} />
              ) : (
                <Input
                  autoFocus
                  value={value}
                  placeholder={dialog.input.placeholder}
                  onChange={(e) => setValue(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && submit()}
                  maxLength={300}
                />
              )}
            </Field>
          ) : null}
          {dialog?.typeToConfirm ? (
            <Field label={`Type ${dialog.typeToConfirm} to confirm`}>
              <Input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus={!dialog.input} />
            </Field>
          ) : null}
        </div>
      </Modal>
    </DialogContext.Provider>
  );
}
export const useConfirm = () => useContext(DialogContext);
