'use client';

import { PointerEvent, useEffect, useRef, useState } from 'react';
import { removePhotoBackground } from './background-removal';
import { createStoryPng } from './story-export';

type ContentItem = {
  id: string;
  title?: string;
  titleTe?: string;
  titleHi?: string;
  category: string;
  language: string;
  isFree: boolean;
  status?: string;
  type?: 'IMAGE' | 'VIDEO';
  mediaUrl?: string;
};

type Point = { x: number; y: number };
type Overlay = 'name' | 'photo';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
const testExportEnabled = process.env.NODE_ENV === 'development';
const sample: ContentItem[] = [
  { id: '1', titleTe: 'శుభోదయం', titleHi: 'सुप्रभात', category: 'Good Morning', language: 'TE', isFree: true, status: 'LIVE' },
  { id: '2', titleTe: 'ప్రేరణ', titleHi: 'प्रेरणा', category: 'Motivation', language: 'HI', isFree: false, status: 'LIVE' },
  { id: '3', titleTe: 'శుభాకాంక్షలు', titleHi: 'शुभकामनाएँ', category: 'Wishes', language: 'TE', isFree: true, status: 'LIVE' },
];

export default function Home() {
  const [logged, setLogged] = useState(false);
  const [phone, setPhone] = useState('');
  const [lang, setLang] = useState('TE');
  const [items, setItems] = useState<ContentItem[]>(sample);
  const [selected, setSelected] = useState<ContentItem | null>(null);
  const [name, setName] = useState('Your Name');
  const [photo, setPhoto] = useState('');
  const [sourcePhoto, setSourcePhoto] = useState('');
  const [processedPhoto, setProcessedPhoto] = useState('');
  const [removeBackground, setRemoveBackground] = useState(true);
  const [backgroundStatus, setBackgroundStatus] = useState<'idle' | 'processing' | 'ready' | 'error'>('idle');
  const [backgroundError, setBackgroundError] = useState('');
  const [step, setStep] = useState<1 | 2>(1);
  const [mediaFit, setMediaFit] = useState<'cover' | 'contain'>('cover');
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState('');
  const [exportError, setExportError] = useState('');
  const [namePosition, setNamePosition] = useState<Point>({ x: 50, y: 76 });
  const [photoPosition, setPhotoPosition] = useState<Point>({ x: 78, y: 50 });
  const [nameSize, setNameSize] = useState(24);
  const [photoSize, setPhotoSize] = useState(18);
  const previewRef = useRef<HTMLDivElement>(null);
  const activeOverlay = useRef<Overlay | null>(null);
  const photoUrls = useRef<string[]>([]);
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch(`${API}/content?language=${lang}`)
      .then(response => response.json())
      .then(data => {
        if (Array.isArray(data) && data.length) setItems(data);
      })
      .catch(() => {});
  }, [lang]);

  useEffect(() => () => photoUrls.current.forEach(url => URL.revokeObjectURL(url)), []);

  useEffect(() => {
    if (!sourcePhoto) {
      setPhoto('');
      setBackgroundStatus('idle');
      setBackgroundError('');
      return;
    }

    if (!removeBackground) {
      setPhoto(sourcePhoto);
      setBackgroundStatus('idle');
      setBackgroundError('');
      return;
    }

    if (processedPhoto) {
      setPhoto(processedPhoto);
      setBackgroundStatus('ready');
      setBackgroundError('');
      return;
    }

    let cancelled = false;
    setPhoto('');
    setBackgroundStatus('processing');
    setBackgroundError('');
    removePhotoBackground(sourcePhoto)
      .then(blob => {
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        photoUrls.current.push(url);
        setProcessedPhoto(url);
        setPhoto(url);
        setBackgroundStatus('ready');
      })
      .catch(() => {
        if (cancelled) return;
        setPhoto(sourcePhoto);
        setBackgroundStatus('error');
        setBackgroundError('Automatic background removal failed. Your original photo is shown; you can keep it or try again.');
      });

    return () => { cancelled = true; };
  }, [sourcePhoto, removeBackground, processedPhoto]);

  function chooseStatus(item: ContentItem) {
    setSelected(item);
    setStep(1);
    setNamePosition({ x: 50, y: 76 });
    setPhotoPosition({ x: 78, y: 50 });
  }

  function startMoving(overlay: Overlay, event: PointerEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
    activeOverlay.current = overlay;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveOverlay(overlay: Overlay, event: PointerEvent<HTMLElement>) {
    if (activeOverlay.current !== overlay || !previewRef.current) return;
    const bounds = previewRef.current.getBoundingClientRect();
    const point = {
      x: Math.max(0, Math.min(100, ((event.clientX - bounds.left) / bounds.width) * 100)),
      y: Math.max(0, Math.min(100, ((event.clientY - bounds.top) / bounds.height) * 100)),
    };
    if (overlay === 'name') setNamePosition(point);
    else setPhotoPosition(point);
  }

  function stopMoving(overlay: Overlay) {
    if (activeOverlay.current === overlay) activeOverlay.current = null;
  }

  function usePhoto(file?: File) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    photoUrls.current.push(url);
    setSourcePhoto(url);
    setProcessedPhoto('');
    setPhoto('');
    setBackgroundStatus('processing');
  }

  async function exportStory(share: boolean) {
    if (!selected || !previewRef.current || exporting) return;
    setExporting(true);
    setExportError('');
    setExportMessage('');
    try {
      const blob = await createStoryPng({
        stage: previewRef.current,
        title: lang === 'TE' ? selected.titleTe || selected.title || '' : selected.titleHi || selected.title || '',
        name,
        namePosition,
        nameSize,
        photoPosition,
        photoSize,
        mediaFit,
      });

      if (share) {
        const file = new File([blob], 'status-story.png', { type: 'image/png' });
        if (navigator.share && navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: 'Status story' });
          setExportMessage('Story shared.');
          return;
        }
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'status-story.png';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportMessage(share ? 'Sharing is not supported here; the PNG was downloaded instead.' : 'Story PNG downloaded.');
    } catch (reason) {
      if (reason instanceof Error && reason.name === 'AbortError') return;
      setExportError(reason instanceof Error ? reason.message : 'Could not export this story.');
    } finally {
      setExporting(false);
    }
  }

  const composition = (
    <div
      ref={previewRef}
      className="preview"
      style={{
        position: 'relative',
        display: 'block',
        width: '100%',
        height: 'auto',
        aspectRatio: '9 / 16',
        overflow: 'hidden',
        padding: 0,
        background: '#090f1d',
        touchAction: 'none',
        userSelect: 'none',
      }}
    >
      {selected?.mediaUrl
        ? selected.type === 'VIDEO'
          ? <video crossOrigin="anonymous" src={selected.mediaUrl} controls playsInline preload="metadata" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: mediaFit }} />
          : <img data-status-background crossOrigin="anonymous" src={selected.mediaUrl} alt={selected.title || 'Selected status'} draggable={false} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: mediaFit }} />
        : <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', padding: 16 }}>
          {lang === 'TE' ? selected?.titleTe : selected?.titleHi}
        </div>}

      {name && (
        <div
          onPointerDown={event => startMoving('name', event)}
          onPointerMove={event => moveOverlay('name', event)}
          onPointerUp={() => stopMoving('name')}
          onPointerCancel={() => stopMoving('name')}
          style={{
            position: 'absolute',
            left: `${namePosition.x}%`,
            top: `${namePosition.y}%`,
            transform: 'translate(-50%, -50%)',
            maxWidth: '90%',
            color: '#fff',
            fontSize: nameSize,
            fontWeight: 700,
            lineHeight: 1.15,
            textShadow: '0 2px 6px #000, 0 0 3px #000',
            overflowWrap: 'anywhere',
            cursor: 'move',
            touchAction: 'none',
            whiteSpace: 'pre-wrap',
          }}
        >
          {name}
        </div>
      )}

      {photo && (
        <img
          data-personal-photo
          src={photo}
          alt="Your photo overlay"
          draggable={false}
          onPointerDown={event => startMoving('photo', event)}
          onPointerMove={event => moveOverlay('photo', event)}
          onPointerUp={() => stopMoving('photo')}
          onPointerCancel={() => stopMoving('photo')}
          style={{
            position: 'absolute',
            left: `${photoPosition.x}%`,
            top: `${photoPosition.y}%`,
            transform: 'translate(-50%, -50%)',
            width: `${photoSize}%`,
            height: `${photoSize * 9 / 16}%`,
            objectFit: 'cover',
            borderRadius: '50%',
            border: '2px solid white',
            boxShadow: '0 2px 8px #0009',
            cursor: 'move',
            touchAction: 'none',
          }}
        />
      )}
    </div>
  );

  if (!logged) {
    return (
      <main className="shell" style={{ maxWidth: 480, paddingTop: 70 }}>
        <span className="pill">STATUS STUDIO · TEST BUILD</span>
        <h1>Welcome to your status library</h1>
        <p className="muted">Sign in before browsing Telugu and Hindi HD status content.</p>
        <label>Mobile number</label>
        <input className="input" value={phone} onChange={event => setPhone(event.target.value)} placeholder="+91 mobile number" />
        <button className="btn" onClick={() => phone.trim().length >= 8 ? setLogged(true) : alert('Enter a valid test number')}>Continue with test login</button>
        <p className="muted">Demo login only. Firebase OTP is required before production.</p>
      </main>
    );
  }

  return (
    <>
      <nav className="nav">
        <b>STATUS STUDIO</b>
        <div className="row">
          <select className="input" style={{ width: 110, margin: 0 }} value={lang} onChange={event => setLang(event.target.value)}>
            <option value="TE">తెలుగు</option>
            <option value="HI">हिन्दी</option>
          </select>
          <button className="btn secondary" onClick={() => setLogged(false)}>Logout</button>
        </div>
      </nav>
      <main className="shell">
        <section className="hero">
          <span className="pill">TELUGU · HINDI · HD</span>
          <h1>Choose a status.<br />Make it yours.</h1>
          <p className="muted">Add your photo or name, save in HD and share.</p>
          <a className="btn" href="/plans">View plans</a>
        </section>

        <h2>Discover statuses</h2>
        <div className="grid">
          {items.filter(item => (item.status === 'LIVE' || !item.status) && item.language === lang).map(item => (
            <article className="card" key={item.id}>
              <div className="preview" style={{ overflow: 'hidden', position: 'relative' }}>
                {item.mediaUrl
                  ? item.type === 'VIDEO'
                    ? <video src={item.mediaUrl} controls playsInline preload="metadata" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    : <img src={item.mediaUrl} alt={item.title || 'Status'} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  : (lang === 'TE' ? item.titleTe : item.titleHi)}
              </div>
              <p>{item.category} · {item.type || 'VIDEO'}</p>
              <div className="row">
                <span className="pill">{item.isFree ? 'FREE' : 'PREMIUM'}</span>
                <button className="btn" onClick={() => chooseStatus(item)}>Personalise</button>
              </div>
            </article>
          ))}
        </div>

        {selected && (
          <section className="card section">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div>
                <span className="pill">STEP {step} OF 2</span>
                <h2>{step === 1 ? 'Personalise your status' : 'Preview your story'}</h2>
                {step === 1 && <p className="muted">Drag your name or photo on the preview to position it.</p>}
              </div>
              <button className="btn secondary" onClick={() => { setSelected(null); setStep(1); }}>Close</button>
            </div>

            {step === 1 ? (
              <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', alignItems: 'start' }}>
                {composition}
                <div>
                  <label htmlFor="personal-name">Your name / text</label>
                  <input id="personal-name" className="input" value={name} onChange={event => setName(event.target.value)} />
                  <label htmlFor="personal-photo">Add your photo</label>
                  <input
                    ref={photoInputRef}
                    id="personal-photo"
                    className="input"
                    type="file"
                    accept="image/*"
                    onChange={event => usePhoto(event.target.files?.[0])}
                  />
                  <label htmlFor="remove-background" style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '8px 0' }}>
                    <input
                      id="remove-background"
                      type="checkbox"
                      checked={removeBackground}
                      onChange={event => setRemoveBackground(event.target.checked)}
                    />
                    Automatically remove photo background
                  </label>
                  <p className="muted">On by default for person photos. Processing happens in your browser; the original photo is kept so you can turn this off.</p>
                  {backgroundStatus === 'processing' && <p className="notice">Removing photo background…</p>}
                  {backgroundStatus === 'ready' && <p className="notice success">Photo background removed.</p>}
                  {backgroundError && <p className="notice error">{backgroundError}</p>}

                  <label htmlFor="media-fit">Landscape status in portrait story</label>
                  <select id="media-fit" className="input" value={mediaFit} onChange={event => setMediaFit(event.target.value as 'cover' | 'contain')}>
                    <option value="cover">Fill story (crop edges)</option>
                    <option value="contain">Fit whole status (may leave space)</option>
                  </select>

                  <label htmlFor="name-size">Name size: {nameSize}px</label>
                  <input id="name-size" className="input" type="range" min="12" max="48" value={nameSize} onChange={event => setNameSize(Number(event.target.value))} />
                  {photo && <>
                    <label htmlFor="photo-size">Photo size: {photoSize}%</label>
                    <input id="photo-size" className="input" type="range" min="8" max="40" value={photoSize} onChange={event => setPhotoSize(Number(event.target.value))} />
                    <button
                      className="btn secondary"
                      type="button"
                      onClick={() => {
                        setSourcePhoto('');
                        setProcessedPhoto('');
                        setPhoto('');
                        if (photoInputRef.current) photoInputRef.current.value = '';
                      }}
                    >
                      Remove photo
                    </button>
                  </>}
                  <p className="muted">Story preview uses a 9:16 portrait frame. HD export and sharing are not available in this test build.</p>
                  <button className="btn" type="button" disabled={backgroundStatus === 'processing'} onClick={() => setStep(2)}>
                    {backgroundStatus === 'processing' ? 'Preparing photo…' : 'Next: preview story'}
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <p className="muted">Portrait preview · 9:16 · WhatsApp Status / Stories format</p>
                <div style={{ maxWidth: 380, margin: '0 auto 20px' }}>{composition}</div>
                <div className="row" style={{ justifyContent: 'center' }}>
                  <button className="btn secondary" type="button" onClick={() => setStep(1)}>Back to edit</button>
                  {testExportEnabled ? <>
                    <button className="btn" type="button" disabled={exporting} onClick={() => void exportStory(false)}>
                      {exporting ? 'Preparing PNG…' : 'Download test PNG'}
                    </button>
                    <button className="btn" type="button" disabled={exporting} onClick={() => void exportStory(true)}>
                      Share test PNG
                    </button>
                  </> : <button className="btn" type="button" disabled>Download / Share (test mode only)</button>}
                </div>
                {exportMessage && <p className="notice success">{exportMessage}</p>}
                {exportError && <p className="notice error">{exportError}</p>}
                <p className="muted" style={{ textAlign: 'center' }}>
                  Test mode exports a 9:16 PNG; video statuses export the current frame only. Full video export and production entitlement checks are not implemented.
                </p>
              </div>
            )}
          </section>
        )}

        <p className="muted section">No advertisements · Shared account architecture · Test build</p>
      </main>
    </>
  );
}
