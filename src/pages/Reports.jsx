import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import { Badge, Button, Card, Checkbox, Empty, ErrorState, Loader, Pagination, Person, Tabs, useConfirm, useToast } from '../components/ui';
import { api } from '../lib/api';
import { useAdmin } from '../lib/admin';
import { useAsync } from '../lib/hooks';
import { navigate } from '../lib/router';
import { STATUS, adBadge, dateTimeText, displayName, inr, timeAgo } from '../lib/format';

const LIMIT = 20;

export default function Reports() {
  const { refreshCounts } = useAdmin();
  const toast = useToast();
  const confirm = useConfirm();
  const [status, setStatus] = useState('open');
  const [offset, setOffset] = useState(0);
  const [notify, setNotify] = useState(true);
  const { data, error, loading, reload } = useAsync(() => api.reports(status, offset, LIMIT), [status, offset]);
  useEffect(() => setOffset(0), [status]);
  const rows = data?.rows || [];

  const done = () => {
    reload();
    refreshCounts();
  };

  const resolve = async (r, next, listingAction) => {
    const title =
      listingAction === 'pause' ? 'Pause listing and resolve?' : listingAction === 'delete' ? 'Delete listing and resolve?' : next === 'dismissed' ? 'Dismiss report?' : 'Reopen report?';
    const answer = await confirm({
      title,
      message:
        listingAction === 'delete'
          ? 'The listing, its chats and photos are permanently deleted. The owner is told why.'
          : listingAction === 'pause'
            ? 'The listing is hidden from seekers and the owner is told why. You can make it live again later.'
            : notify
              ? 'The reporter gets an in-app update.'
              : '',
      confirmText: listingAction === 'delete' ? 'Delete & resolve' : listingAction === 'pause' ? 'Pause & resolve' : 'Confirm',
      danger: listingAction === 'delete',
      input:
        listingAction
          ? { label: 'Reason shown to the owner', required: true, placeholder: 'e.g. Wrong price / broker listing / fake photos' }
          : { label: 'Internal note (optional)' },
    });
    if (!answer) return;
    try {
      if (r.property && listingAction === 'pause') await api.setStatus([r.property.id], 'paused', answer.value, true);
      await api.resolveReports([r.id], next, answer.value, notify);
      if (r.property && listingAction === 'delete') await api.deleteListings([r.property.id], answer.value);
      toast.success('Report updated');
      done();
    } catch (e) {
      toast.error(e);
    }
  };

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>Reports</h1>
          <p>Listings that members reported as fake, broker-posted, wrong or unsafe. Review daily.</p>
        </div>
        <Checkbox checked={notify} onChange={setNotify}>
          <span className="small">Send the reporter an update</span>
        </Checkbox>
      </div>
      <Tabs
        value={status}
        onChange={setStatus}
        items={[
          { value: 'open', label: 'Open' },
          { value: 'actioned', label: 'Actioned' },
          { value: 'dismissed', label: 'Dismissed' },
          { value: '', label: 'All' },
        ]}
      />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !data ? (
        <Loader />
      ) : rows.length === 0 ? (
        <Card>
          <Empty icon="checkCircle" title={status === 'open' ? 'No open reports' : 'Nothing here'} text={status === 'open' ? 'All clear. Members’ reports will appear here.' : undefined} />
        </Card>
      ) : (
        <div className="stack">
          {rows.map((r) => {
            const p = r.property;
            return (
              <Card key={r.id} pad={false}>
                <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: 16 }}>
                  <div className="stack sm">
                    <div className="row wrap" style={{ gap: 6 }}>
                      <Badge tone={r.status === 'open' ? 'red' : r.status === 'actioned' ? 'green' : ''} dot>
                        {r.status}
                      </Badge>
                      {r.property_reports > 1 ? <Badge tone="amber">{r.property_reports} reports on this listing</Badge> : null}
                      <span className="tiny muted">{dateTimeText(r.created_at)}</span>
                    </div>
                    <div className="pre" style={{ fontSize: 14.5, fontWeight: 500 }}>
                      “{r.reason}”
                    </div>
                    <div className="row wrap small muted" style={{ gap: 16 }}>
                      <span>Reported by</span>
                      <Person person={r.reporter} onClick={() => navigate(`/users/${r.reporter?.id}`)} />
                    </div>
                    {r.admin_note || r.resolved_by ? (
                      <div className="tiny muted">
                        {r.resolved_by ? `Resolved by ${displayName(r.resolved_by)} ${timeAgo(r.resolved_at)}` : ''}
                        {r.admin_note ? ` · Note: ${r.admin_note}` : ''}
                      </div>
                    ) : null}
                  </div>
                  {p ? (
                    <div className="row" style={{ alignItems: 'flex-start', cursor: 'pointer', maxWidth: 360 }} onClick={() => navigate(`/listings/${p.id}`)}>
                      {p.image ? <img className="thumb" src={p.image} alt="" /> : <div className="thumb-ph"><Icon name="home" /></div>}
                      <div style={{ minWidth: 0 }}>
                        <div className="semibold ellipsis">{p.title}</div>
                        <div className="tiny muted">
                          {adBadge(p)} · {p.locality} · {inr(p.price)}
                        </div>
                        <div className="row" style={{ gap: 6, marginTop: 4 }}>
                          <Badge tone={STATUS[p.status]?.tone} dot>
                            {STATUS[p.status]?.label}
                          </Badge>
                          <span className="tiny muted">Owner: {displayName(p.owner)}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <span className="muted small">Listing deleted</span>
                  )}
                </div>
                <div className="pcard-actions">
                  {r.status === 'open' ? (
                    <>
                      {p && p.status === 'active' ? (
                        <Button size="sm" variant="soft" icon="pause" onClick={() => resolve(r, 'actioned', 'pause')}>
                          Pause listing & resolve
                        </Button>
                      ) : null}
                      {p ? (
                        <Button size="sm" variant="danger" icon="trash" onClick={() => resolve(r, 'actioned', 'delete')}>
                          Delete listing
                        </Button>
                      ) : null}
                      <Button size="sm" icon="check" onClick={() => resolve(r, 'actioned')}>
                        Mark actioned
                      </Button>
                      <Button size="sm" icon="x" onClick={() => resolve(r, 'dismissed')}>
                        Dismiss
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" icon="refresh" onClick={() => resolve(r, 'open')}>
                      Reopen
                    </Button>
                  )}
                  {p ? (
                    <Button size="sm" icon="external" onClick={() => navigate(`/listings/${p.id}`)}>
                      Open listing
                    </Button>
                  ) : null}
                </div>
              </Card>
            );
          })}
          {data?.total > LIMIT ? (
            <Card pad={false}>
              <Pagination total={data.total} limit={LIMIT} offset={offset} onChange={setOffset} />
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}
