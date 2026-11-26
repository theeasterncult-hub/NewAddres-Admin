import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import { Button, Field, Input, PhoneInput } from '../components/ui';
import { supabase } from '../lib/supabase';
import { localPhone, phoneText } from '../lib/format';

export default function Login() {
  const [phone, setPhone] = useState('');
  const [sentTo, setSentTo] = useState(null);
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const send = async (e) => {
    e?.preventDefault();
    const local = localPhone(phone);
    if (!local) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setBusy(true);
    setError('');
    const { error: err } = await supabase.auth.signInWithOtp({ phone: `+91${local}` });
    setBusy(false);
    if (err) {
      setError(err.message || 'Could not send the OTP. Try again.');
      return;
    }
    setSentTo(`+91${local}`);
    setOtp('');
    setWait(30);
  };

  const verify = async (e) => {
    e?.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the 6-digit OTP.');
      return;
    }
    setBusy(true);
    setError('');
    const { error: err } = await supabase.auth.verifyOtp({ phone: sentTo, token: otp, type: 'sms' });
    setBusy(false);
    if (err) setError(/expired|invalid/i.test(err.message) ? 'That OTP is wrong or expired. Request a new one.' : err.message);
  };

  return (
    <div className="login">
      <div className="login-art">
        <div className="row" style={{ position: 'relative', zIndex: 1 }}>
          <span className="brand-mark">Never Commission</span>
          <div>
            <div className="brand-name">Never Commission Admin</div>
            <div className="brand-sub">Chennai · Zero brokerage</div>
          </div>
        </div>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h1>Run Never Commission from one place.</h1>
          <p>Post properties for owners with just their mobile number, moderate listings, answer support and keep Chennai’s homes broker-free.</p>
          <div className="login-points">
            <div>
              <Icon name="plusCircle" /> Post for any owner — no OTP needed from them
            </div>
            <div>
              <Icon name="shield" /> Reports, support and safety in one inbox
            </div>
            <div>
              <Icon name="activity" /> Every admin action is logged
            </div>
          </div>
        </div>
        <div className="tiny" style={{ color: '#8b93a3', position: 'relative', zIndex: 1 }}>
          For Never Commission team members only. Access is restricted to approved mobile numbers.
        </div>
      </div>

      <div className="login-form">
        <div className="login-card card card-pad stack" style={{ padding: 28 }}>
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 700 }}>{sentTo ? 'Enter OTP' : 'Admin sign in'}</h2>
            <p className="muted" style={{ marginTop: 4 }}>
              {sentTo ? `We sent a 6-digit code to ${phoneText(sentTo)}.` : 'Use the mobile number registered as a Never Commission admin.'}
            </p>
          </div>
          {!sentTo ? (
            <form className="stack" onSubmit={send}>
              <Field label="Mobile number">
                <PhoneInput value={phone} onChange={setPhone} autoFocus />
              </Field>
              {error ? <div className="field-error">{error}</div> : null}
              <Button type="submit" variant="primary" size="lg" block loading={busy}>
                Send OTP
              </Button>
            </form>
          ) : (
            <form className="stack" onSubmit={verify}>
              <Field label="One-time password">
                <Input className="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} />
              </Field>
              {error ? <div className="field-error">{error}</div> : null}
              <Button type="submit" variant="primary" size="lg" block loading={busy}>
                Verify & sign in
              </Button>
              <div className="row between small">
                <span className="link" onClick={() => setSentTo(null)}>
                  Change number
                </span>
                {wait > 0 ? <span className="muted">Resend in {wait}s</span> : <span className="link" onClick={send}>Resend OTP</span>}
              </div>
            </form>
          )}
          <p className="tiny muted">Never share an OTP. Never Commission staff will never ask for it.</p>
        </div>
      </div>
    </div>
  );
}
