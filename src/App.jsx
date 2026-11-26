import { useCallback, useEffect, useState } from 'react';
import Icon from './components/Icon';
import { Avatar, Button, ErrorState, IconButton, Loader } from './components/ui';
import { api } from './lib/api';
import { configured, supabase } from './lib/supabase';
import { match, navigate, useHashPath } from './lib/router';
import { ROLE_LABEL, displayName } from './lib/format';
import { AdminContext } from './lib/admin';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Posting from './pages/Posting';
import { OwnerHome, OwnerPage, OwnerListingEditor } from './pages/Owners';
import Listings, { ListingDetail } from './pages/Listings';
import Users, { UserDetail } from './pages/Users';
import Reports from './pages/Reports';
import Support from './pages/Support';
import Services from './pages/Services';
import Leads from './pages/Leads';
import Broadcast from './pages/Broadcast';
import Team from './pages/Team';
import Activity from './pages/Activity';

const RANK = { agent: 1, admin: 2, super_admin: 3 };

// [pattern, component, title, minimum role]
const ROUTES = [
  ['/', Dashboard, 'Dashboard', 'agent'],
  ['/owners', OwnerHome, 'Post for owner', 'agent'],
  ['/owners/:id', OwnerPage, 'Owner', 'agent'],
  ['/owners/:id/new', OwnerListingEditor, 'New listing', 'agent'],
  ['/owners/:id/edit/:pid', OwnerListingEditor, 'Edit listing', 'agent'],
  ['/posting', Posting, 'Admin posting', 'agent'],
  ['/listings', Listings, 'All listings', 'admin'],
  ['/listings/:id', ListingDetail, 'Listing', 'admin'],
  ['/users', Users, 'Users', 'admin'],
  ['/users/:id', UserDetail, 'User', 'admin'],
  ['/reports', Reports, 'Reports', 'admin'],
  ['/support', Support, 'Support', 'admin'],
  ['/services', Services, 'Service requests', 'admin'],
  ['/leads', Leads, 'Leads', 'admin'],
  ['/broadcast', Broadcast, 'Broadcast', 'admin'],
  ['/team', Team, 'Admin team', 'admin'],
  ['/activity', Activity, 'Activity log', 'admin'],
];

const NAV = [
  { group: 'Overview', items: [{ path: '/', label: 'Dashboard', icon: 'grid', min: 'agent' }] },
  {
    group: 'Owners',
    items: [
      { path: '/owners', label: 'Post for owner', icon: 'plusCircle', min: 'agent', highlight: true },
      { path: '/posting', label: 'Admin posting', icon: 'activity', min: 'agent' },
    ],
  },
  {
    group: 'Marketplace',
    items: [
      { path: '/listings', label: 'All listings', icon: 'home', min: 'admin' },
      { path: '/users', label: 'Users', icon: 'users', min: 'admin' },
      { path: '/leads', label: 'Leads', icon: 'trend', min: 'admin' },
    ],
  },
  {
    group: 'Trust & support',
    items: [
      { path: '/reports', label: 'Reports', icon: 'flag', min: 'admin', count: 'open_reports' },
      { path: '/support', label: 'Support tickets', icon: 'support', min: 'admin', count: 'open_tickets' },
      { path: '/services', label: 'Service requests', icon: 'tool', min: 'admin', count: 'pending_services' },
    ],
  },
  {
    group: 'Team',
    items: [
      { path: '/broadcast', label: 'Broadcast', icon: 'bell', min: 'admin' },
      { path: '/team', label: 'Admin team', icon: 'shield', min: 'admin' },
      { path: '/activity', label: 'Activity log', icon: 'activity', min: 'admin' },
    ],
  },
];

function SetupScreen() {
  return (
    <div className="full-center">
      <div className="card card-pad" style={{ maxWidth: 520 }}>
        <div className="row" style={{ marginBottom: 12 }}>
          <span className="brand-mark">Never Commission</span>
          <h2>Connect the admin panel</h2>
        </div>
        <p className="muted">
          Create a <code>.env</code> file next to <code>package.json</code> with your Supabase URL and publishable key, then restart <code>npm run dev</code>.
        </p>
        <pre className="card mono" style={{ padding: 12, marginTop: 12, background: '#fafbfc' }}>
          VITE_SUPABASE_URL=https://xxxx.supabase.co{'\n'}VITE_SUPABASE_ANON_KEY=sb_publishable_…
        </pre>
      </div>
    </div>
  );
}

function NotAdmin({ onSignOut, error }) {
  return (
    <div className="full-center">
      <div className="card card-pad stack" style={{ maxWidth: 460, textAlign: 'center', alignItems: 'center' }}>
        <div className="empty-icon">
          <Icon name="lock" size="lg" />
        </div>
        <h2>{error ? 'Admin backend not ready' : 'No admin access'}</h2>
        <p className="muted">
          {error
            ? error.message
            : 'This mobile number is not on the Never Commission admin team. Ask a super admin to add you from Admin team, then sign in again.'}
        </p>
        <Button variant="dark" icon="logout" onClick={onSignOut}>
          Sign out
        </Button>
      </div>
    </div>
  );
}

function Shell({ me, onSignOut }) {
  const path = useHashPath();
  const [menu, setMenu] = useState(false);
  const [counts, setCounts] = useState({});
  const can = useCallback((min) => (RANK[me.role] || 0) >= (RANK[min] || 0), [me.role]);

  const refreshCounts = useCallback(async () => {
    try {
      setCounts(await api.dashboard());
    } catch {
      /* badges are optional */
    }
  }, []);
  useEffect(() => {
    refreshCounts();
    const t = setInterval(refreshCounts, 60000);
    return () => clearInterval(t);
  }, [refreshCounts]);
  useEffect(() => setMenu(false), [path]);

  let page = null;
  let title = 'Not found';
  for (const [pattern, Component, label, min] of ROUTES) {
    const params = match(pattern, path);
    if (params) {
      title = label;
      page = can(min) ? <Component params={params} /> : <ErrorState error={{ message: 'Your role cannot open this page.' }} />;
      break;
    }
  }
  if (!page) page = <ErrorState error={{ message: 'Page not found.' }} onRetry={() => navigate('/')} />;
  const active = (p) => (p === '/' ? path === '/' : path === p || path.startsWith(`${p}/`));

  return (
    <AdminContext.Provider value={{ me, can, counts, refreshCounts }}>
      <div className="shell">
        <div className={`scrim ${menu ? 'open' : ''}`} onClick={() => setMenu(false)} />
        <nav className={`sidebar ${menu ? 'open' : ''}`} aria-label="Main">
          <div className="brand">
            <span className="brand-mark">Never Commission</span>
            <div>
              <div className="brand-name">Never Commission Admin</div>
              <div className="brand-sub">Chennai · Zero brokerage</div>
            </div>
          </div>
          {NAV.map((g) => {
            const items = g.items.filter((i) => can(i.min));
            if (!items.length) return null;
            return (
              <div key={g.group}>
                <div className="nav-label">{g.group}</div>
                {items.map((i) => (
                  <a key={i.path} href={`#${i.path}`} className={`nav-item ${i.highlight ? 'highlight' : ''} ${active(i.path) && !i.highlight ? 'active' : ''}`}>
                    <Icon name={i.icon} />
                    {i.label}
                    {i.count && counts[i.count] > 0 ? <span className="nav-count">{counts[i.count]}</span> : null}
                  </a>
                ))}
              </div>
            );
          })}
          <div className="sidebar-foot">
            Signed in as {ROLE_LABEL[me.role]}.
            <br />
            Every action is recorded in the activity log.
          </div>
        </nav>
        <div className="main">
          <header className="topbar">
            <IconButton icon="menu" title="Menu" className="menu-btn" onClick={() => setMenu(true)} />
            <div className="topbar-title">{title}</div>
            <div className="topbar-right">
              <Button variant="primary" size="sm" icon="plus" onClick={() => navigate('/owners')} className="hide-sm">
                Post for owner
              </Button>
              <div className="me-chip">
                <Avatar name={displayName(me)} seed={me.user_id} size="sm" />
                <div className="me-text">
                  <div className="me-name">{displayName(me)}</div>
                  <div className="me-role">{ROLE_LABEL[me.role]}</div>
                </div>
              </div>
              <IconButton icon="logout" title="Sign out" onClick={onSignOut} />
            </div>
          </header>
          <main className="content">{page}</main>
        </div>
      </div>
    </AdminContext.Provider>
  );
}

export default function App() {
  const [session, setSession] = useState(undefined);
  const [me, setMe] = useState(undefined);
  const [meError, setMeError] = useState(null);

  useEffect(() => {
    if (!configured) return undefined;
    supabase.auth.getSession().then(({ data }) => setSession(data.session || null));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s || null));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user?.id;
  useEffect(() => {
    if (!userId) {
      setMe(undefined);
      setMeError(null);
      return;
    }
    let live = true;
    setMe(undefined);
    api
      .me()
      .then((m) => live && setMe(m || null))
      .catch((e) => {
        if (!live) return;
        setMeError(e);
        setMe(null);
      });
    return () => {
      live = false;
    };
  }, [userId]);

  const signOut = async () => {
    await supabase.auth.signOut();
    window.location.hash = '/';
  };

  if (!configured) return <SetupScreen />;
  if (session === undefined) return <Loader label="Loading Never Commission Admin…" />;
  if (!session) return <Login />;
  if (me === undefined) return <Loader label="Checking admin access…" />;
  if (!me) return <NotAdmin onSignOut={signOut} error={meError} />;
  return <Shell me={me} onSignOut={signOut} />;
}
