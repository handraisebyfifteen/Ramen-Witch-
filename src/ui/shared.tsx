import { useEffect, useState } from 'react';
import { Strings } from '../i18n/strings';

export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export const fmtClock = (sec: number) => {
  const s = Math.max(0, Math.ceil(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h > 0 ? `${h}:` : ''}${String(m).padStart(h > 0 ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`;
};

function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Wrap by measured width so Japanese text, which has no spaces, stays inside the canvas. */
export function wrapByWidth(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const out: string[] = [];
  for (const line of text.split('\n')) {
    let cur = '';
    for (const ch of Array.from(line)) {
      if (cur && measure(cur + ch) > maxWidth) { out.push(cur); cur = ch; } else cur += ch;
    }
    out.push(cur);
  }
  return out;
}

/** Render plain text to a PNG (night navy card, ghost white text). */
export function textToPng(text: string): Promise<Blob | null> {
  const width = 640;
  const pad = 24;
  const lh = 28;
  const font = '18px sans-serif';
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(null);
  ctx.font = font;
  const lines = wrapByWidth(text, width - pad * 2, (s) => ctx.measureText(s).width);
  canvas.width = width;
  canvas.height = 40 + lines.length * lh + 20; // resizing resets the context state
  ctx.fillStyle = '#14122b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = font;
  lines.forEach((l, i) => {
    ctx.fillStyle = l.startsWith('#') ? '#f2c14e' : '#f4f1ff';
    ctx.fillText(l.replace(/^# /, ''), pad, 44 + i * lh);
  });
  return new Promise((res) => canvas.toBlob((b) => res(b), 'image/png'));
}

export function ExportButtons({ t, text, name }: { t: Strings; text: string; name: string }) {
  const [msg, setMsg] = useState('');
  const asText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setMsg(t.copied);
    } catch {
      download(`${name}.txt`, new Blob([text], { type: 'text/plain' }));
    }
  };
  const asImage = async () => {
    const b = await textToPng(text);
    if (b) download(`${name}.png`, b);
  };
  return (
    <span className="row">
      <button onClick={asText}>{t.exportText}</button>
      <button onClick={asImage}>{t.exportImage}</button>
      {msg && <span className="small">{msg}</span>}
    </span>
  );
}

/** Witch's cauldron. Bones turn whiter and emptier as extraction proceeds. Decorative but shows progress. */
export function Cauldron({ progress, label }: { progress: number; label: string }) {
  const p = Math.min(1, Math.max(0, progress));
  const lerp = (a: number, b: number) => Math.round(a + (b - a) * p);
  const bone = `rgb(${lerp(190, 244)},${lerp(140, 241)},${lerp(90, 255)})`;
  const scale = 1 - 0.55 * p;
  return (
    <figure className="deco cauldron" aria-label={label}>
      <svg viewBox="0 0 160 110" width="160" height="110" role="img">
        <ellipse cx="80" cy="30" rx="56" ry="12" fill="#f2c14e" opacity="0.85" />
        <g transform={`translate(80 28) scale(${scale}) translate(-80 -28)`}>
          <rect x="52" y="22" width="26" height="9" rx="4" fill={bone} />
          <rect x="84" y="25" width="24" height="9" rx="4" fill={bone} transform="rotate(-12 96 29)" />
          <circle cx="70" cy="30" r="6" fill={bone} />
        </g>
        <path d="M24 30 Q24 100 80 100 Q136 100 136 30 Q80 46 24 30Z" fill="#2a2354" stroke="#f4f1ff" strokeWidth="2" />
        <rect x="14" y="24" width="12" height="6" rx="3" fill="#2a2354" stroke="#f4f1ff" strokeWidth="2" />
        <rect x="134" y="24" width="12" height="6" rx="3" fill="#2a2354" stroke="#f4f1ff" strokeWidth="2" />
      </svg>
      <figcaption className="small">{label}: {Math.round(p * 100)}%</figcaption>
    </figure>
  );
}

export function CountdownTimer({ minutes, t }: { minutes: number; t: Strings }) {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const now = useNow(500);
  const left = startedAt === null ? minutes * 60 : minutes * 60 - (now - startedAt) / 1000;
  return (
    <div className="row">
      <b className="big">{fmtClock(left)}</b>
      {startedAt === null
        ? <button onClick={() => setStartedAt(Date.now())}>{t.startTimer}</button>
        : left <= 0 ? <span>{t.timerDone}</span> : null}
    </div>
  );
}
