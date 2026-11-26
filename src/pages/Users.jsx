import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import PropertyCard from '../components/PropertyCard';
import { ListingCardActions, useListingActions } from '../components/listingActions';
import {
  Avatar, Badge, Button, Card, CopyButton, Empty, ErrorState, Field, Input, Loader, Modal, Pagination, Pills, SearchInput, Tabs, Textarea, useConfirm, useToast,
} from '../components/ui';
import { api } from '../lib/api';
import { useAdmin } from '../lib/admin';
import { useAsync, useDebounced } from '../lib/hooks';
import { navigate } from '../lib/router';
import { ROLE_LABEL, dateText, dateTimeText, displayName, isBanned, phoneText, timeAgo } from '../lib/format';

const FILTERS = [
  { value: 'all', label: 'Everyone' },
  { value: 'owners', label: 'Owners' },
  { value: 'seekers', label: 'Seekers' },
  { value: 'assisted', label: 'Onboarded by Never Commission' },
  { value: 'new', label: 'New this week' },
  { value: 'never', label: 'Never logged in' },
  { value: 'banned', label: 'Blocked' },
  { value: 'team', label: 'Admin team' },
];
const LIMIT = 25;

export default function Users() {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const q = useDebounced(search);
  const { data, error, loading, reload } = useAsync(() => api.users({ search: q, filter, offset, limit: LIMIT }), [q, filter, offset]);
  useEffect(() => setOffset(0), [q, filter]);
  const rows = data?.rows || [];

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>Users</h1>
          <p>Everyone who has a Never Commission account — owners, seekers and people the team onboarded.</p>
        </div>
      </div>
      <Card pad={false}>
        <div className="filters">
          <SearchInput value={search} onChange={setSearch} placeholder="Name, mobile number or email" />
        </div>
        <div style={{ padding: '12px 16px 0' }}>
          <Pills options={FILTERS} value={filter} onChange={setFilter} size="sm" />
        </div>
        <div style={{ height: 12 }} />
        {error ? (
          <div className="card-body">
            <ErrorState error={error} onRetry={reload} />
          </div>
        ) : loading && !data ? (
          <Loader />
        ) : rows.length === 0 ? (
          <Empty icon="users" title="No users found" text="Try a different filter or search." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Listings</th>
                  <th>Joined</th>
                  <th>Last app login</th>
                  <th>Tags</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => (
                  <tr key={u.id} className="clickable" onClick={() => navigate(`/users/${u.id}`)}>
                    <td>
                      <div className="row">
                        <Avatar name={displayName(u)} seed={u.id} size="sm" />
                        <div>
                          <div className="semibold">{displayName(u)}</div>
                          <div className="tiny muted">{phoneText(u.phone)}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {u.listings_total ? (
                        <span>
                          <b>{u.listings_live}</b> live / {u.listings_total}
                        </span>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td className="small">{dateText(u.created_at)}</td>
                    <td className="small muted">{u.last_sign_in_at ? timeAgo(u.last_sign_in_at) : 'Never'}</td>
                    <td>
                      <div className="row wrap" style={{ gap: 4 }}>
                        {u.role ? <Badge tone="dark">{ROLE_LABEL[u.role]}</Badge> : null}
                        {u.assisted ? <Badge tone="violet">Never Commission onboarded</Badge> : null}
                        {isBanned(u) ? <Badge tone="red">Blocked</Badge> : null}
                        {u.listings_total ? <Badge tone="green">Owner</Badge> : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination total={data?.total || 0} limit={LIMIT} offset={offset} onChange={setOffset} />
      </Card>
    </div>
  );
}

function NotifyModal({ user, open, onClose }) {
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try {
      await api.broadcast(title, body, 'user', user.id);
      toast.success('Notification sent');
      setTitle('');
      setBody('');
      onClose();
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Message ${displayName(user)}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="send" loading={busy} disabled={title.trim().length < 3 || body.trim().length < 3} onClick={send}>
            Send
          </Button>
        </>
      }
    >
      <div className="stack">
        <p className="muted small">Appears in the member’s Notifications in the Never Commission app (and as a phone notification once push is set up).</p>
        <Field label="Title" hint={`${title.length}/80`}>
          <Input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Your listing photos" />
        </Field>
        <Field label="Message" hint={`${body.length}/300`}>
          <Textarea value={body} maxLength={300} onChange={(e) => setBody(e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}

export function UserDetail({ params }) {
  const { can } = useAdmin();
  const toast = useToast();
  const confirm = useConfirm();
  const { data, error, loading, reload } = useAsync(() => api.user(params.id), [params.id]);
  const actions = useListingActions(reload);
  const [notify, setNotify] = useState(false);
  const [tab, setTab] = useState('listings');

  if (loading && !data) return <Loader label="Loading member…" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return null;
  const u = data.user;
  const s = data.stats || {};
  const banned = isBanned(u);

  const ban = async () => {
    const answer = await confirm({
      title: `Block ${displayName(u)}?`,
      message: 'They cannot log in to the Never Commission app while blocked, and their live listings are paused.',
      choices: [
        { value: '24h', label: '24 hours' },
        { value: '7d', label: '7 days' },
        { value: '30d', label: '30 days' },
        { value: 'permanent', label: 'Until unblocked' },
      ],
      input: { label: 'Reason (for the activity log)', required: true, placeholder: 'e.g. Broker posing as owner' },
      confirmText: 'Block account',
      danger: true,
    });
    if (!answer) return;
    try {
      const r = await api.banUser(u.id, answer.choice, answer.value);
      toast.success(`Blocked. ${r?.paused ?? 0} live listing${r?.paused === 1 ? '' : 's'} paused.`);
      reload();
    } catch (e) {
      toast.error(e);
    }
  };
  const unban = async () => {
    if (!(await confirm({ title: `Unblock ${displayName(u)}?`, message: 'They can log in again. Paused listings stay paused until you or they make them live.', confirmText: 'Unblock' }))) return;
    try {
      await api.unbanUser(u.id);
      toast.success('Unblocked');
      reload();
    } catch (e) {
      toast.error(e);
    }
  };
  const remove = async () => {
    const answer = await confirm({
      title: 'Delete this account permanently?',
      message:
        'Deletes the login, profile, all listings and photos, drafts, chats, visits, saved items, tickets and notifications. This cannot be undone. Use it for verified account-deletion requests.',
      input: { label: 'Reason', required: true, placeholder: 'e.g. Verified deletion request, ticket #…' },
      typeToConfirm: 'DELETE',
      confirmText: 'Delete account',
      danger: true,
    });
    if (!answer) return;
    try {
      const r = await api.deleteUser(u.id, answer.value);
      toast.success(`Account deleted (${r?.photos ?? 0} photos removed).`);
      navigate('/users');
    } catch (e) {
      toast.error(e);
    }
  };

  const statItems = [
    ['Chats as owner', s.chats_as_owner],
    ['Chats as seeker', s.chats_as_seeker],
    ['Messages sent', s.messages_sent],
    ['Visits requested', s.visits_requested],
    ['Visits received', s.visits_received],
    ['Shortlisted', s.saves],
    ['Saved searches', s.saved_searches],
    ['Numbers revealed', s.calls_revealed],
    ['Reports filed', s.reports_filed],
    ['Reports on their listings', s.reports_against],
    ['People they blocked', s.blocks_made],
    ['Blocked by others', s.blocked_by],
  ];

  return (
    <div className="stack" style={{ gap: 18 }}>
      <span className="back-link" onClick={() => navigate('/users')}>
        <Icon name="arrowLeft" size="sm" /> Users
      </span>
      <Card>
        <div className="owner-head">
          <Avatar name={displayName(u)} seed={u.id} size="lg" />
          <div style={{ flex: 1, minWidth: 220 }}>
            <div className="row wrap" style={{ gap: 8 }}>
              <h2 style={{ fontSize: 21 }}>{displayName(u)}</h2>
              {data.team_role ? <Badge tone="dark">{ROLE_LABEL[data.team_role]}</Badge> : null}
              {data.assisted ? <Badge tone="violet">Onboarded by Never Commission</Badge> : null}
              {banned ? <Badge tone="red">Blocked until {dateTimeText(u.banned_until)}</Badge> : null}
            </div>
            <div className="owner-meta">
              <span>
                <Icon name="phone" size="sm" /> {phoneText(u.phone)} <CopyButton text={`+${u.phone}`} />
              </span>
              {data.email ? (
                <span>
                  <Icon name="message" size="sm" /> {data.email}
                </span>
              ) : null}
              <span>
                <Icon name="calendar" size="sm" /> Joined {dateText(u.created_at)}
              </span>
              <span>
                <Icon name="user" size="sm" /> {u.last_sign_in_at ? `Last login ${timeAgo(u.last_sign_in_at)}` : 'Never logged in'}
              </span>
            </div>
          </div>
          <div className="row wrap">
            <Button variant="primary" icon="plus" onClick={() => navigate(`/owners/${u.id}/new`)}>
              Post for this user
            </Button>
            <Button icon="bell" onClick={() => setNotify(true)}>
              Notify
            </Button>
            {!data.team_role ? (
              banned ? (
                <Button icon="check" onClick={unban}>
                  Unblock
                </Button>
              ) : (
                <Button variant="danger" icon="ban" onClick={ban}>
                  Block
                </Button>
              )
            ) : null}
            {can('super_admin') && !data.team_role ? (
              <Button variant="danger" icon="trash" onClick={remove}>
                Delete account
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      <div className="grid g4">
        {statItems.map(([label, value]) => (
          <div className="card" key={label} style={{ padding: '12px 14px' }}>
            <div className="bold" style={{ fontSize: 18 }}>
              {value ?? 0}
            </div>
            <div className="tiny muted">{label}</div>
          </div>
        ))}
      </div>

      <div>
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'listings', label: 'Listings', count: data.listings?.length || 0 },
            { value: 'tickets', label: 'Support tickets', count: data.tickets?.length || 0 },
            { value: 'services', label: 'Service requests', count: data.services?.length || 0 },
          ]}
        />
        {tab === 'listings' ? (
          (data.listings || []).length === 0 ? (
            <Card>
              <Empty icon="home" title="No listings" text="This member has not posted a property." />
            </Card>
          ) : (
            <div className="cards">
              {data.listings.map((p) => (
                <PropertyCard key={p.id} p={p} onOpen={() => navigate(`/listings/${p.id}`)} actions={<ListingCardActions p={p} ownerId={u.id} actions={actions} />} />
              ))}
            </div>
          )
        ) : null}
        {tab === 'tickets' ? (
          <Card pad={false}>
            {(data.tickets || []).length === 0 ? (
              <Empty icon="support" title="No tickets" />
            ) : (
              data.tickets.map((t) => (
                <div key={t.id} className="list-row" onClick={() => navigate('/support')}>
                  <Icon name="support" />
                  <div style={{ flex: 1 }}>
                    <div className="semibold">{t.subject}</div>
                    <div className="tiny muted">{dateTimeText(t.created_at)}</div>
                  </div>
                  <Badge tone={t.status === 'resolved' ? 'green' : t.status === 'in_progress' ? 'blue' : 'amber'}>{t.status.replace('_', ' ')}</Badge>
                </div>
              ))
            )}
          </Card>
        ) : null}
        {tab === 'services' ? (
          <Card pad={false}>
            {(data.services || []).length === 0 ? (
              <Empty icon="tool" title="No service requests" />
            ) : (
              data.services.map((r) => (
                <div key={r.id} className="list-row" onClick={() => navigate('/services')}>
                  <Icon name="tool" />
                  <div style={{ flex: 1 }}>
                    <div className="semibold">{r.service}</div>
                    <div className="tiny muted">{dateTimeText(r.created_at)}</div>
                  </div>
                  <Badge>{r.status}</Badge>
                </div>
              ))
            )}
          </Card>
        ) : null}
      </div>
      <NotifyModal user={u} open={notify} onClose={() => setNotify(false)} />
    </div>
  );
}
