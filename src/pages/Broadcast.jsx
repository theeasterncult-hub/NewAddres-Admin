import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import { Badge, Button, Card, ErrorState, Field, Input, Loader, PhoneInput, Pills, Textarea, useConfirm, useToast } from '../components/ui';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { dateTimeText, displayName, localPhone, phoneText } from '../lib/format';

const AUDIENCES = [
  { value: 'all', label: 'Everyone', icon: 'users' },
  { value: 'owners', label: 'Owners', icon: 'home' },
  { value: 'seekers', label: 'Seekers', icon: 'search' },
  { value: 'assisted', label: 'Never Commission-onboarded owners', icon: 'shield' },
  { value: 'user', label: 'One person', icon: 'user' },
];
const AUDIENCE_LABEL = Object.fromEntries(AUDIENCES.map((a) => [a.value, a.label]));

export default function Broadcast() {
  const toast = useToast();
  const confirm = useConfirm();
  const [audience, setAudience] = useState('all');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [phone, setPhone] = useState('');
  const [person, setPerson] = useState(null);
  const [busy, setBusy] = useState(false);
  const history = useAsync(() => api.audit('broadcast', 0, 15), []);
  const local = localPhone(phone);

  useEffect(() => {
    if (audience !== 'user' || !local) {
      setPerson(null);
      return undefined;
    }
    let live = true;
    api
      .ownerLookup(local)
      .then((r) => live && setPerson(r?.exists ? r.user : { missing: true }))
      .catch(() => live && setPerson({ missing: true }));
    return () => {
      live = false;
    };
  }, [audience, local]);

  const valid = title.trim().length >= 3 && body.trim().length >= 3 && (audience !== 'user' || person?.id);
  const send = async () => {
    const ok = await confirm({
      title: 'Send this notification?',
      message: audience === 'user' ? `To ${displayName(person)} (${phoneText(person.phone)}).` : `To: ${AUDIENCE_LABEL[audience]}. This cannot be unsent.`,
      confirmText: 'Send now',
    });
    if (!ok) return;
    setBusy(true);
    try {
      const sent = await api.broadcast(title, body, audience, audience === 'user' ? person.id : null);
      toast.success(`Sent to ${sent} member${sent === 1 ? '' : 's'}`);
      setTitle('');
      setBody('');
      history.reload();
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>Broadcast</h1>
          <p>Send an announcement to members’ Notifications in the Never Commission app. Once push is set up, it also arrives as a phone notification.</p>
        </div>
      </div>
      <div className="grid g3">
        <Card className="span2" title="New notification">
          <div className="stack">
            <Field label="Send to">
              <Pills options={AUDIENCES} value={audience} onChange={setAudience} size="sm" />
            </Field>
            {audience === 'user' ? (
              <Field
                label="Member’s mobile number"
                error={person?.missing ? 'No Never Commission account with this number.' : undefined}
                hint={person?.id ? `${displayName(person)} · ${phoneText(person.phone)}` : undefined}
              >
                <PhoneInput value={phone} onChange={setPhone} />
              </Field>
            ) : null}
            <Field label="Title" hint={`${title.length}/80`}>
              <Input value={title} maxLength={80} placeholder="e.g. New PGs added in OMR this week" onChange={(e) => setTitle(e.target.value)} />
            </Field>
            <Field label="Message" hint={`${body.length}/300 · keep it short and useful — no spam`}>
              <Textarea rows={4} maxLength={300} value={body} onChange={(e) => setBody(e.target.value)} />
            </Field>
            <div className="row">
              <Button variant="primary" icon="send" disabled={!valid} loading={busy} onClick={send}>
                Send notification
              </Button>
              <span className="tiny muted">Broadcasts to groups are limited to one every 2 minutes.</span>
            </div>
          </div>
        </Card>
        <Card title="Preview">
          <div className="phone" style={{ width: '100%' }}>
            <div className="phone-screen" style={{ background: 'linear-gradient(160deg,#3a4256,#14171A)', padding: 14, minHeight: 220 }}>
              <div className="tiny" style={{ color: '#cbd2e1', textAlign: 'center', marginBottom: 10 }}>
                Today
              </div>
              <div className="notif-preview">
                <span className="brand-mark">Never Commission</span>
                <div style={{ minWidth: 0 }}>
                  <div className="row between">
                    <b className="small">{title || 'Notification title'}</b>
                    <span className="tiny muted">now</span>
                  </div>
                  <div className="small" style={{ color: '#4b5563' }}>
                    {body || 'Your message appears here.'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
      <Card title="Recent broadcasts" pad={false}>
        {history.loading && !history.data ? (
          <Loader />
        ) : history.error ? (
          <div className="card-body">
            <ErrorState error={history.error} onRetry={history.reload} />
          </div>
        ) : (history.data?.rows || []).length === 0 ? (
          <div className="card-body muted small">No broadcasts sent yet.</div>
        ) : (
          history.data.rows.map((l) => (
            <div key={l.id} className="list-row" style={{ cursor: 'default', alignItems: 'flex-start' }}>
              <Icon name="bell" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="semibold">{l.detail?.title}</div>
                <div className="small muted">{l.detail?.body}</div>
                <div className="tiny muted">
                  {dateTimeText(l.created_at)} · by {displayName(l.admin)}
                </div>
              </div>
              <div className="stack sm" style={{ alignItems: 'flex-end' }}>
                <Badge>{AUDIENCE_LABEL[l.detail?.audience] || l.detail?.audience}</Badge>
                <span className="tiny muted">{l.detail?.sent ?? 0} sent</span>
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
