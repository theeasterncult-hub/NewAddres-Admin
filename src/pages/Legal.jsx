import policies from '../content/policies.json';
import { Button, Card } from '../components/ui';
import { navigate } from '../lib/router';
import { SUPPORT_EMAIL, SUPPORT_PHONES } from '../lib/config';

function Policy({ sections }) {
  const [[title, intro], ...rest] = sections;
  return (
    <div className="page-body">
      <div className="container">
        <Card>
          <div className="prose">
            <h1 style={{ fontSize: 26 }}>{title}</h1>
            <p className="small muted">{intro}</p>
            {rest.map(([h, body]) => (
              <section key={h}>
                <h2>{h}</h2>
                <p>{body}</p>
              </section>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export const Terms = () => <Policy sections={policies.terms} />;
export const Privacy = () => <Policy sections={policies.privacy} />;

export function About() {
  return (
    <div className="page-body">
      <div className="container" style={{ maxWidth: 860 }}>
        <Card>
          <div className="prose">
            <h1 style={{ fontSize: 26 }}>About DC</h1>
            <p>
              DC is a Chennai-only property platform with one rule: no brokers. Owners post homes, PGs, flatmate rooms, offices, shops and plots for free, and
              tenants and buyers contact them directly by chat, call or visit request. Everyone signs in with an OTP-verified mobile number, and members can
              report anyone who breaks the rules.
            </p>
            <h2>What we offer</h2>
            <p>Rent · Buy · PG & hostels · Flatmates · Commercial rent and sale · Plots — across 90+ Chennai localities, on the web and the DC Android app.</p>
            <h2>Contact</h2>
            <p>
              {SUPPORT_EMAIL}
              {'\n'}
              {SUPPORT_PHONES.join(' · ')}
            </p>
          </div>
          <div style={{ marginTop: 18 }}>
            <Button variant="primary" onClick={() => navigate('/post')}>Post Free Property Ad</Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
