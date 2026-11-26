import { Button, useConfirm, useToast } from './ui';
import { api } from '../lib/api';
import { isSale, listingHeadline } from '../lib/format';
import { navigate } from '../lib/router';

/** Status changes and deletes with the right confirmation + owner notification, shared by every page. */
export function useListingActions(onDone) {
  const confirm = useConfirm();
  const toast = useToast();

  const setStatus = async (items, status) => {
    const list = Array.isArray(items) ? items : [items];
    const one = list.length === 1 ? list[0] : null;
    const names = one ? `“${listingHeadline(one)}”` : `${list.length} listings`;
    const copy = {
      active: { title: 'Make live?', text: `${names} will be visible to seekers again.`, button: 'Make live' },
      paused: { title: 'Pause listing?', text: `${names} will be hidden from seekers. The owner can see it in My Listings.`, button: 'Pause' },
      closed: {
        title: one ? (isSale(one) ? 'Mark as sold?' : 'Mark as rented out?') : 'Mark as rented / sold?',
        text: `${names} will move to Rented / Sold and stop showing to seekers.`,
        button: one ? (isSale(one) ? 'Mark sold' : 'Mark rented') : 'Mark rented / sold',
      },
    }[status];
    const answer = await confirm({
      title: copy.title,
      message: `${copy.text}\nThe owner gets an in-app notification.`,
      confirmText: copy.button,
      input: { label: 'Reason shown to the owner (optional)', placeholder: status === 'paused' ? 'e.g. Photos need to be updated' : '' },
    });
    if (!answer) return false;
    try {
      const changed = await api.setStatus(list.map((p) => p.id), status, answer.value);
      toast.success(changed ? `${changed} listing${changed === 1 ? '' : 's'} updated` : 'No change needed');
      onDone?.();
      return true;
    } catch (e) {
      toast.error(e);
      return false;
    }
  };

  const remove = async (items) => {
    const list = Array.isArray(items) ? items : [items];
    const answer = await confirm({
      title: list.length === 1 ? 'Delete this listing?' : `Delete ${list.length} listings?`,
      message:
        'This permanently removes the listing, its photos, chats, visit requests and saves. This cannot be undone.\nTip: use Pause if you might need it again.',
      confirmText: 'Delete permanently',
      danger: true,
      input: { label: 'Reason shown to the owner', placeholder: 'e.g. Duplicate listing / owner asked to remove', required: true },
    });
    if (!answer) return false;
    try {
      const result = await api.deleteListings(list.map((p) => p.id), answer.value);
      toast.success(`${result?.deleted ?? 0} listing${result?.deleted === 1 ? '' : 's'} deleted`);
      onDone?.();
      return true;
    } catch (e) {
      toast.error(e);
      return false;
    }
  };

  return { setStatus, remove };
}

/** Compact action row for a listing card. */
export function ListingCardActions({ p, actions, ownerId }) {
  return (
    <>
      <Button size="sm" icon="edit" onClick={() => navigate(`/owners/${ownerId || p.owner_id}/edit/${p.id}`)}>
        Edit
      </Button>
      {p.status === 'active' ? (
        <Button size="sm" icon="pause" onClick={() => actions.setStatus(p, 'paused')}>
          Pause
        </Button>
      ) : (
        <Button size="sm" icon="play" variant="soft" onClick={() => actions.setStatus(p, 'active')}>
          Make live
        </Button>
      )}
      {p.status !== 'closed' ? (
        <Button size="sm" icon="check" onClick={() => actions.setStatus(p, 'closed')}>
          {isSale(p) ? 'Sold' : 'Rented'}
        </Button>
      ) : null}
      <Button size="sm" variant="danger" icon="trash" onClick={() => actions.remove(p)} title="Delete listing" />
    </>
  );
}
