import { useState } from 'react';
import { Avatar, Badge, Button, Card, ErrorState, Field, Input, Loader, PhoneInput, Select, useConfirm, useToast } from '../components/ui';
import { api } from '../lib/api';
import { useAdmin } from '../lib/admin';
import { useAsync } from '../lib/hooks';
import { ROLE_LABEL, displayName, localPhone, phoneText, timeAgo } from '../lib/format';

const ROLES = [
  { value: 'agent', label: 'Field agent', text: 'Can only use “Post for owner”: create owners and post / edit / pause their listings.' },
  { value: 'admin', label: 'Admin', text: 'Everything except managing the team and deleting accounts.' },
  { value: 'super_admin', label: 'Super admin', text: 'Full access, including team roles and permanent account deletion.' },
];

export default function Team() {
  const { can, me } = useAdmin();
  const toast = useToast();
  const confirm = useConfirm();
  const { data, error, loading, reload } = useAsync(() => api.team(), []);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('agent');
  const [busy, setBusy] = useState(false);
  const isSuper = can('super_admin');

  const add = async () => {
    const local = localPhone(phone);
    if (!local) return toast.error('Enter a valid mobile number.');
    setBusy(true);
    try {
      await api.addTeamMember({ phone: local, name: name.trim(), role });
      toast.success(`${name.trim() || 'Member'} added as ${ROLE_LABEL[role]}. They sign in here with OTP.`);
      setPhone('');
      setName('');
      reload();
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  const change = async (m, next) => {
    const removing = next === 'none';
    const ok = await confirm({
      title: removing ? `Remove ${displayName(m.user)} from the team?` : `Change role to ${ROLE_LABEL[next]}?`,
      message: removing ? 'They lose admin access immediately. Their Never Commission app account stays.' : ROLES.find((r) => r.value === next)?.text,
      confirmText: removing ? 'Remove' : 'Change role',
      danger: removing,
    });
    if (!ok) return;
    try {
      await api.setRole(m.user.id, next);
      toast.success('Team updated');
      reload();
    } catch (e) {
      toast.error(e);
    }
  };

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>Admin team</h1>
          <p>People who can sign in to this panel. Everyone signs in with their own mobile number and OTP.</p>
        </div>
      </div>
      <div className="grid g3">
        <Card className="span2" title="Members" pad={false}>
          {loading && !data ? (
            <Loader />
          ) : error ? (
            <div className="card-body">
              <ErrorState error={error} onRetry={reload} />
            </div>
          ) : (
            (data || []).map((m) => (
              <div key={m.user.id} className="list-row" style={{ cursor: 'default' }}>
                <Avatar name={displayName(m.user)} seed={m.user.id} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="row wrap" style={{ gap: 6 }}>
                    <b>{displayName(m.user)}</b>
                    {m.is_me ? <Badge tone="blue">You</Badge> : null}
                  </div>
                  <div className="small muted">
                    {phoneText(m.user.phone)} · {m.last_sign_in_at ? `active ${timeAgo(m.last_sign_in_at)}` : 'never signed in'}
                    {m.added_by ? ` · added by ${displayName(m.added_by)}` : ''}
                  </div>
                </div>
                {isSuper ? (
                  <div className="row">
                    <Select value={m.role} onChange={(v) => change(m, v)} options={ROLES.map((r) => ({ value: r.value, label: r.label }))} style={{ width: 150 }} />
                    <Button size="sm" variant="danger" icon="x" disabled={m.user.id === me.user_id} onClick={() => change(m, 'none')} title="Remove from team" />
                  </div>
                ) : (
                  <Badge tone="dark">{ROLE_LABEL[m.role]}</Badge>
                )}
              </div>
            ))
          )}
        </Card>
        <div className="stack">
          {isSuper ? (
            <Card title="Add a team member">
              <div className="stack">
                <Field label="Mobile number">
                  <PhoneInput value={phone} onChange={setPhone} />
                </Field>
                <Field label="Name" hint="Used if they don’t have a Never Commission account yet.">
                  <Input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
                </Field>
                <Field label="Role">
                  <Select value={role} onChange={setRole} options={ROLES.map((r) => ({ value: r.value, label: r.label }))} />
                </Field>
                <p className="tiny muted">{ROLES.find((r) => r.value === role)?.text}</p>
                <Button variant="primary" icon="userPlus" loading={busy} onClick={add}>
                  Add to team
                </Button>
              </div>
            </Card>
          ) : (
            <Card>
              <p className="small muted">Only a super admin can add or remove team members.</p>
            </Card>
          )}
          <Card title="Roles">
            <div className="stack">
              {ROLES.map((r) => (
                <div key={r.value}>
                  <b className="small">{r.label}</b>
                  <div className="tiny muted">{r.text}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
