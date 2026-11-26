/**
 * Admin posting form — a Never Commission team member posting on behalf of an owner.
 *
 * All the questions live in `PostingForm`, which reads them from
 * `lib/listingSchema.js`: the same list the Flutter app and the website ask.
 * This file only supplies what is specific to the admin panel — the owner card,
 * the owner's photo folder, the internal note and the team declaration.
 */

import { useState } from 'react';
import Icon from './Icon';
import PostingForm from './PostingForm';
import { Avatar, Badge, Checkbox, Field, Input } from './ui';
import { api } from '../lib/api';
import { displayName, phoneText } from '../lib/format';

export default function ListingForm({ owner, initial, editing = false, onSubmit, onCancel }) {
  const [note, setNote] = useState('');
  const first = displayName(owner).split(' ')[0];

  return (
    <PostingForm
      initial={initial}
      editing={editing}
      onCancel={onCancel}
      onSubmit={(row) => onSubmit(row, note.trim())}
      uploadPhoto={(file) => api.uploadPhoto(owner.id, file)}
      friendly={(e) => (typeof e === 'string' ? e : e?.message || 'Something went wrong.')}
      submitLabel={`Publish for ${first}`}
      zeroStrip="Never Commission charges ₹0 brokerage. Seekers connect directly with the owner."
      photoNote="Photos are resized to 1600px like the app and saved in the owner’s folder."
      ownerCard={
        <div className="card row" style={{ gap: 10, alignItems: 'center', padding: 12 }}>
          <Avatar name={displayName(owner)} seed={owner.id} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="semibold ellipsis">{displayName(owner)}</div>
            <div className="small muted">{phoneText(owner.phone)}</div>
          </div>
          <Badge tone="violet">Owner</Badge>
        </div>
      }
      publishExtra={
        <Field label="Internal note (optional)" hint="Only the Never Commission team sees this, e.g. “Owner confirmed on call, 13 Nov”.">
          <Input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
        </Field>
      }
      declaration={({ confirmed, setConfirmed }) => (
        <Checkbox checked={confirmed} onChange={setConfirmed}>
          <span className="small">
            <Icon name="shield" size="sm" /> I confirmed with <b>{displayName(owner)}</b> that they own this property, agree
            to list it on Never Commission, and that Never Commission charges ₹0 brokerage.
          </span>
        </Checkbox>
      )}
    />
  );
}
