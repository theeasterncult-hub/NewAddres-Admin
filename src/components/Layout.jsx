import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { Avatar, Button, IconButton } from './ui';
import { useSession } from '../lib/session';
import { BRANCHES, PLAY_URL, POPULAR_LOCALITIES, SUPPORT_EMAIL, SUPPORT_PHONES } from '../lib/config';
import { href, navigate } from '../lib/router';
import { displayName, phoneText } from '../lib/format';
import { IS_PREVIEW } from '../lib/supabase';

export function Logo() {
  return (
    <a href="#/" className="logo" aria-label="DC home">
      <span className="brand-mark">DC</span>
      <span>
        <b>DC</b>
        <small>Zero Brokerage · Chennai</small>
      </span>
    </a>
  );
}

function AccountMenu() {
  const { user, profile, signOut, counts } = useSession();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  const named = displayName(profile) !== 'No name yet';
  const name = named ? displayName(profile) : 'My account';
  const item = (to, icon, label, extra) => (
    <a href={`#${to}`} onClick={() => setOpen(false)}>
      <Icon name={icon} />
      {label}
      {extra ? <span className="unread-dot" style={{ marginLeft: 'auto' }}>{extra}</span> : null}
    </a>
  );
  return (
    <div className="menu-wrap" ref={ref}>
      <button type="button" className="btn btn-ghost" style={{ paddingLeft: 6 }} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Avatar name={named ? name : ''} seed={user?.id} size="sm" />
        <span className="hide-m" style={{ maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</span>
        <Icon name="down" size="sm" />
      </button>
      {open ? (
        <div className="dropdown">
          <div className="head">
            <div className="semibold">{name}</div>
            <div className="tiny muted">{phoneText(user?.phone)}</div>
          </div>
          {item('/my-listings', 'home', 'My listings')}
          {item('/shortlist', 'heart', 'Shortlisted')}
          {item('/chats', 'message', 'Chats', counts.chats || null)}
          {item('/visits', 'calendar', 'Visits')}
          {item('/alerts', 'bell', 'Property alerts')}
          {item('/notifications', 'info', 'Notifications', counts.notifications || null)}
          {item('/services', 'tool', 'Home services')}
          {item('/account', 'user', 'Profile & settings')}
          <button
            type="button"
            onClick={async () => {
              setOpen(false);
              await signOut();
              navigate('/');
            }}
          >
            <Icon name="logout" /> Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function SiteHeader({ path, query }) {
  const { user, requireAuth, counts } = useSession();
  const c = query.get('c');
  const a = query.get('a');
  return (
    <header className="site-header">
      {IS_PREVIEW ? <div className="preview-banner" ref={() => document.body.classList.add('is-preview')}>Preview with sample listings. On your live website, DC shows real listings and real OTP login.</div> : null}
      <div className="container">
        <Logo />
        <nav className="site-nav" aria-label="Browse">
          {BRANCHES.map((b) => (
            <a key={b.key} href={href('/search', { c: b.c, a: b.a })} className={path === '/search' && c === b.c && a === b.a ? 'on' : ''}>
              {b.label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          {user ? (
            <>
              <a href="#/chats" className="btn btn-ghost icon-btn icon-count hide-m" title="Chats" aria-label="Chats">
                <Icon name="message" />
                {counts.chats ? <span className="dot-count">{counts.chats}</span> : null}
              </a>
              <a href="#/notifications" className="btn btn-ghost icon-btn icon-count" title="Notifications" aria-label="Notifications">
                <Icon name="bell" />
                {counts.notifications ? <span className="dot-count">{counts.notifications}</span> : null}
              </a>
            </>
          ) : null}
          <Button variant="primary" size="sm" icon="plus" className="hide-m" onClick={() => navigate('/post')}>
            Post Free Property Ad
          </Button>
          {user ? (
            <AccountMenu />
          ) : (
            <Button variant="outline" size="sm" icon="login" onClick={() => requireAuth('Sign in or sign up with your mobile number')}>
              Sign in
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}

export function MobileNav({ path }) {
  const { counts, user } = useSession();
  const on = (p) => (p === '/' ? path === '/' : path.startsWith(p));
  return (
    <nav className="mobile-nav" aria-label="Main">
      <a href="#/" className={on('/') ? 'on' : ''}>
        <Icon name="home" /> Home
      </a>
      <a href={href('/search', { c: 'Residential', a: 'Rent' })} className={on('/search') ? 'on' : ''}>
        <Icon name="search" /> Search
      </a>
      <a href="#/post" className="post">
        <Icon name="plus" /> Post FREE
      </a>
      <a href="#/chats" className={on('/chats') ? 'on' : ''}>
        <Icon name="message" /> Chats
        {counts.chats ? <span className="dot-count">{counts.chats}</span> : null}
      </a>
      <a href={user ? '#/account' : '#/account'} className={on('/account') || on('/my-listings') || on('/shortlist') ? 'on' : ''}>
        <Icon name="user" /> Account
      </a>
    </nav>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="row" style={{ marginBottom: 12 }}>
              <span className="brand-mark">DC</span>
              <b style={{ color: '#fff', fontSize: 18 }}>DC</b>
            </div>
            <p style={{ maxWidth: 340 }}>
              Chennai’s zero-brokerage property platform. Owners and seekers connect directly — no brokers, no brokerage, no middlemen.
            </p>
            <p style={{ marginTop: 12 }}>
              {SUPPORT_EMAIL}
              <br />
              {SUPPORT_PHONES.join(' · ')}
            </p>
          </div>
          <div>
            <h4>Find property</h4>
            {BRANCHES.map((b) => (
              <a key={b.key} href={href('/search', { c: b.c, a: b.a })}>
                {b.label} in Chennai
              </a>
            ))}
          </div>
          <div>
            <h4>Popular localities</h4>
            {POPULAR_LOCALITIES.slice(0, 8).map((l) => (
              <a key={l} href={href('/search', { c: 'Residential', a: 'Rent', loc: l })}>
                Rent in {l}
              </a>
            ))}
          </div>
          <div>
            <h4>DC</h4>
            <a href="#/post">Post free property ad</a>
            <a href="#/services">Home services</a>
            <a href="#/tools">EMI & area calculators</a>
            <a href="#/help">Help & support</a>
            <a href="#/about">About DC</a>
            <a href="#/terms">Terms & conditions</a>
            <a href="#/privacy">Privacy policy</a>
            {PLAY_URL ? <a href={PLAY_URL} target="_blank" rel="noreferrer">Get the Android app</a> : null}
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} DC. All rights reserved.</span>
          <span>Zero brokerage · Chennai only</span>
        </div>
      </div>
    </footer>
  );
}

export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 900);
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  if (!show) return null;
  return (
    <IconButton
      icon="up"
      title="Back to top"
      variant="dark"
      className="hide-sm"
      style={{ position: 'fixed', right: 20, bottom: 24, zIndex: 30, borderRadius: '50%' }}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
    />
  );
}
