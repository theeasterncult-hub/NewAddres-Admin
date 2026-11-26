import SignInGate from '../components/SignInGate';
import { ListingCard } from '../components/Cards';
import { Button, Card, Empty, ErrorState, Loader } from '../components/ui';
import * as api from '../lib/api';
import { useAsync } from '../lib/hooks';
import { useSession } from '../lib/session';
import { navigate } from '../lib/router';

function Saved() {
  const { uid, shortlist } = useSession();
  const ids = [...shortlist];
  const { data, error, loading, reload } = useAsync(() => api.listingsByIds(ids), [uid, ids.join(',')]);
  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={{ message: api.friendly(error) }} onRetry={reload} />;
  if (!data.length) {
    return (
      <Card>
        <Empty icon="heart" title="No shortlisted properties yet" text="Tap the heart on any property to save it here. Your shortlist syncs with the DC app." action={<Button variant="primary" onClick={() => navigate('/search', { c: 'Residential', a: 'Rent' })}>Browse properties</Button>} />
      </Card>
    );
  }
  return (
    <div className="cards">
      {data.map((p) => (
        <ListingCard key={p.id} p={p} />
      ))}
    </div>
  );
}

export default function Shortlist() {
  return (
    <SignInGate icon="heart" title="Your shortlist" text="Sign in to see the properties you saved on DC.">
      <div className="page-body">
        <div className="container">
          <div className="page-head">
            <div>
              <h1>Shortlisted properties</h1>
              <p>Rented-out or paused properties drop off automatically.</p>
            </div>
          </div>
          <Saved />
        </div>
      </div>
    </SignInGate>
  );
}
