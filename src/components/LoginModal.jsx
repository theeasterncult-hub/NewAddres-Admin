import { useEffect, useState } from 'react';
import Icon from './Icon';
import { Button, Checkbox, Field, Input, Modal, PhoneInput } from './ui';
import { auth, IS_PREVIEW } from '../lib/supabase';
import { useSession } from '../lib/session';
import * as api from '../lib/api';
import { localPhone, phoneText } from '../lib/format';

/** Phone + OTP sign-in (same account as the DC app), then a one-time name step. */
export default function LoginModal() {
  const { login, finishLogin, refreshProfile, refreshShortlist, refreshCounts } = useSession();
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [agree, setAgree] = useState(false);
  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wait, setWait] = useState(0);
  const open = Boolean(login);

  useEffect(() => {
    if (open) {
      setStep('phone');
      setOtp('');
      setError('');
    }
  }, [open]);
  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const local = localPhone(phone);
  const send = async (e) => {
    e?.preventDefault();
    if (!local) return setError('Enter a valid 10-digit mobile number.');
    if (!agree) return setError('Please accept the Terms and Privacy Policy to continue.');
    setBusy(true);
    setError('');
    try {
      await auth.sendOtp(`+91${local}`);
      setStep('otp');
      setWait(30);
    } catch (err) {
      setError(api.friendly(err));
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  const verify = async (e) => {
    e?.preventDefault();
    if (!/^\d{6}$/.test(otp)) return setError('Enter the 6-digit OTP.');
    setBusy(true);
    setError('');
    try {
      await auth.verifyOtp(`+91${local}`, otp);
      const profile = await refreshProfile();
      refreshShortlist();
      refreshCounts();
      if (!String(profile?.name || '').trim()) setStep('name');
      else finishLogin(true);
    } catch (err) {
      setError(api.friendly(err));
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  const saveName = async (e) => {
    e?.preventDefault();
    if (name.trim().length < 2) return setError('Enter your name.');
    setBusy(true);
    try {
      await api.saveProfile(name);
      await refreshProfile();
      finishLogin(true);
    } catch (err) {
      setError(api.friendly(err));
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  return (
    <Modal open={open} onClose={() => (step === 'name' ? finishLogin(true) : finishLogin(false))} title={step === 'name' ? 'One last step' : 'Login / Sign up'}>
      <div className="stack">
        <div style={{ textAlign: 'center' }}>
          <div className="signin-art">
            <Icon name={step === 'name' ? 'user' : step === 'otp' ? 'lock' : 'smartphone'} size="lg" />
          </div>
          <div className="semibold" style={{ fontSize: 16 }}>
            {step === 'phone' ? login?.reason || 'Sign in to continue' : step === 'otp' ? `Enter the OTP sent to ${phoneText(`91${local}`)}` : 'What should owners call you?'}
          </div>
          <p className="small muted" style={{ marginTop: 4 }}>
            {step === 'phone'
              ? 'Use the same number as your DC app. New here? We’ll create your account.'
              : step === 'otp'
                ? 'The 6-digit code arrives by SMS in a few seconds.'
                : 'Your first name is shown to owners and seekers you contact.'}
          </p>
        </div>

        {step === 'phone' ? (
          <form className="stack" onSubmit={send}>
            <Field label="Mobile number">
              <PhoneInput value={phone} onChange={setPhone} autoFocus />
            </Field>
            <Checkbox checked={agree} onChange={setAgree}>
              <span className="small">
                I am 18 or older and agree to the{' '}
                <a className="link" href="#/terms" onClick={() => finishLogin(false)}>Terms</a> and{' '}
                <a className="link" href="#/privacy" onClick={() => finishLogin(false)}>Privacy Policy</a>. I won’t post scams or content I don’t have
                permission to share.
              </span>
            </Checkbox>
            {error ? <div className="field-error">{error}</div> : null}
            <Button type="submit" variant="primary" size="lg" block loading={busy}>
              Get OTP
            </Button>
          </form>
        ) : null}

        {step === 'otp' ? (
          <form className="stack" onSubmit={verify}>
            <Input className="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus value={otp} placeholder="••••••" onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} />
            {IS_PREVIEW ? <div className="tiny muted" style={{ textAlign: 'center' }}>Preview: use OTP 123456</div> : null}
            {error ? <div className="field-error">{error}</div> : null}
            <Button type="submit" variant="primary" size="lg" block loading={busy}>
              Verify & continue
            </Button>
            <div className="row between small">
              <span className="link" onClick={() => setStep('phone')}>Change number</span>
              {wait > 0 ? <span className="muted">Resend in {wait}s</span> : <span className="link" onClick={send}>Resend OTP</span>}
            </div>
          </form>
        ) : null}

        {step === 'name' ? (
          <form className="stack" onSubmit={saveName}>
            <Field label="Your name">
              <Input value={name} maxLength={80} autoFocus placeholder="e.g. Priya Raman" onChange={(e) => setName(e.target.value)} />
            </Field>
            {error ? <div className="field-error">{error}</div> : null}
            <Button type="submit" variant="primary" size="lg" block loading={busy}>
              Continue
            </Button>
          </form>
        ) : null}
        <p className="tiny muted" style={{ textAlign: 'center' }}>DC never asks for your OTP on a call. Never share it.</p>
      </div>
    </Modal>
  );
}
