import Icon from './Icon';
import { Button, Card } from './ui';
import { useSession } from '../lib/session';

/** Shown in place of a members-only page when nobody is signed in. */
export default function SignInGate({ icon = 'lock', title, text, children }) {
  const { uid, requireAuth } = useSession();
  if (uid) return children;
  return (
    <div className="page-body">
      <div className="container" style={{ maxWidth: 560 }}>
        <Card>
          <div className="empty">
            <div className="empty-icon">
              <Icon name={icon} size="lg" />
            </div>
            <h3>{title}</h3>
            <p>{text}</p>
            <Button variant="primary" size="lg" icon="login" onClick={() => requireAuth(title)}>
              Login / Sign up with OTP
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
