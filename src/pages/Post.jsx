import Icon from '../components/Icon';
import ListingForm from '../components/ListingForm';
import SignInGate from '../components/SignInGate';
import { ErrorState, Loader, useToast } from '../components/ui';
import * as api from '../lib/api';
import { useAsync } from '../lib/hooks';
import { useSession } from '../lib/session';
import { navigate } from '../lib/router';

function Editor({ id }) {
  const toast = useToast();
  const { uid } = useSession();
  const existing = useAsync(() => (id ? api.getMyListing(id) : Promise.resolve(null)), [id, uid]);
  if (existing.loading && existing.data === undefined) return <Loader label="Loading your listing…" />;
  if (existing.error) return <ErrorState error={{ message: api.friendly(existing.error) }} onRetry={existing.reload} />;
  if (id && !existing.data) return <ErrorState error={{ message: 'This listing was not found in your account.' }} />;
  return (
    <ListingForm
      key={id || 'new'}
      editing={Boolean(id)}
      initial={existing.data || null}
      onCancel={() => navigate(id ? '/my-listings' : '/')}
      onSubmit={async (payload) => {
        const saved = await api.saveListing(id, payload);
        toast.success(id ? 'Listing updated.' : 'Your property is posted! Tenants and buyers can now contact you.');
        navigate(payload.status === 'active' ? `/property/${saved}` : '/my-listings');
      }}
    />
  );
}

export default function Post({ params }) {
  const id = params.id || null;
  return (
    <SignInGate icon="plusCircle" title="Post your property for FREE" text="Sign in with your mobile number to post. Tenants and buyers will contact you directly — no brokers.">
      <div className="page-body">
        <div className="container">
          <div className="page-head">
            <div>
              <h1>{id ? 'Edit your property' : 'Post your property — FREE'}</h1>
              <p>{id ? 'Changes show on DC immediately.' : 'Rent out, sell, PG/hostel or flatmates — residential, commercial or plots. Takes about 3 minutes.'}</p>
            </div>
            {!id ? (
              <span className="badge green" style={{ padding: '6px 12px' }}>
                <Icon name="checkCircle" size="sm" /> Zero brokerage · Free forever
              </span>
            ) : null}
          </div>
          <Editor id={id} />
        </div>
      </div>
    </SignInGate>
  );
}
