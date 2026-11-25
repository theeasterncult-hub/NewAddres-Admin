import { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon';
import SignInGate from '../components/SignInGate';
import { Avatar, Button, Empty, IconButton, Loader, useConfirm, useToast } from '../components/ui';
import * as api from '../lib/api';
import { useSession } from '../lib/session';
import { navigate } from '../lib/router';
import { listingHeadline, priceText, timeAgo } from '../lib/format';

const SEEKER_REPLIES = ['Is this still available?', 'Can I visit this weekend?', 'Is the rent negotiable?', 'What is the maintenance?', 'Are bachelors allowed?'];
const OWNER_REPLIES = ['Yes, it is available.', 'When would you like to visit?', 'Please share your move-in date.', 'Sorry, it is no longer available.'];
const timeOf = (iso) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

function Conversation({ id, onRead }) {
  const toast = useToast();
  const confirm = useConfirm();
  const { uid } = useSession();
  const [conv, setConv] = useState(null);
  const [msgs, setMsgs] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const bottom = useRef(null);
  const lastId = useRef(null);

  useEffect(() => {
    let live = true;
    setConv(null);
    setMsgs(null);
    lastId.current = null;
    api.conversation(id).then((c) => live && setConv(c)).catch(() => live && setConv(false));
    const load = async () => {
      try {
        const rows = await api.messages(id);
        if (!live) return;
        setMsgs(rows);
        const newest = rows[rows.length - 1]?.id || null;
        if (newest !== lastId.current) {
          lastId.current = newest;
          api.markRead(id).then(onRead);
        }
      } catch {
        if (live) setMsgs((m) => m || []);
      }
    };
    load();
    const t = setInterval(load, 4000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' });
  }, [msgs?.length]);

  const send = async (body) => {
    const value = (body ?? text).trim();
    if (!value || value.length > 2000) return;
    setBusy(true);
    try {
      await api.sendMessage(id, value);
      setText('');
      setMsgs(await api.messages(id));
    } catch (e) {
      toast.error(api.friendly(e));
    } finally {
      setBusy(false);
    }
  };
  const report = async () => {
    const answer = await confirm({
      title: 'Report this chat',
      message: 'Our team reviews reported chats. Describe what happened.',
      input: { label: 'What went wrong?', required: true, multiline: true, placeholder: 'e.g. Asked for advance payment before visit' },
      confirmText: 'Send report',
      danger: true,
    });
    if (!answer) return;
    try {
      await api.reportChat(id, answer.value);
      toast.success('Report received. Support will review it.');
    } catch (e) {
      toast.error(api.friendly(e));
    }
  };

  if (conv === false) return <Empty icon="message" title="Chat not found" text="It may have been removed." />;
  if (!conv || !msgs) return <Loader />;
  const p = conv.property;
  const owner = conv.owner_id === uid;
  return (
    <>
      <div className="chat-top">
        <IconButton icon="arrowLeft" title="Back" className="hide-desktop-filter" onClick={() => navigate('/chats')} />
        {p?.images?.[0] ? <img className="thumb" src={p.images[0]} alt="" style={{ width: 52, height: 42 }} /> : <div className="thumb-ph" style={{ width: 52, height: 42 }}><Icon name="home" /></div>}
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="semibold ellipsis">{p ? listingHeadline(p) : 'Property'}</div>
          <div className="tiny muted ellipsis">{p ? `${priceText(p).main}${priceText(p).unit} · ` : ''}{owner ? 'You are the owner' : 'Chat with owner'}</div>
        </div>
        {p ? <Button size="sm" onClick={() => navigate(`/property/${p.id}`)}>View</Button> : null}
        <IconButton icon="flag" title="Report chat" onClick={report} />
      </div>
      <div className="chat-msgs">
        {msgs.length === 0 ? (
          <div className="muted small" style={{ textAlign: 'center', margin: 'auto' }}>
            Say hello 👋 Ask about availability, visit timings or rent.
          </div>
        ) : null}
        {msgs.map((m) => (
          <div key={m.id} className={`msg ${m.sender_id === uid ? 'mine' : ''}`}>
            {m.body}
            <small>{timeOf(m.created_at)}</small>
          </div>
        ))}
        <div ref={bottom} />
      </div>
      <div className="quick">
        {(owner ? OWNER_REPLIES : SEEKER_REPLIES).map((q) => (
          <button key={q} type="button" onClick={() => send(q)} disabled={busy}>
            {q}
          </button>
        ))}
      </div>
      <form
        className="chat-input"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input className="input" value={text} maxLength={2000} placeholder="Type a message" onChange={(e) => setText(e.target.value)} />
        <Button type="submit" variant="primary" icon="send" loading={busy} disabled={!text.trim()}>
          <span className="hide-sm">Send</span>
        </Button>
      </form>
    </>
  );
}

function ChatApp({ activeId }) {
  const { uid, refreshCounts } = useSession();
  const [rows, setRows] = useState(null);
  const load = async () => {
    try {
      setRows(await api.inbox());
    } catch {
      setRows((r) => r || []);
    }
  };
  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [uid]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`chat-shell ${activeId ? 'has-active' : ''}`}>
      <div className="chat-list">
        <div className="card-head">
          <h3>Chats</h3>
        </div>
        {rows === null ? (
          <Loader />
        ) : rows.length === 0 ? (
          <Empty icon="message" title="No chats yet" text="Open any property and tap Chat to talk to the owner." action={<Button variant="primary" onClick={() => navigate('/search', { c: 'Residential', a: 'Rent' })}>Find properties</Button>} />
        ) : (
          rows.map((r) => (
            <div key={r.id} className={`list-row ${r.id === activeId ? 'active' : ''}`} onClick={() => navigate(`/chats/${r.id}`)}>
              {r.image ? <img className="thumb" src={r.image} alt="" style={{ width: 52, height: 44 }} /> : <Avatar name={r.title || 'DC'} seed={r.id} />}
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="row between">
                  <span className="semibold ellipsis">{r.title || 'Property chat'}</span>
                  <span className="tiny muted" style={{ flex: 'none' }}>{timeAgo(r.last_at || r.created_at)}</span>
                </div>
                <div className="row between">
                  <span className="small muted ellipsis">
                    {r.last_body ? `${r.last_sender === uid ? 'You: ' : ''}${r.last_body}` : r.owner_id === uid ? 'New enquiry on your listing' : 'Start the conversation'}
                  </span>
                  {Number(r.unread) > 0 ? <span className="unread-dot">{r.unread}</span> : null}
                </div>
                <div className="tiny muted">{r.owner_id === uid ? 'Enquiry · your listing' : `${r.locality || ''}`}</div>
              </div>
            </div>
          ))
        )}
      </div>
      <div className="chat-main">
        {activeId ? (
          <Conversation key={activeId} id={activeId} onRead={() => { load(); refreshCounts(); }} />
        ) : (
          <Empty icon="message" title="Select a chat" text="Your conversations with owners and seekers appear here — same as in the DC app." />
        )}
      </div>
    </div>
  );
}

export default function Chats({ params }) {
  return (
    <SignInGate icon="message" title="Your chats" text="Sign in to chat with owners and seekers. Chats sync with the DC app.">
      <div className="page-body" style={{ paddingBottom: 24 }}>
        <div className="container">
          <ChatApp activeId={params.id || null} />
        </div>
      </div>
    </SignInGate>
  );
}
