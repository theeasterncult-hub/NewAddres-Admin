import { useState } from 'react';
import Icon from '../components/Icon';
import SignInGate from '../components/SignInGate';
import { Badge, Button, Card, Empty, ErrorState, Loader, Tabs, useConfirm, useToast } from '../components/ui';
import * as api from '../lib/api';
import { useAsync } from '../lib/hooks';
import { useSession } from '../lib/session';
import { navigate } from '../lib/router';
import { dateTimeText, listingHeadline } from '../lib/format';

const TONE = { requested: 'amber', confirmed: 'green', declined: 'red', cancelled: '', completed: 'blue' };

function VisitList() {
  const toast = useToast();
  const confirm = useConfirm();
  const { uid } = useSession();
  const { data, error, loading, reload } = useAsync(() => api.myVisits(), [uid]);
  const [tab, setTab] = useState('mine');
  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={{ message: api.friendly(error) }} onRetry={reload} />;
  const mine = data.filter((v) => v.seeker_id === uid);
  const received = data.filter((v) => v.owner_id === uid);
  const rows = tab === 'mine' ? mine : received;

  const change = async (v, status, label) => {
    if (!(await confirm({ title: `${label}?`, message: dateTimeText(v.scheduled_at), confirmText: label, danger: status === 'cancelled' || status === 'declined' }))) return;
    try {
      await api.setVisitStatus(v.id, status);
      toast.success('Visit updated — the other person is notified.');
      reload();
    } catch (e) {
      toast.error(api.friendly(e));
    }
  };

  return (
    <>
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'mine', label: 'My visit requests', count: mine.length },
          { value: 'received', label: 'Visits to my properties', count: received.length },
        ]}
      />
      {rows.length === 0 ? (
        <Card>
          <Empty
            icon="calendar"
            title={tab === 'mine' ? 'No visits booked' : 'No visit requests yet'}
            text={tab === 'mine' ? 'Open a property and tap Visit to request a time with the owner.' : 'When seekers request a visit to your property, it shows here for you to confirm.'}
          />
        </Card>
      ) : (
        <div className="stack">
          {rows.map((v) => {
            const upcoming = new Date(v.scheduled_at) > new Date();
            return (
              <Card key={v.id} pad={false}>
                <div className="list-row" style={{ cursor: 'default', alignItems: 'flex-start', borderBottom: 0 }}>
                  {v.property?.images?.[0] ? <img className="thumb" src={v.property.images[0]} alt="" /> : <div className="thumb-ph"><Icon name="home" /></div>}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="semibold ellipsis link" onClick={() => v.property && navigate(`/property/${v.property_id}`)}>
                      {v.property ? listingHeadline(v.property) : 'Property'}
                    </div>
                    <div className="small row" style={{ gap: 6, marginTop: 2 }}>
                      <Icon name="calendar" size="sm" /> {dateTimeText(v.scheduled_at)}
                    </div>
                    <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
                      <Badge tone={TONE[v.status]} dot>{v.status}</Badge>
                      {!upcoming && v.status !== 'completed' ? <span className="tiny muted">Past</span> : null}
                    </div>
                  </div>
                  <div className="row wrap" style={{ justifyContent: 'flex-end' }}>
                    {tab === 'received' && v.status === 'requested' ? (
                      <>
                        <Button size="sm" variant="primary" onClick={() => change(v, 'confirmed', 'Confirm visit')}>Confirm</Button>
                        <Button size="sm" onClick={() => change(v, 'declined', 'Decline visit')}>Decline</Button>
                      </>
                    ) : null}
                    {tab === 'received' && v.status === 'confirmed' && !upcoming ? (
                      <Button size="sm" onClick={() => change(v, 'completed', 'Mark completed')}>Completed</Button>
                    ) : null}
                    {tab === 'mine' && (v.status === 'requested' || v.status === 'confirmed') && upcoming ? (
                      <Button size="sm" variant="danger" onClick={() => change(v, 'cancelled', 'Cancel visit')}>Cancel</Button>
                    ) : null}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}

export default function Visits() {
  return (
    <SignInGate icon="calendar" title="Your visits" text="Sign in to see visit requests you sent and received.">
      <div className="page-body">
        <div className="container" style={{ maxWidth: 900 }}>
          <div className="page-head">
            <div>
              <h1>Visits</h1>
              <p>Requests you sent to owners, and requests for your own properties.</p>
            </div>
          </div>
          <VisitList />
        </div>
      </div>
    </SignInGate>
  );
}
