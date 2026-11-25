import { useEffect } from 'react';
import { BackToTop, Footer, MobileNav, SiteHeader } from './components/Layout';
import LoginModal from './components/LoginModal';
import { Button, Card, Empty } from './components/ui';
import { match, navigate, useRoute } from './lib/router';
import { configured } from './lib/supabase';
import Home from './pages/Home';
import Search, { branchTitle } from './pages/Search';
import Property from './pages/Property';
import Post from './pages/Post';
import MyListings from './pages/MyListings';
import Shortlist from './pages/Shortlist';
import Chats from './pages/Chats';
import Visits from './pages/Visits';
import Notifications from './pages/Notifications';
import Account from './pages/Account';
import Services from './pages/Services';
import Help from './pages/Help';
import Tools from './pages/Tools';
import { About, Privacy, Terms } from './pages/Legal';
import { filterFromQuery } from './lib/api';

const ROUTES = [
  ['/', Home, 'DC — Zero Brokerage Property in Chennai | Rent, Buy, PG, Flatmates'],
  ['/search', Search, null],
  ['/property/:id', Property, null],
  ['/post', Post, 'Post Free Property Ad | DC'],
  ['/post/:id', Post, 'Edit property | DC'],
  ['/my-listings', MyListings, 'My listings | DC'],
  ['/shortlist', Shortlist, 'Shortlisted properties | DC'],
  ['/chats', Chats, 'Chats | DC'],
  ['/chats/:id', Chats, 'Chats | DC'],
  ['/visits', Visits, 'Visits | DC'],
  ['/notifications', Notifications, 'Notifications | DC'],
  ['/account', Account, 'My account | DC'],
  ['/alerts', Account, 'Property alerts | DC'],
  ['/services', Services, 'Home services in Chennai | DC'],
  ['/help', Help, 'Help & support | DC'],
  ['/tools', Tools, 'EMI & area calculator | DC'],
  ['/terms', Terms, 'Terms & conditions | DC'],
  ['/privacy', Privacy, 'Privacy policy | DC'],
  ['/about', About, 'About DC'],
];

function NotFound() {
  return (
    <div className="page-body">
      <div className="container" style={{ maxWidth: 560 }}>
        <Card>
          <Empty icon="search" title="Page not found" text="The link may be old or mistyped." action={<Button variant="primary" onClick={() => navigate('/')}>Go to home</Button>} />
        </Card>
      </div>
    </div>
  );
}

function Setup() {
  return (
    <div className="full-center">
      <Card>
        <h2>DC website setup</h2>
        <p className="muted" style={{ marginTop: 8 }}>Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the .env file, then rebuild.</p>
      </Card>
    </div>
  );
}

export default function App() {
  const { path, query } = useRoute();
  let page = <NotFound />;
  let title = 'DC';
  for (const [pattern, Component, label] of ROUTES) {
    const params = match(pattern, path);
    if (params) {
      page = <Component params={params} query={query} path={path} />;
      title = label;
      break;
    }
  }
  useEffect(() => {
    if (path === '/search') {
      const f = filterFromQuery(query);
      document.title = `${branchTitle(f)} in ${f.locality ? `${f.locality}, ` : ''}Chennai — zero brokerage | DC`;
    } else if (title) document.title = title;
  }, [path, query, title]);

  if (!configured) return <Setup />;
  const full = path.startsWith('/chats');
  return (
    <div className="page">
      <SiteHeader path={path} query={query} />
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>{page}</main>
      {!full ? <Footer /> : null}
      <MobileNav path={path} />
      <LoginModal />
      <BackToTop />
    </div>
  );
}
