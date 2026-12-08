// Adapter derived from meme remote-editor-widget.tsx; pinned widget MIT attribution in licenses/.
import { useEffect, useRef, useState } from 'react';
import { validateContent, type SlateNode } from '../lib/content';
import { syncEditorValue, type EditorElement } from '../lib/editor-value';
const url = import.meta.env.VITE_EDITOR_WIDGET_URL || 'https://cdn.jsdelivr.net/gh/virgoone/editor-widget@1311077aea7a23eb8839f72daed5cead6acd4a1a/dist/web-component.js';
let loading: Promise<void> | undefined;
function load() {
  if (customElements.get('bunship-editor')) return Promise.resolve();
  return loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.type = 'module'; script.src = url;
    const timer = setTimeout(() => { script.remove(); loading = undefined; reject(new Error('Editor loading timed out')); }, 15000);
    script.onerror = () => { clearTimeout(timer); loading = undefined; script.remove(); reject(new Error('Editor unavailable')); };
    customElements.whenDefined('bunship-editor').then(() => { clearTimeout(timer); resolve(); });
    document.head.append(script);
  });
}
export function Editor({ value, onChange, media, onValidity }: {
  value: SlateNode[]; onChange: (v: SlateNode[]) => void; media: string; onValidity: (v: boolean) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const widget = useRef<EditorElement | null>(null);
  const lastSerialized = useRef('');
  const applyingValue = useRef(false);
  const latest = useRef({ value, onChange, onValidity });
  latest.current = { value, onChange, onValidity };
  const [failed, setFailed] = useState(false);
  const [draft, setDraft] = useState(() => JSON.stringify(value, null, 2));
  const [error, setError] = useState('');

  useEffect(() => {
    const serialized = JSON.stringify(value);
    if (serialized === lastSerialized.current) return;
    applyingValue.current = true;
    lastSerialized.current = syncEditorValue(widget.current, value, lastSerialized.current);
    applyingValue.current = false;
    setDraft(JSON.stringify(value, null, 2));
    setError('');
    latest.current.onValidity(true);
  }, [value]);

  useEffect(() => {
    let cancelled = false;
    let el: EditorElement | undefined;
    load().then(() => {
      if (cancelled || !host.current) return;
      el = document.createElement('bunship-editor') as EditorElement;
      el.setAttribute('theme', 'light'); el.setAttribute('style-preset', 'fluxship');
      el.setAttribute('upload-api', '/api/upload'); el.setAttribute('upload-url-base', media);
      el.setAttribute('min-height', '450');
      el.value = latest.current.value;
      lastSerialized.current = JSON.stringify(latest.current.value);
      el.addEventListener('change', (e) => {
        if (applyingValue.current) return;
        try {
          const next = validateContent((e as CustomEvent).detail.value);
          lastSerialized.current = JSON.stringify(next);
          latest.current.onChange(next); latest.current.onValidity(true); setError('');
        } catch (e) { latest.current.onValidity(false); setError(String(e)); }
      });
      widget.current = el;
      host.current.replaceChildren(el);
    }).catch(() => {
      if (!cancelled) { setDraft(JSON.stringify(latest.current.value, null, 2)); setFailed(true); }
    });
    return () => { cancelled = true; widget.current = null; el?.remove(); };
  }, [media]);

  return <div className="editor">{failed ? <>
    <p>Rich editor unavailable. You can safely edit the Slate JSON below.</p>
    <textarea aria-label="Article Slate JSON" rows={18} value={draft} onChange={e => {
      setDraft(e.target.value);
      try {
        const next = validateContent(JSON.parse(e.target.value));
        lastSerialized.current = JSON.stringify(next);
        onChange(next); onValidity(true); setError('');
      } catch (err) { onValidity(false); setError(String(err)); }
    }} />
  </> : <div ref={host}><p className="muted">Loading the writing desk…</p></div>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
