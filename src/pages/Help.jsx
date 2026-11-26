import { useState } from 'react';
import Icon from '../components/Icon';
import { Badge, Button, Card, Field, Input, Textarea, useToast } from '../components/ui';
import * as api from '../lib/api';
import { useAsync } from '../lib/hooks';
import { useSession } from '../lib/session';
import { SUPPORT_EMAIL, SUPPORT_PHONES } from '../lib/config';
import { dateText } from '../lib/format';

const FAQ = [
  ['Is DC really free?', 'Yes. Searching, contacting owners and posting a property are free. DC never charges brokerage to tenants, buyers or owners.'],
  ['How do I contact an owner?', 'Open a property and tap Get Owner Details (when the owner allows calls), Chat, or Visit. You need to sign in with your mobile number once.'],
  ['Is my phone number shown to everyone?', 'No. Owners choose whether signed-in members can see their number. Seekers’ numbers are never shown on listings.'],
  ['Can I use the same account on the app and the website?', 'Yes. Sign in with the same mobile number and your listings, chats, visits and shortlist appear in both.'],
  ['Someone asked me for an advance before the visit. What should I do?', 'Don’t pay. Report the chat or listing from the property page or chat screen and our team will review it.'],
  ['How do I delete my listing or account?', 'Pause a listing from My listings. For permanent deletion of a listing or your account, send a request from Account or below.'],
];

export default function Help() {
  const toast = useToast();
  const { uid, requireAuth } = useSession();
  const tickets = useAsync(() => (uid ? api.myTickets() : Promise.resolve([])), [uid]);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const submit = async (e) => {
    e.preventDefault();
    if (!(await requireAuth('Sign in to contact DC support'))) return undefined;
    if (subject.trim().length < 5) return toast.error('Subject should be at least 5 characters.');
    if (body.trim().length < 10) return toast.error('Please describe the issue in at least 10 characters.');
    setBusy(true);
    try {
      await api.createTicket(subject, body);
      toast.success('Thanks! Our support team will get back to you.');
      setSubject('');
      setBody('');
      tickets.reload();
    } catch (err) {
      toast.error(api.friendly(err));
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  return (
    <div className="page-body">
      <div className="container">
        <div className="page-head">
          <div>
            <h1>Help & support</h1>
            <p>Questions, problems or safety concerns — we’re here to help.</p>
          </div>
        </div>
        <div className="grid g3">
          <div className="span2 stack">
            <Card title="Frequently asked questions" pad={false}>
              {FAQ.map(([q, a], i) => (
                <div key={q} className="list-row" style={{ flexDirection: 'column', alignItems: 'stretch' }} onClick={() => setOpenFaq(openFaq === i ? -1 : i)}>
                  <div className="row between">
                    <b>{q}</b>
                    <Icon name={openFaq === i ? 'up' : 'down'} size="sm" />
                  </div>
                  {openFaq === i ? <p className="small muted" style={{ marginTop: 6 }}>{a}</p> : null}
                </div>
              ))}
            </Card>
            <Card title="Contact support" subtitle="We usually reply within a working day.">
              <form className="stack" onSubmit={submit}>
                <Field label="Subject">
                  <Input value={subject} maxLength={140} placeholder="e.g. Can’t upload photos" onChange={(e) => setSubject(e.target.value)} />
                </Field>
                <Field label="How can we help?" hint={`${body.length}/4000`}>
                  <Textarea rows={5} maxLength={4000} value={body} onChange={(e) => setBody(e.target.value)} />
                </Field>
                <div>
                  <Button type="submit" variant="primary" icon="send" loading={busy}>Send</Button>
                </div>
              </form>
            </Card>
            {uid && (tickets.data || []).length ? (
              <Card title="Your requests" pad={false}>
                {tickets.data.map((t) => (
                  <div key={t.id} className="list-row" style={{ cursor: 'default', alignItems: 'flex-start' }}>
                    <Icon name="support" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="semibold">{t.subject}</div>
                      <div className="small muted pre">{t.body}</div>
                      {t.admin_reply ? (
                        <div className="callout green" style={{ marginTop: 8 }}>
                          <Icon name="message" size="sm" />
                          <span><b>DC Support:</b> {t.admin_reply}</span>
                        </div>
                      ) : null}
                    </div>
                    <div className="stack sm" style={{ alignItems: 'flex-end' }}>
                      <Badge tone={t.status === 'resolved' ? 'green' : t.status === 'in_progress' ? 'blue' : 'amber'}>{t.status.replace('_', ' ')}</Badge>
                      <span className="tiny muted">{dateText(t.created_at)}</span>
                    </div>
                  </div>
                ))}
              </Card>
            ) : null}
          </div>
          <div className="stack">
            <Card title="Reach us">
              <div className="stack sm small">
                <div className="row"><Icon name="mail" size="sm" /> {SUPPORT_EMAIL}</div>
                {SUPPORT_PHONES.map((p) => (
                  <div key={p} className="row"><Icon name="phone" size="sm" /> {p}</div>
                ))}
              </div>
            </Card>
            <Card title="Safety first">
              <ul className="small muted" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                <li>Never pay a token or advance before visiting.</li>
                <li>Meet at the property; check ID and ownership papers.</li>
                <li>DC staff never ask for your OTP.</li>
                <li>Report brokers posing as owners — we remove them.</li>
              </ul>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
