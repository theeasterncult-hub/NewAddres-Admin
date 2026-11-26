import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import { Badge, Button, Card, Checkbox, Empty, ErrorState, Field, Loader, Modal, Pagination, Person, SearchInput, Select, Tabs, Textarea, useToast } from '../components/ui';
import { api } from '../lib/api';
import { useAdmin } from '../lib/admin';
import { useAsync, useDebounced } from '../lib/hooks';
import { navigate } from '../lib/router';
import { dateTimeText, displayName, timeAgo } from '../lib/format';

const LIMIT = 30;
const STATUS_TONE = { open: 'amber', in_progress: 'blue', resolved: 'green' };
const CATEGORY = {
  deletion: { label: 'Account deletion', tone: 'red', icon: 'trash' },
  chat_report: { label: 'Chat safety report', tone: 'violet', icon: 'shield' },
  general: { label: 'Help request', tone: '', icon: 'support' },
};

function ReportedChat({ ticket, open, onClose }) {
  const { data, error, loading } = useAsync(() => (open ? api.ticketChat(ticket.id) : Promise.resolve(null)), [open, ticket.id]);
  return (
    <Modal open={open} onClose={onClose} title="Reported chat" wide>
      {loading ? (
        <Loader />
      ) : error ? (
        <ErrorState error={error} />
      ) : data ? (
        <div className="stack">
          <div className="callout amber">
            <Icon name="lock" />
            <span>You are viewing a private chat because a participant reported it. This access is recorded in the activity log.</span>
          </div>
          <div className="row wrap" style={{ gap: 24 }}>
            <div>
              <div className="tiny muted">Owner</div>
              <Person person={data.owner} />
            </div>
            <div>
              <div className="tiny muted">Seeker</div>
              <Person person={data.seeker} />
            </div>
            {data.property ? (
              <div>
                <div className="tiny muted">Listing</div>
                <span className="link" onClick={() => navigate(`/listings/${data.property.id}`)}>
                  {data.property.title}
                </span>
              </div>
            ) : null}
          </div>
          <div className="chat card" style={{ padding: 14, maxHeight: 420, overflowY: 'auto' }}>
            {data.messages.length === 0 ? <span className="muted small">No messages.</span> : null}
            {data.messages.map((m) => {
              const fromOwner = m.sender_id === data.owner?.id;
              return (
                <div key={m.id} className={`bubble ${fromOwner ? 'right' : ''}`}>
                  <div className="pre">{m.body}</div>
                  <small>
                    {fromOwner ? displayName(data.owner) : displayName(data.seeker)}
                    {m.sender_id === data.reporter_id ? ' (reporter)' : ''} · {dateTimeText(m.created_at)}
                  </small>
                </div>
              );
            })}
          </div>
          <div className="row wrap">
            <Button icon="user" onClick={() => navigate(`/users/${data.owner?.id}`)}>
              Owner profile
            </Button>
            <Button icon="user" onClick={() => navigate(`/users/${data.seeker?.id}`)}>
              Seeker profile
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

function TicketPanel({ ticket, onSaved }) {
  const toast = useToast();
  const [reply, setReply] = useState(ticket.admin_reply || '');
  const [status, setStatus] = useState(ticket.status === 'open' ? 'in_progress' : ticket.status);
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [chat, setChat] = useState(false);
  const cat = CATEGORY[ticket.category] || CATEGORY.general;

  const save = async () => {
    setBusy(true);
    try {
      await api.updateTicket(ticket.id, status, reply, notify);
      toast.success(notify && reply.trim() && reply.trim() !== (ticket.admin_reply || '') ? 'Saved and the member was notified' : 'Ticket saved');
      onSaved();
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <div className="stack">
        <div className="row wrap" style={{ gap: 6 }}>
          <Badge tone={cat.tone}>
            <Icon name={cat.icon} size="sm" /> {cat.label}
          </Badge>
          <Badge tone={STATUS_TONE[ticket.status]}>{ticket.status.replace('_', ' ')}</Badge>
          <span className="tiny muted">{dateTimeText(ticket.created_at)}</span>
        </div>
        <h2 style={{ fontSize: 18 }}>{ticket.subject}</h2>
        <Person person={ticket.user} onClick={() => navigate(`/users/${ticket.user?.id}`)} />
        <div className="card pre" style={{ padding: 14, background: '#fafbfc' }}>
          {ticket.body}
        </div>
        {ticket.category === 'chat_report' && ticket.conversation_id ? (
          <div>
            <Button icon="eye" onClick={() => setChat(true)}>
              View reported chat
            </Button>
          </div>
        ) : null}
        {ticket.category === 'deletion' ? (
          <div className="callout brand">
            <Icon name="alert" />
            <span>
              Verify the request (call the registered number), then delete the account from the member’s profile. Never ask for an OTP.{' '}
              <span className="link" onClick={() => navigate(`/users/${ticket.user?.id}`)}>
                Open member
              </span>
            </span>
          </div>
        ) : null}
        <div className="divider" style={{ margin: '4px 0' }} />
        <Field label="Reply to the member" hint="Sent as an in-app notification. Keep it short and clear.">
          <Textarea rows={4} maxLength={2000} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Hi! We checked this and…" />
        </Field>
        <div className="row wrap">
          <Field label="Status">
            <Select
              value={status}
              onChange={setStatus}
              options={[
                { value: 'open', label: 'Open' },
                { value: 'in_progress', label: 'In progress' },
                { value: 'resolved', label: 'Resolved' },
              ]}
            />
          </Field>
          <div style={{ paddingTop: 22 }}>
            <Checkbox checked={notify} onChange={setNotify}>
              <span className="small">Notify the member about a new reply</span>
            </Checkbox>
          </div>
        </div>
        {ticket.handled_by ? (
          <div className="tiny muted">
            Last handled by {displayName(ticket.handled_by)} {timeAgo(ticket.updated_at)}
          </div>
        ) : null}
        <div className="row">
          <Button variant="primary" icon="send" loading={busy} onClick={save}>
            Save
          </Button>
        </div>
      </div>
      <ReportedChat ticket={ticket} open={chat} onClose={() => setChat(false)} />
    </Card>
  );
}

export default function Support() {
  const { refreshCounts } = useAdmin();
  const [status, setStatus] = useState('open');
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [activeId, setActiveId] = useState(null);
  const q = useDebounced(search);
  const { data, error, loading, reload } = useAsync(() => api.tickets(status, q, offset, LIMIT), [status, q, offset]);
  useEffect(() => setOffset(0), [status, q]);
  const rows = data?.rows || [];
  const active = rows.find((t) => t.id === activeId) || rows[0];

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>Support tickets</h1>
          <p>Help requests, chat safety reports and account deletion requests from the app.</p>
        </div>
      </div>
      <Tabs
        value={status}
        onChange={setStatus}
        items={[
          { value: 'open', label: 'Open' },
          { value: 'in_progress', label: 'In progress' },
          { value: 'resolved', label: 'Resolved' },
          { value: '', label: 'All' },
        ]}
      />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !data ? (
        <Loader />
      ) : rows.length === 0 && !q ? (
        <Card>
          <Empty icon="support" title="No tickets here" text="New support requests from the app will appear here." />
        </Card>
      ) : (
        <div className="grid split">
          <Card pad={false}>
            <div className="filters">
              <SearchInput value={search} onChange={setSearch} placeholder="Search tickets" />
            </div>
            {rows.length === 0 ? <div className="card-body muted small">No matches.</div> : null}
            {rows.map((t) => {
              const cat = CATEGORY[t.category] || CATEGORY.general;
              return (
                <div key={t.id} className={`list-row ${active?.id === t.id ? 'active' : ''}`} onClick={() => setActiveId(t.id)} style={{ alignItems: 'flex-start' }}>
                  <span className={`stat-icon tone-${cat.tone === 'red' ? 'brand' : cat.tone === 'violet' ? 'violet' : 'ink'}`} style={{ width: 34, height: 34 }}>
                    <Icon name={cat.icon} size="sm" />
                  </span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="semibold ellipsis">{t.subject}</div>
                    <div className="tiny muted ellipsis">
                      {displayName(t.user)} · {timeAgo(t.created_at)}
                    </div>
                  </div>
                  <Badge tone={STATUS_TONE[t.status]}>{t.status === 'in_progress' ? 'working' : t.status}</Badge>
                </div>
              );
            })}
            <Pagination total={data?.total || 0} limit={LIMIT} offset={offset} onChange={setOffset} />
          </Card>
          {active ? (
            <TicketPanel
              key={active.id}
              ticket={active}
              onSaved={() => {
                reload();
                refreshCounts();
              }}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
