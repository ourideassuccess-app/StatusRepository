'use client';
import { ChangeEvent, DragEvent, useEffect, useMemo, useRef, useState } from 'react';

type MediaRecord = {
  id: string; title: string; titleTe?: string; titleHi?: string; language: string; type: 'VIDEO' | 'IMAGE';
  category: string; isFree: boolean; status: 'DRAFT' | 'LIVE' | 'UNAVAILABLE'; mediaUrl: string;
  originalName: string; sizeBytes: number; createdAt: string;
};
const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api').replace(/\/$/, '');

export default function Admin() {
  const [files, setFiles] = useState<File[]>([]);
  const [language, setLanguage] = useState('TE');
  const [title, setTitle] = useState('');
  const [titleTe, setTitleTe] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [category, setCategory] = useState('General');
  const [isFree, setIsFree] = useState(true);
  const [records, setRecords] = useState<MediaRecord[]>([]);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  async function loadRecords() {
    try {
      const response = await fetch(`${API}/admin/content`);
      if (!response.ok) throw new Error('Could not load the content library.');
      setRecords(await response.json());
      setError('');
    } catch {
      setError('Cannot connect to the API. Start the API server and check NEXT_PUBLIC_API_URL.');
    }
  }
  useEffect(() => { void loadRecords(); }, []);

  function addFiles(incoming: FileList | File[]) {
    const accepted = Array.from(incoming).filter(file => file.type.startsWith('image/') || file.type.startsWith('video/'));
    if (!accepted.length) { setError('Please choose image or video files.'); return; }
    setFiles(current => [...current, ...accepted]); setError(''); setMessage('');
  }
  function onPick(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files) addFiles(event.target.files);
    event.target.value = '';
  }
  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault(); setDragging(false); addFiles(event.dataTransfer.files);
  }
  const totalSize = useMemo(() => files.reduce((sum, file) => sum + file.size, 0), [files]);
  const formatSize = (bytes: number) => bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

  function uploadOne(file: File, index: number, total: number) {
    return new Promise<void>((resolve, reject) => {
      const data = new FormData();
      data.append('file', file);
      data.append('language', language);
      data.append('title', title.trim() ? (total === 1 ? title.trim() : `${title.trim()} - ${file.name}`) : file.name.replace(/\.[^.]+$/, ''));
      data.append('titleTe', titleTe); data.append('titleHi', titleHi);
      data.append('category', category);
      data.append('isFree', String(isFree));
      const request = new XMLHttpRequest();
      request.open('POST', `${API}/admin/content/upload`);
      request.upload.onprogress = event => {
        if (event.lengthComputable) setProgress(Math.round(((index + event.loaded / event.total) / total) * 100));
      };
      request.onload = () => {
        if (request.status >= 200 && request.status < 300) resolve();
        else {
          try { reject(new Error(JSON.parse(request.responseText).message || `Upload failed for ${file.name}`)); }
          catch { reject(new Error(`Upload failed for ${file.name}`)); }
        }
      };
      request.onerror = () => reject(new Error(`Network error while uploading ${file.name}`));
      request.send(data);
    });
  }

  async function uploadAll() {
    if (!files.length || uploading) return;
    setUploading(true); setProgress(0); setError(''); setMessage('Uploading files...');
    const selected = [...files];
    try {
      for (let index = 0; index < selected.length; index++) await uploadOne(selected[index], index, selected.length);
      setFiles([]); setTitle(''); setTitleTe(''); setTitleHi(''); setProgress(100); setMessage(`${selected.length} file(s) uploaded successfully as DRAFT. Review and publish them below.`);
      await loadRecords();
    } catch (reason: any) {
      setError(reason?.message || 'Upload failed.');
      await loadRecords();
    } finally { setUploading(false); }
  }

  async function changeStatus(record: MediaRecord, status: MediaRecord['status']) {
    if (status === 'LIVE' && !window.confirm(`Publish “${record.title}”? It will become visible to customers.`)) return;
    try {
      const response = await fetch(`${API}/admin/content/status`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: record.id, status }),
      });
      if (!response.ok) throw new Error('Could not update content status.');
      await loadRecords();
    } catch (reason: any) { setError(reason?.message || 'Status update failed.'); }
  }

  return <main className="shell admin-shell">
    <nav className="nav"><b>STATUS STUDIO · ADMIN</b><a className="pill" href="/">Customer website</a></nav>
    <h1>Admin dashboard</h1>
    <p className="muted">Upload from a computer or mobile device. Uploaded files are saved as Draft until you publish them.</p>

    <section className="card section">
      <h2>Upload images and videos</h2>
      <p className="muted">Select multiple files from your computer, phone gallery or Files app. Supported: JPG, PNG, WEBP, GIF, MP4, WEBM and MOV. Maximum 150 MB per file in this local test build.</p>
      <div className={`upload-drop ${dragging ? 'dragging' : ''}`} onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop}>
        <div className="upload-icon">↑</div>
        <strong>Choose images or videos</strong>
        <span className="muted">Or drag and drop files here on your computer</span>
        <button className="btn" type="button" onClick={() => picker.current?.click()}>Browse files</button>
        <input ref={picker} className="file-picker" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" multiple onChange={onPick} />
      </div>

      {files.length > 0 && <div className="section">
        <div className="row" style={{ justifyContent: 'space-between' }}><strong>Selected files ({files.length})</strong><span className="muted">Total: {formatSize(totalSize)}</span></div>
        <div className="selected-files">{files.map((file, index) => <div className="selected-file" key={`${file.name}-${file.lastModified}-${index}`}>
          <span className="file-kind">{file.type.startsWith('video/') ? 'VIDEO' : 'IMAGE'}</span>
          <span className="file-name">{file.name}</span><span className="muted">{formatSize(file.size)}</span>
          <button className="remove-file" type="button" aria-label={`Remove ${file.name}`} onClick={() => setFiles(current => current.filter((_, i) => i !== index))}>×</button>
        </div>)}</div>
      </div>}

      <div className="metadata-grid">
        <div><label>Title (optional; defaults to file name)</label><input className="input" value={title} onChange={event => setTitle(event.target.value)} placeholder="e.g. Diwali wishes" /></div>
        <div><label>Telugu title (optional)</label><input className="input" value={titleTe} onChange={event => setTitleTe(event.target.value)} placeholder="తెలుగు శీర్షిక" /></div>
        <div><label>Hindi title (optional)</label><input className="input" value={titleHi} onChange={event => setTitleHi(event.target.value)} placeholder="हिंदी शीर्षक" /></div>
        <div><label>Language</label><select className="input" value={language} onChange={event => setLanguage(event.target.value)}><option value="TE">Telugu</option><option value="HI">Hindi</option></select></div>
        <div><label>Category</label><input className="input" value={category} onChange={event => setCategory(event.target.value)} placeholder="Festival, Birthday, Motivation..." /></div>
        <div><label>Access</label><select className="input" value={isFree ? 'FREE' : 'PREMIUM'} onChange={event => setIsFree(event.target.value === 'FREE')}><option value="FREE">Free</option><option value="PREMIUM">Premium</option></select></div>
      </div>
      <div className="row">
        <button className="btn" type="button" disabled={!files.length || uploading} onClick={uploadAll}>{uploading ? 'Uploading...' : `Upload ${files.length || ''} file(s) as Draft`}</button>
        <button className="btn secondary" type="button" disabled={!files.length || uploading} onClick={() => setFiles([])}>Clear selection</button>
      </div>
      {uploading && <div className="progress-wrap"><div className="progress-track"><div className="progress-fill" style={{ width: `${progress}%` }} /></div><span className="muted">{progress}% uploaded</span></div>}
      {message && <p className="notice success">{message}</p>}{error && <p className="notice error">{error}</p>}
    </section>

    <section className="card section">
      <div className="row" style={{ justifyContent: 'space-between' }}><div><h2>Content library</h2><p className="muted">Only LIVE content is shown in the customer library.</p></div><button className="btn secondary" onClick={loadRecords}>Refresh</button></div>
      {records.length === 0 ? <p className="muted">No uploaded content yet. Select files above to create your first content item.</p> : <div className="admin-library">{records.map(record => <article className="library-row" key={record.id}>
        <div className="library-preview">{record.type === 'VIDEO' ? <video src={record.mediaUrl} controls preload="metadata" /> : <img src={record.mediaUrl} alt={record.title} />}</div>
        <div className="library-info"><strong>{record.title}</strong><span className="muted">{record.language} · {record.category} · {record.type} · {record.isFree ? 'FREE' : 'PREMIUM'}</span><span className="muted">{record.originalName} · {formatSize(record.sizeBytes)}</span><span className={`status status-${record.status.toLowerCase()}`}>{record.status}</span></div>
        <div className="library-actions">{record.status !== 'LIVE' && <button className="btn" onClick={() => changeStatus(record, 'LIVE')}>Publish</button>}{record.status !== 'DRAFT' && <button className="btn secondary" onClick={() => changeStatus(record, 'DRAFT')}>Move to Draft</button>}{record.status !== 'UNAVAILABLE' && <button className="btn secondary" onClick={() => changeStatus(record, 'UNAVAILABLE')}>Unavailable</button>}</div>
      </article>)}</div>}
    </section>

    <section className="card"><h2>Pricing and promotions</h2><p className="muted">Real payments, promotional codes and production admin permissions are not enabled in this development foundation.</p><p>Illustrative starting proposal: Monthly ₹99 / offer ₹49 · Annual ₹499 / offer ₹299.</p></section>
    <p className="muted section">Development mode only. Protect this dashboard with real admin authentication and role permissions before public deployment.</p>
  </main>;
}
