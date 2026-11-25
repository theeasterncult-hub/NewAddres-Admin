import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import SignInGate from '../components/SignInGate';
import { Avatar, Button, Card, Empty, ErrorState, Field, Input, Loader, useConfirm, useToast } from '../components/ui';
import * as api from '../lib/api';
import { useAsync } from '../lib/hooks';
import { useSession } from '../lib/session';
import { navigate } from '../lib/router';
import { dateText, displayName, phoneText, timeAgo } from '../lib/format';

const MENU = [
  ['/account', 'user', 'Profile'],
  ['/my-listings', 'home', 'My listings'],
  ['/shortlist', 'heart', 'Shortlisted'],
  ['/chats', 'message', 'Chats'],
  ['/visits', 'calendar', 'Visits'],
  ['/alerts', 'bell', 'Property alerts'],
  ['/notifications', 'info', 'Notifications'],
  ['/services', 'tool', 'Home services'],
  ['/help', 'help', 'Help & support'],
];

export function AccountMenu({ path }) {
  const { signOut } = useSession();
  return (
    <Card pad={false}>
      <div className="side-menu" style={{ padding: 8 }}>
        {MENU.map(([to, icon, label]) => (
          <a key={to} href={`#${to}`} className={path === to ? 'on' : ''}>
            <Icon name={icon} /> {label}
          </a>
        ))}
        <a
          href="#/"
          onClick={async (e) => {
            e.preventDefault();
            await signOut();
            navigate('/');
          }}
        >
          <Icon name="logout" /> Sign out
        </a>
      </div>
    </Card>
  );
}

function Profile() {
  const toast = useToast();
  const confirm = useConfirm();
  const { user, profile, refreshProfile } = useSession();
  const [name, setName] = useState(profile?.name || '');
  const [busy, setBusy] = useState(false);
  useEffect(() => setName(profile?.name || ''), [profile?.name]);
  const save = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return toast.error('Enter your name.');
    setBusy(true);
    try {
      await api.saveProfile(name);
      await refreshProfile();
      toast.success('Profile saved');
    } catch (err) {
      toast.error(api.friendly(err));
    } finally {
      setBusy(false);
    }
    return undefined;
  };
  const deletion = async () => {
    const ok = await confirm({
      title: 'Request account deletion?',
      message: 'We will delete your DC account, listings, photos, chats and saved items after verifying it’s you. This cannot be undone.',
      confirmText: 'Send request',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.requestAccountDeletion();
      toast.success('Request received. Our team will contact you to confirm.');
    } catch (err) {
      toast.error(api.friendly(err));
    }
  };
  return (
    <div className="stack">
      <Card>
        <div className="owner-head">
          <Avatar name={displayName(profile)} seed={user?.id} size="lg" />
          <div>
            <h2 style={{ fontSize: 20 }}>{displayName(profile)}</h2>
            <div className="muted small">{phoneText(user?.phone)} · Member since {dateText(profile?.created_at || user?.created_at)}</div>
          </div>
        </div>
      </Card>
      <Card title="Your details" subtitle="Owners and seekers see your first name.">
        <form className="stack" onSubmit={save} style={{ maxWidth: 420 }}>
          <Field label="Name">
            <Input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Mobile number" hint="Your login number. It is shown to seekers only when you allow calls on a listing.">
            <Input value={phoneText(user?.phone)} disabled />
          </Field>
          <div>
            <Button type="submit" variant="primary" loading={busy}>Save</Button>
          </div>
        </form>
      </Card>
      <Card title="Privacy & account">
        <div className="stack sm">
          <a className="link small" href="#/privacy">Privacy policy</a>
          <a className="link small" href="#/terms">Terms & conditions</a>
          <div className="divider" />
          <div>
            <Button variant="danger" icon="trash" onClick={deletion}>Request account deletion</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

function Alerts() {
  const toast = useToast();
  const { uid } = useSession();
  const { data, error, loading, reload } = useAsync(() => api.savedSearches(), [uid]);
  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={{ message: api.friendly(error) }} onRetry={reload} />;
  return (
    <Card title="Property alerts" subtitle="We notify you when a new property matches these searches." pad={false}>
      {data.length === 0 ? (
        <Empty icon="bell" title="No alerts yet" text="On any search page, tap Get alerts to be notified about new matching properties." action={<Button variant="primary" onClick={() => navigate('/search', { c: 'Residential', a: 'Rent' })}>Start a search</Button>} />
      ) : (
        data.map((s) => (
          <div key={s.id} className="list-row" onClick={() => navigate('/search', api.filterToQuery(api.filterFromAppJson(s.filters)))}>
            <span className="stat-icon tone-brand" style={{ width: 38, height: 38 }}><Icon name="bell" size="sm" /></span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="semibold ellipsis">{s.label}</div>
              <div className="tiny muted">Saved {timeAgo(s.created_at)}</div>
            </div>
            <Button
              size="sm"
              variant="danger"
              icon="trash"
              onClick={async (e) => {
                e.stopPropagation();
                try {
                  await api.deleteSavedSearch(s.id);
                  toast.success('Alert removed');
                  reload();
                } catch (err) {
                  toast.error(api.friendly(err));
                }
              }}
            />
          </div>
        ))
      )}
    </Card>
  );
}

export default function Account({ path }) {
  return (
    <SignInGate icon="user" title="Your DC account" text="Sign in with your mobile number to manage your profile, listings, chats and alerts.">
      <div className="page-body">
        <div className="container">
          <div className="account-grid">
            <div className="hide-sm">
              <AccountMenu path={path} />
            </div>
            <div>
              {path === '/alerts' ? <Alerts /> : <Profile />}
              <div className="show-sm" style={{ marginTop: 16 }}>
                <AccountMenu path={path} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </SignInGate>
  );
}

