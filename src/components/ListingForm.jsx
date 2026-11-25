/**
 * Website posting form — an owner posting their own property.
 *
 * All the questions live in `PostingForm`, which reads them from
 * `lib/listingSchema.js`: the same list the Flutter app asks. This file only
 * supplies what is specific to the public site — the photo uploader, the
 * owner's declaration, and the local draft.
 */

import { Checkbox } from './ui';
import PostingForm from './PostingForm';
import * as api from '../lib/api';

const DRAFT_KEY = 'dc-web-draft';

export default function ListingForm({ initial, editing = false, onSubmit, onCancel }) {
  return (
    <PostingForm
      initial={initial}
      editing={editing}
      onSubmit={onSubmit}
      onCancel={onCancel}
      draftKey={DRAFT_KEY}
      uploadPhoto={(file) => api.uploadPhoto(file)}
      friendly={api.friendly}
      submitLabel="Post property — FREE"
      photoNote="Clear, bright photos of every room get the most enquiries."
      declaration={({ confirmed, setConfirmed }) => (
        <Checkbox checked={confirmed} onChange={setConfirmed}>
          <span className="small">
            I am the owner of this property or authorised by the owner. I am not a broker, and the details and photos are
            genuine. I agree to DC’s{' '}
            <a className="link" href="#/terms" target="_blank" rel="noreferrer">
              Terms
            </a>
            .
          </span>
        </Checkbox>
      )}
    />
  );
}
