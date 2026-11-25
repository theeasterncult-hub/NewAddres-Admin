import { useEffect, useState } from 'react';
import Icon from './Icon';

export default function Gallery({ images = [], title = '' }) {
  const [index, setIndex] = useState(null);
  const count = images.length;
  useEffect(() => {
    if (index === null) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setIndex(null);
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % count);
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + count) % count);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [index, count]);

  if (!count) {
    return (
      <div className="gallery-empty">
        <div className="stack sm" style={{ alignItems: 'center' }}>
          <Icon name="image" size="lg" />
          <span className="small">The owner hasn’t added photos yet</span>
        </div>
      </div>
    );
  }
  const shown = images.slice(0, 5);
  return (
    <>
      <div className={`gallery-grid g-${Math.min(count, 5)}`}>
        {shown.map((src, i) => (
          <div key={src} className={i === 0 ? 'main' : ''} onClick={() => setIndex(i)}>
            <img src={src} alt={`${title} photo ${i + 1}`} loading={i ? 'lazy' : 'eager'} />
            {i === shown.length - 1 && count > shown.length ? <span className="more">+{count - shown.length} photos</span> : null}
          </div>
        ))}
      </div>
      {index !== null ? (
        <div className="lightbox" onClick={() => setIndex(null)} role="dialog" aria-label="Photos">
          <img src={images[index]} alt={`${title} photo ${index + 1}`} onClick={(e) => e.stopPropagation()} />
          {count > 1 ? (
            <>
              <button type="button" className="nav" style={{ left: 16 }} aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); setIndex((i) => (i - 1 + count) % count); }}>
                <Icon name="left" />
              </button>
              <button type="button" className="nav" style={{ right: 16 }} aria-label="Next photo" onClick={(e) => { e.stopPropagation(); setIndex((i) => (i + 1) % count); }}>
                <Icon name="right" />
              </button>
            </>
          ) : null}
          <button type="button" className="nav close" aria-label="Close" onClick={() => setIndex(null)}>
            <Icon name="x" />
          </button>
          <span className="count">{index + 1} / {count}</span>
        </div>
      ) : null}
    </>
  );
}
