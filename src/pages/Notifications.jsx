import Icon from '../components/Icon';
import SignInGate from '../components/SignInGate';
import { Button, Card, Empty, ErrorState, IconButton, Loader, useToast } from '../components/ui';
import * as api from '../lib/api';
import { useAsync } from '../lib/hooks';
import { useSession } from '../lib/session';
import { navigate } from '../lib/router';
import { timeAgo } from '../lib/format';

const META = {
  message: ['message', 'tone-blue'],
  visit: ['calendar', 'tone-teal'],
  contact: ['phone', 'tone-green'],
  listing: ['home', 'tone-brand'],
  general: ['bell', 'tone-ink'],
};
const target = (n) =>
  ({ message: n.ref_id ? `/chats/${n.ref_id}` : '/chats', visit: '/visits', contact: '/my-listings', listing: n.ref_id ? `/property/${n.ref_id}` : '/my-listings' })[n.kind] || null;

function List() {
  const toast = useToast();
  const { uid, refreshCounts } = useSession();
  const { data, error, loading, reload, setData } = useAsync(() => api.notifications(), [uid]);
  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={{ message: api.friendly(error) }} onRetry={reload} />;
  const unread = data.filter((n) => !n.is_read).length;
  const open = async (n) => {
    if (!n.is_read) {
      setData((rows) => rows.map((r) => (r.id === n.id ? { ...r, is_read: true } : r)));
      api.markNotificationRead(n.id).then(refreshCounts).catch(() => {});
    }
    const to = target(n);
    if (to) navigate(to);
  };
  return (
    <Card
      pad={false}
      title={`${unread} unread`}
      actions={unread ? <Button size="sm" icon="check" onClick={async () => { await api.markAllNotificationsRead().catch(() => {}); refreshCounts(); reload(); }}>Mark all read</Button> : null}
    >
      {data.length === 0 ? (
        <Empty icon="bell" title="No notifications yet" text="Messages, visit requests, call leads and alerts for new matching properties show up here." />
      ) : (
        data.map((n) => {
          const [icon, tone] = META[n.kind] || META.general;
          return (
            <div key={n.id} className="list-row" style={{ alignItems: 'flex-start', background: n.is_read ? undefined : '#fff8f9' }} onClick={() => open(n)}>
              <span className={`stat-icon ${tone}`} style={{ width: 38, height: 38 }}>
                <Icon name={icon} size="sm" />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className={n.is_read ? 'semibold' : 'bold'}>{n.title}</div>
                <div className="small muted">{n.body}</div>
                <div className="tiny muted">{timeAgo(n.created_at)}</div>
              </div>
              <IconButton
                icon="trash"
                title="Delete"
                onClick={async (e) => {
                  e.stopPropagation();
                  try {
                    await api.deleteNotification(n.id);
                    setData((rows) => rows.filter((r) => r.id !== n.id));
                    refreshCounts();
                  } catch (err) {
                    toast.error(api.friendly(err));
                  }
                }}
              />
            </div>
          );
        })
      )}
    </Card>
  );
}

export default function Notifications() {
  return (
    <SignInGate icon="bell" title="Notifications" text="Sign in to see messages, visit updates and property alerts.">
      <div className="page-body">
        <div className="container" style={{ maxWidth: 820 }}>
          <div className="page-head">
            <div>
              <h1>Notifications</h1>
            </div>
          </div>
          <List />
        </div>
      </div>
    </SignInGate>
  );
}
