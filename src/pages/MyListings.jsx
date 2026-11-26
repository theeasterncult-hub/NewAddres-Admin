import { useState } from 'react';
import Icon from '../components/Icon';
import PropertyCard from '../components/PropertyCard';
import SignInGate from '../components/SignInGate';
import { Button, Card, Empty, ErrorState, Loader, Stat, Tabs, useConfirm, useToast } from '../components/ui';
import * as api from '../lib/api';
import { useAsync } from '../lib/hooks';
import { useSession } from '../lib/session';
import { navigate } from '../lib/router';
import { isSale, listingHeadline } from '../lib/format';

function Listings() {
  const toast = useToast();
  const confirm = useConfirm();
  const { uid } = useSession();
  const { data, error, loading, reload } = useAsync(async () => {
    const [rows, stats] = await Promise.all([api.myListings(), api.myListingStats()]);
    return { rows, stats };
  }, [uid]);
  const [tab, setTab] = useState('active');

  if (loading && !data) return <Loader label="Loading your listings…" />;
  if (error) return <ErrorState error={{ message: api.friendly(error) }} onRetry={reload} />;
  const rows = data.rows;
  const stats = data.stats;
  const total = (k) => rows.reduce((n, p) => n + (Number(stats[p.id]?.[k]) || 0), 0);
  const count = (s) => rows.filter((p) => p.status === s).length;
  const shown = rows.filter((p) => tab === 'all' || p.status === tab);

  const change = async (p, status) => {
    const copy = {
      active: ['Make this listing live?', 'Seekers will see it again.', 'Make live'],
      paused: ['Pause this listing?', 'It will be hidden from seekers until you make it live.', 'Pause'],
      closed: [isSale(p) ? 'Mark as sold?' : 'Got a tenant? Mark as rented out?', 'It stops showing to seekers. You can make it live again any time.', isSale(p) ? 'Mark sold' : 'Mark rented'],
    }[status];
    if (!(await confirm({ title: copy[0], message: `“${listingHeadline(p)}”\n${copy[1]}`, confirmText: copy[2] }))) return;
    try {
      await api.setListingStatus(p.id, status);
      toast.success('Listing updated');
      reload();
    } catch (e) {
      toast.error(api.friendly(e));
    }
  };

  if (!rows.length) {
    return (
      <Card>
        <Empty
          icon="home"
          title="You haven’t posted a property yet"
          text="Post for free and get direct calls and chats from tenants and buyers — no brokers."
          action={<Button variant="primary" size="lg" icon="plus" onClick={() => navigate('/post')}>Post Free Property Ad</Button>}
        />
      </Card>
    );
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="grid g4">
        <Stat icon="eye" tone="blue" label="Views" value={total('views')} />
        <Stat icon="heart" tone="brand" label="Shortlisted" value={total('saves')} />
        <Stat icon="message" tone="teal" label="Chats" value={total('chats')} onClick={() => navigate('/chats')} />
        <Stat icon="phone" tone="green" label="Calls" value={total('calls')} />
      </div>
      <div>
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'active', label: 'Live', count: count('active') },
            { value: 'paused', label: 'Paused', count: count('paused') },
            { value: 'closed', label: 'Rented / Sold', count: count('closed') },
            { value: 'all', label: 'All', count: rows.length },
          ]}
        />
        {shown.length === 0 ? (
          <Card>
            <Empty icon="layers" title="Nothing here" text="Try another tab." />
          </Card>
        ) : (
          <div className="cards">
            {shown.map((p) => {
              const s = stats[p.id] || {};
              return (
                <div key={p.id} className="stack sm">
                  <PropertyCard
                    p={p}
                    onOpen={() => navigate(`/property/${p.id}`)}
                    actions={
                      <>
                        <Button size="sm" icon="edit" onClick={() => navigate(`/post/${p.id}`)}>Edit</Button>
                        {p.status === 'active' ? (
                          <Button size="sm" icon="pause" onClick={() => change(p, 'paused')}>Pause</Button>
                        ) : (
                          <Button size="sm" variant="soft" icon="play" onClick={() => change(p, 'active')}>Make live</Button>
                        )}
                        {p.status !== 'closed' ? (
                          <Button size="sm" icon="check" onClick={() => change(p, 'closed')}>{isSale(p) ? 'Sold' : 'Rented'}</Button>
                        ) : null}
                      </>
                    }
                  />
                  <div className="row small muted" style={{ gap: 14, padding: '0 4px' }}>
                    <span title="Views"><Icon name="eye" size="sm" /> {s.views || 0}</span>
                    <span title="Shortlisted"><Icon name="heart" size="sm" /> {s.saves || 0}</span>
                    <span title="Chats"><Icon name="message" size="sm" /> {s.chats || 0}</span>
                    <span title="Visits"><Icon name="calendar" size="sm" /> {s.visits || 0}</span>
                    <span title="Calls"><Icon name="phone" size="sm" /> {s.calls || 0}</span>
                  </div>
                  {p.status === 'active' && !(p.images || []).length ? (
                    <div className="notice"><Icon name="image" size="sm" /> Add photos — listings with photos get many more enquiries.</div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
      <p className="tiny muted">To delete a listing permanently, pause it and contact Help & support.</p>
    </div>
  );
}

export default function MyListings() {
  return (
    <SignInGate icon="home" title="Your listings" text="Sign in to see and manage the properties you posted on DC or in the DC app.">
      <div className="page-body">
        <div className="container">
          <div className="page-head">
            <div>
              <h1>My listings</h1>
              <p>Properties you posted — on the website or in the DC app.</p>
            </div>
            <Button variant="primary" icon="plus" onClick={() => navigate('/post')}>Post another property</Button>
          </div>
          <Listings />
        </div>
      </div>
    </SignInGate>
  );
}
