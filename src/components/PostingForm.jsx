/**
 * The posting form, shared byte-for-byte by the website and the admin panel.
 *
 * Every question comes from `lib/listingSchema.js`, which is the same list the
 * Flutter app asks. Nothing is hard-coded here, so a field added to the schema
 * shows up in both places at once and neither can drift from the app.
 *
 * What differs between the two apps is passed in as props: who uploads the
 * photo, what the declaration says, and anything extra in the publish card.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon';
import PropertyCard from './PropertyCard';
import { Button, Card, Chips, Field, Input, Pills, Select, Switch, Textarea, useToast } from './ui';
import {
  AD_LABEL, CATEGORIES, CATEGORY_META, DESC_MAX, STEP_TITLES, LOCALITIES, MAX_PHOTOS, SECTIONS, TITLE_MAX,
  adTypes, amenitiesFor, emptyState, flowFor, fieldsFor, previewOf, purposeFor, rowFrom,
  sectionIdFor, stateFromRow, suggestTitle, validateForm, withBranch,
} from '../lib/listingForm';

/* ── One schema field ───────────────────────────────────────────────── */

function SchemaField({ field, value, error, onChange }) {
  const common = { label: field.label, required: field.required, error, hint: field.help || undefined };

  if (field.bool) {
    return (
      <div className="field">
        <Switch label={field.label} checked={Boolean(value)} onChange={onChange} />
        {field.help ? <span className="field-hint">{field.help}</span> : null}
      </div>
    );
  }
  if (field.time) {
    return (
      <Field {...common}>
        <Input type="time" value={value || ''} invalid={Boolean(error)} onChange={(e) => onChange(e.target.value)} />
      </Field>
    );
  }
  if (field.date) {
    return (
      <Field {...common}>
        <Input type="date" value={value || ''} invalid={Boolean(error)} onChange={(e) => onChange(e.target.value)} />
      </Field>
    );
  }
  if (field.multi) {
    return (
      <Field {...common} className="full">
        <Chips options={field.options || []} value={Array.isArray(value) ? value : []} onChange={onChange} />
      </Field>
    );
  }
  if (field.options) {
    const short = field.options.length <= 4 && field.options.every((o) => String(o).length <= 16);
    return (
      <Field {...common} className={short ? 'full' : ''}>
        {short ? (
          <Pills options={field.options} value={value || ''} onChange={onChange} size="sm" />
        ) : (
          <Select
            value={value || ''}
            onChange={onChange}
            options={field.options}
            placeholder={field.required ? 'Select…' : 'Not specified'}
            invalid={Boolean(error)}
          />
        )}
      </Field>
    );
  }
  if (field.key === 'locality') {
    return (
      <Field {...common}>
        <Input
          list="dc-localities"
          value={value || ''}
          placeholder="Start typing, e.g. Velachery"
          invalid={Boolean(error)}
          onChange={(e) => onChange(e.target.value)}
        />
        <datalist id="dc-localities">
          {LOCALITIES.map((l) => (
            <option key={l} value={l} />
          ))}
        </datalist>
      </Field>
    );
  }
  return (
    <Field {...common}>
      <Input
        value={value ?? ''}
        inputMode={field.number ? 'numeric' : undefined}
        maxLength={field.number ? 12 : 200}
        invalid={Boolean(error)}
        onChange={(e) => onChange(field.number ? e.target.value.replace(/\D/g, '') : e.target.value)}
      />
    </Field>
  );
}

/* ── Photos ─────────────────────────────────────────────────────────── */

function Photos({ images, onChange, onBusy, uploadPhoto, friendly, note }) {
  const toast = useToast();
  const input = useRef(null);
  const [busy, setBusy] = useState(0);
  const [drag, setDrag] = useState(false);
  useEffect(() => onBusy(busy), [busy, onBusy]);

  const add = async (fileList) => {
    const files = [...(fileList || [])].filter((f) => f.type.startsWith('image/'));
    const room = MAX_PHOTOS - images.length;
    if (room <= 0) {
      toast.info(`A listing can have up to ${MAX_PHOTOS} photos.`);
      return;
    }
    const batch = files.slice(0, room);
    if (files.length > room) toast.info(`Only ${room} more photo${room === 1 ? '' : 's'} can be added (max ${MAX_PHOTOS}).`);
    setBusy((n) => n + batch.length);
    for (const file of batch) {
      try {
        const url = await uploadPhoto(file);
        onChange((prev) => (prev.length >= MAX_PHOTOS ? prev : [...prev, url]));
      } catch (e) {
        toast.error(friendly(e));
      } finally {
        setBusy((n) => n - 1);
      }
    }
  };
  const move = (from, to) =>
    onChange((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });

  return (
    <div className="stack">
      <div className="photos">
        {images.map((url, i) => (
          <div className="photo" key={url}>
            <img src={url} alt={`Photo ${i + 1}`} loading="lazy" />
            {i === 0 ? <span className="cover">Cover</span> : null}
            <div className="tools">
              {i > 0 ? (
                <button type="button" title="Make cover photo" onClick={() => move(i, 0)}>
                  <Icon name="star" size="sm" />
                </button>
              ) : null}
              {i > 0 ? (
                <button type="button" title="Move left" onClick={() => move(i, i - 1)}>
                  <Icon name="left" size="sm" />
                </button>
              ) : null}
              {i < images.length - 1 ? (
                <button type="button" title="Move right" onClick={() => move(i, i + 1)}>
                  <Icon name="right" size="sm" />
                </button>
              ) : null}
              <button type="button" title="Remove photo" onClick={() => onChange((prev) => prev.filter((u) => u !== url))}>
                <Icon name="trash" size="sm" />
              </button>
            </div>
          </div>
        ))}
        {Array.from({ length: busy }).map((_, i) => (
          <div className="photo" key={`busy-${i}`} style={{ display: 'grid', placeItems: 'center' }}>
            <span className="spinner dark" />
          </div>
        ))}
        {images.length + busy < MAX_PHOTOS ? (
          <div
            className={`dropzone ${drag ? 'drag' : ''}`}
            role="button"
            tabIndex={0}
            onClick={() => input.current?.click()}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              add(e.dataTransfer.files);
            }}
          >
            <Icon name="upload" size="lg" />
            <span className="semibold small">Add photos</span>
            <span className="tiny">Drag &amp; drop or click · JPG, PNG, WebP</span>
          </div>
        ) : null}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => {
          add(e.target.files);
          e.target.value = '';
        }}
      />
      <p className="tiny muted">
        {images.length}/{MAX_PHOTOS} photos. The first photo is the cover in the app. {note}
      </p>
    </div>
  );
}

const STEP_HINT = {
  1: 'The basics a seeker checks first.',
  2: 'Neighbourhood details only — share the door number privately when you arrange a visit.',
  3: 'Clear pricing means fewer pointless calls.',
};

/* ── The form ───────────────────────────────────────────────────────── */

export default function PostingForm({
  initial = null,
  editing = false,
  onSubmit,
  onCancel,
  uploadPhoto,
  friendly = (e) => e?.message || 'Something went wrong.',
  ownerCard = null,
  declaration = null,
  publishExtra = null,
  photoNote = 'Clear, bright photos of every room get the most enquiries.',
  submitLabel,
  draftKey = null,
  zeroStrip = 'Posting on DC is 100% free. Tenants and buyers contact you directly — no brokers.',
}) {
  const toast = useToast();
  const [state, setState] = useState(() => (initial ? stateFromRow(initial) : emptyState()));
  const [draft, setDraft] = useState(() => {
    if (editing || !draftKey) return null;
    try {
      return JSON.parse(localStorage.getItem(draftKey) || 'null');
    } catch {
      return null;
    }
  });
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [confirmed, setConfirmed] = useState(editing || !declaration);

  const flow = flowFor(state.category, state.adType);
  const purpose = purposeFor(state.category, state.adType);
  const fields = useMemo(() => fieldsFor(flow), [flow]);
  const amenities = useMemo(() => amenitiesFor(flow), [flow]);
  const errors = useMemo(() => validateForm(state), [state]);
  const preview = useMemo(() => previewOf(state), [state]);
  const errorMap = useMemo(() => {
    const m = {};
    for (const e of errors) if (!m[e.key]) m[e.key] = e.message;
    return m;
  }, [errors]);

  useEffect(() => {
    if (editing || draft || !draftKey) return undefined;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, JSON.stringify(state));
      } catch {
        /* no storage */
      }
    }, 600);
    return () => clearTimeout(t);
  }, [state, editing, draft, draftKey]);

  const values = state.values;
  const set = (key, value) => setState((s) => ({ ...s, values: { ...s.values, [key]: value } }));
  const errorFor = (key) => (showErrors ? errorMap[key] : undefined);
  const jump = (id) => document.getElementById(`sec-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const stepFields = (step) => fields.filter((f) => f.step === step);
  const sectionDone = (section) =>
    section === 'photos' ? values.images.length > 0 : !errors.some((e) => e.section === section);
  const visibleSections = SECTIONS.filter(
    (s) => s.step === 0 || s.step === 6 || s.step === 4 || stepFields(s.step).length > 0,
  );

  const submit = async () => {
    setShowErrors(true);
    if (errors.length) {
      jump(errors[0].section);
      toast.error(errors[0].message);
      return;
    }
    if (uploading) {
      toast.info('Please wait for the photos to finish uploading.');
      return;
    }
    if (!confirmed) {
      toast.error('Please confirm the declaration before posting.');
      jump('publish');
      return;
    }
    setSaving(true);
    try {
      await onSubmit(rowFrom(state));
      if (draftKey) {
        try {
          localStorage.removeItem(draftKey);
        } catch {
          /* ignore */
        }
      }
    } catch (e) {
      toast.error(friendly(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="editor">
      <div className="stack" style={{ gap: 18 }}>
        {draft ? (
          <div className="callout" style={{ alignItems: 'center' }}>
            <Icon name="fileText" />
            <span style={{ flex: 1 }}>You have an unfinished property ad saved on this device.</span>
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setState({ ...emptyState(), ...draft });
                setDraft(null);
              }}
            >
              Continue draft
            </Button>
            <Button
              size="sm"
              onClick={() => {
                try {
                  localStorage.removeItem(draftKey);
                } catch {
                  /* ignore */
                }
                setDraft(null);
              }}
            >
              Start fresh
            </Button>
          </div>
        ) : null}

        <div className="card" style={{ padding: 8, position: 'sticky', top: 76, zIndex: 5 }}>
          <div className="row wrap" style={{ gap: 4 }}>
            {visibleSections.map((s, i) => (
              <button key={s.id} type="button" className="btn btn-ghost btn-sm" onClick={() => jump(s.id)}>
                <span className={`section-num ${sectionDone(s.id) ? 'done' : ''}`} style={{ width: 22, height: 22, fontSize: 11 }}>
                  {sectionDone(s.id) ? <Icon name="check" size="sm" /> : i + 1}
                </span>
                {s.title}
              </button>
            ))}
          </div>
        </div>

        {/* What are you posting */}
        <Card id="sec-basics" className="section-card" title="What are you posting?" subtitle="Choose the category — the questions below are the same ones the app asks.">
          <div className="stack">
            <div className="callout brand">
              <Icon name="pin" />
              <span>
                <b>City: Chennai</b> · DC lists properties in Chennai only.
              </span>
            </div>
            <div className="segmented">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={state.category === c ? 'on' : ''}
                  onClick={() => setState((s) => withBranch(s, c, adTypes(c)[0]))}
                >
                  <Icon name={CATEGORY_META[c].icon} />
                  {CATEGORY_META[c].label}
                </button>
              ))}
            </div>
            <Field label="Listing for">
              <Pills
                options={adTypes(state.category).map((a) => ({ value: a, label: AD_LABEL[a] }))}
                value={state.adType}
                onChange={(a) => setState((s) => withBranch(s, s.category, a))}
              />
            </Field>
            <Field label="Listing title" required error={errorFor('title')} className="full" hint={`${(values.title || '').trim().length}/${TITLE_MAX}`}>
              <div className="row">
                <Input
                  value={values.title || ''}
                  maxLength={TITLE_MAX}
                  placeholder="e.g. 2 BHK flat near Velachery MRTS"
                  invalid={Boolean(errorFor('title'))}
                  onChange={(e) => set('title', e.target.value)}
                />
                <Button icon="star" onClick={() => set('title', suggestTitle(state))} title="Suggest a title from the details">
                  Suggest
                </Button>
              </div>
            </Field>
            <Field
              label="Highlights, layout and nearby transport"
              required
              error={errorFor('description')}
              className="full"
              hint={`${(values.description || '').trim().length}/${DESC_MAX.toLocaleString('en-IN')} · at least 30 characters`}
            >
              <Textarea
                rows={5}
                maxLength={DESC_MAX}
                value={values.description || ''}
                invalid={Boolean(errorFor('description'))}
                onChange={(e) => set('description', e.target.value)}
              />
            </Field>
          </div>
        </Card>

        {/* Schema steps 1, 2, 3 */}
        {[1, 2, 3].map((step) =>
          stepFields(step).length ? (
            <Card
              key={step}
              id={`sec-${sectionIdFor(step)}`}
              className="section-card"
              title={STEP_TITLES[step]}
              subtitle={STEP_HINT[step]}
            >
              <div className="form-grid">
                {stepFields(step).map((f) => (
                  <SchemaField key={f.key} field={f} value={values[f.key]} error={errorFor(f.key)} onChange={(v) => set(f.key, v)} />
                ))}
                {step === 2 ? (
                  <>
                    <Field label="Map pin latitude (optional)" hint="Paste “12.9815, 80.2180” from Google Maps here" error={errorFor('latitude')}>
                      <Input
                        value={values.latitude || ''}
                        placeholder="12.9815"
                        invalid={Boolean(errorFor('latitude'))}
                        onChange={(e) => set('latitude', e.target.value.trim())}
                        onPaste={(e) => {
                          const text = e.clipboardData.getData('text');
                          const m = text.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
                          if (m) {
                            e.preventDefault();
                            setState((s) => ({ ...s, values: { ...s.values, latitude: m[1], longitude: m[2] } }));
                          }
                        }}
                      />
                    </Field>
                    <Field label="Map pin longitude (optional)" hint="The pin is public in the app" error={errorFor('longitude')}>
                      <Input
                        value={values.longitude || ''}
                        placeholder="80.2180"
                        invalid={Boolean(errorFor('longitude'))}
                        onChange={(e) => set('longitude', e.target.value.trim())}
                      />
                    </Field>
                  </>
                ) : null}
              </div>
              {step === 3 ? (
                <div className="callout green" style={{ marginTop: 12 }}>
                  <Icon name="checkCircle" />
                  <span>Brokerage ₹0 · {purpose === 'Sale' ? 'buyers' : 'seekers'} contact the owner directly.</span>
                </div>
              ) : null}
            </Card>
          ) : null,
        )}

        {/* Step 4 — amenities */}
        <Card id="sec-step4" className="section-card" title={STEP_TITLES[4]} subtitle="Only what is actually available at this property.">
          <div className="stack">
            {amenities.length ? (
              <Field label="Amenities">
                <Chips options={amenities} value={values.amenities || []} onChange={(v) => set('amenities', v)} />
              </Field>
            ) : null}
            <div className="form-grid">
              {stepFields(4).map((f) => (
                <SchemaField key={f.key} field={f} value={values[f.key]} error={errorFor(f.key)} onChange={(v) => set(f.key, v)} />
              ))}
            </div>
          </div>
        </Card>

        {/* Step 5 — extras and visits */}
        {stepFields(5).length ? (
          <Card id="sec-step5" className="section-card" title={STEP_TITLES[5]} subtitle="When people can see the place, and anything else worth knowing.">
            <div className="form-grid">
              {stepFields(5).map((f) => (
                <SchemaField key={f.key} field={f} value={values[f.key]} error={errorFor(f.key)} onChange={(v) => set(f.key, v)} />
              ))}
            </div>
          </Card>
        ) : null}

        {/* Photos */}
        <Card id="sec-photos" className="section-card" title="Photos" subtitle="Listings with photos get far more enquiries.">
          <Photos
            images={values.images || []}
            onBusy={setUploading}
            uploadPhoto={uploadPhoto}
            friendly={friendly}
            note={photoNote}
            onChange={(updater) => setState((s) => ({ ...s, values: { ...s.values, images: updater(s.values.images || []) } }))}
          />
        </Card>
      </div>

      <aside className="editor-side">
        <div className="zero-strip">
          <Icon name="checkCircle" />
          <span>{zeroStrip}</span>
        </div>

        <div>
          <div className="row between" style={{ marginBottom: 8 }}>
            <span className="semibold small">Live preview — how seekers will see it</span>
          </div>
          <div className="phone">
            <div className="phone-screen">
              <div className="phone-bar">
                <Icon name="home" size="sm" /> DC · Chennai
              </div>
              <div className="phone-body">
                <PropertyCard p={preview} showStatus={false} />
              </div>
            </div>
          </div>
        </div>

        {ownerCard}

        <Card
          id="sec-publish"
          title={editing ? 'Save changes' : 'Post this property'}
          subtitle={errors.length ? `${errors.length} thing${errors.length === 1 ? '' : 's'} left to fill` : 'Everything required is filled'}
        >
          <div className="stack">
            {errors.length ? (
              <div className="checklist">
                {errors.slice(0, 6).map((e) => (
                  <button
                    type="button"
                    key={`${e.section}-${e.key}-${e.message}`}
                    onClick={() => {
                      setShowErrors(true);
                      jump(e.section);
                    }}
                  >
                    <Icon name="alert" size="sm" />
                    {e.message}
                  </button>
                ))}
                {errors.length > 6 ? <span className="tiny muted">+{errors.length - 6} more</span> : null}
              </div>
            ) : (
              <div className="callout green">
                <Icon name="checkCircle" />
                <span>Ready to {editing ? 'save' : 'publish'}.</span>
              </div>
            )}
            <Field label="Visibility">
              <Select
                value={state.status}
                onChange={(v) => setState((s) => ({ ...s, status: v }))}
                options={[
                  { value: 'active', label: 'Live — visible to seekers now' },
                  { value: 'paused', label: 'Paused — save without showing' },
                  ...(editing ? [{ value: 'closed', label: purpose === 'Sale' ? 'Sold' : 'Rented out' }] : []),
                ]}
              />
            </Field>
            {publishExtra}
            {declaration && !editing ? declaration({ confirmed, setConfirmed }) : null}
            <Button
              variant="primary"
              size="lg"
              block
              icon={editing ? 'check' : 'send'}
              loading={saving}
              disabled={uploading > 0}
              onClick={submit}
            >
              {uploading > 0 ? 'Uploading photos…' : editing ? 'Save changes' : submitLabel || 'Post property — FREE'}
            </Button>
            <Button variant="ghost" block onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </Card>
      </aside>
    </div>
  );
}
