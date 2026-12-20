import type { ComponentChildren, JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';

// Tab icons: the vector paths from KATHOLIKI 0.1.0 (res/*.xml).
export const ICONS: Record<string, string> = {
  today: 'M12,7a5,5 0,1 0,0.01 0zM11,1h2v3h-2zM11,20h2v3h-2zM1,11h3v2H1zM20,11h3v2h-3zM4.2,5.6l1.4,-1.4 2.1,2.1 -1.4,1.4zM16.3,17.7l1.4,-1.4 2.1,2.1 -1.4,1.4zM4.2,18.4l2.1,-2.1 1.4,1.4 -2.1,2.1zM16.3,6.3l2.1,-2.1 1.4,1.4 -2.1,2.1z',
  bible: 'M6,2h12a2,2 0,0 1,2 2v16a2,2 0,0 1,-2 2H6a2,2 0,0 1,-2 -2V4a2,2 0,0 1,2 -2zM11,5v3H8.5v2H11v6h2v-6h2.5V8H13V5z',
  books: 'M4,3h4v18H4zM9,3h4v18H9zM14.5,4.2l3.9,-1 4.5,17.4 -3.9,1z',
  meditate: 'M12,1.5c0,0 3,3 3,5.5a3,3 0,0 1,-6 0c0,-2.5 3,-5.5 3,-5.5zM9.5,11h5v10h-5zM6,21h12v2H6z',
  more: 'M5,10a2,2 0,1 1,0 4a2,2 0,1 1,0 -4zM12,10a2,2 0,1 1,0 4a2,2 0,1 1,0 -4zM19,10a2,2 0,1 1,0 4a2,2 0,1 1,0 -4z',
  moreV: 'M10,5a2,2 0,1 1,4 0a2,2 0,1 1,-4 0zM10,12a2,2 0,1 1,4 0a2,2 0,1 1,-4 0zM10,19a2,2 0,1 1,4 0a2,2 0,1 1,-4 0z',
  notify: 'M12,22a2,2 0,0 0,2 -2h-4a2,2 0,0 0,2 2zM18,16v-5c0,-3.1 -1.6,-5.6 -4.5,-6.3V4a1.5,1.5 0,0 0,-3 0v0.7C7.6,5.4 6,7.9 6,11v5l-2,2v1h16v-1z',
  plans: 'M7,2h2v2h6V2h2v2h2a2,2 0,0 1,2 2v14a2,2 0,0 1,-2 2H5a2,2 0,0 1,-2 -2V6a2,2 0,0 1,2 -2h2zM5,9v11h14V9zM10.6,18.2l-3.3,-3.3 1.4,-1.4 1.9,1.9 4.7,-4.7 1.4,1.4z',
  pray: 'M12,1.5a1.5,1.5 0,1 1,0 3a1.5,1.5 0,1 1,0 -3zM7,3a1.5,1.5 0,1 1,0 3a1.5,1.5 0,1 1,0 -3zM17,3a1.5,1.5 0,1 1,0 3a1.5,1.5 0,1 1,0 -3zM4,7a1.5,1.5 0,1 1,0 3a1.5,1.5 0,1 1,0 -3zM20,7a1.5,1.5 0,1 1,0 3a1.5,1.5 0,1 1,0 -3zM6,11.5a1.5,1.5 0,1 1,0 3a1.5,1.5 0,1 1,0 -3zM18,11.5a1.5,1.5 0,1 1,0 3a1.5,1.5 0,1 1,0 -3zM11,12h2v3h3v2h-3v6h-2v-6H8v-2h3z',
  readings: 'M12,6C10,4.5 7,4 3,4v15c4,0 7,0.5 9,2 2,-1.5 5,-2 9,-2V4c-4,0 -7,0.5 -9,2zM11,18.3C9.3,17.5 7.2,17.1 5,17V6c2.6,0.1 4.6,0.6 6,1.5zM19,17c-2.2,0.1 -4.3,0.5 -6,1.3V7.5c1.4,-0.9 3.4,-1.4 6,-1.5z',
  settings: 'M3,5h4v2H3zM11,5h10v2H11zM9,3.5a2.5,2.5 0,1 1,0 5a2.5,2.5 0,1 1,0 -5zM3,11h10v2H3zM19,11h2v2h-2zM16,9.5a2.5,2.5 0,1 1,0 5a2.5,2.5 0,1 1,0 -5zM3,17h2v2H3zM9,17h12v2H9zM7,15.5a2.5,2.5 0,1 1,0 5a2.5,2.5 0,1 1,0 -5z',
  back: 'M20,11H7.8l5.6,-5.6L12,4l-8,8 8,8 1.4,-1.4L7.8,13H20z',
  search: 'M15.5,14h-0.8l-0.3,-0.3A6.5,6.5 0,1 0,14 15.5l0.3,0.3v0.8l5,5 1.5,-1.5zM9.5,14A4.5,4.5 0,1 1,14 9.5,4.5,4.5 0,0 1,9.5 14z',
  star: 'M12,17.3l6.2,3.7 -1.6,-7 5.4,-4.7 -7.2,-0.6L12,2 9.2,8.7 2,9.3l5.4,4.7 -1.6,7z',
  close: 'M19,6.4L17.6,5 12,10.6 6.4,5 5,6.4 10.6,12 5,17.6 6.4,19 12,13.4 17.6,19 19,17.6 13.4,12z',
};

export function Icon({ name, size = 24 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d={ICONS[name] || ICONS.more} />
    </svg>
  );
}

// ---------- routing (hash based, works on any static server) ----------
export function nav(path: string) {
  if (location.hash !== '#' + path) location.hash = path;
}
export function useRoute(): string[] {
  const get = () => (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean).map(decodeURIComponent);
  const [r, setR] = useState(get);
  useEffect(() => {
    const on = () => setR(get());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return r;
}

// ---------- building blocks ----------
export function Card(props: { title?: string; sub?: string; onClick?: () => void; onHold?: () => void; children?: ComponentChildren; accent?: boolean; class?: string }) {
  const hold = useHold(props.onHold);
  return (
    <section class={'card' + (props.onClick ? ' tappable' : '') + (props.accent ? ' card-accent' : '') + (props.class ? ' ' + props.class : '')} onClick={props.onClick} {...hold}>
      {props.title && <h3 class="card-title">{props.title}</h3>}
      {props.sub && <div class="card-sub">{props.sub}</div>}
      {props.children}
    </section>
  );
}

export function useHold(fn?: () => void) {
  const timer = useRef<number>();
  if (!fn) return {};
  const start = () => {
    timer.current = window.setTimeout(() => {
      fn();
      timer.current = undefined;
    }, 550);
  };
  const stop = () => timer.current && clearTimeout(timer.current);
  return {
    onPointerDown: start,
    onPointerUp: stop,
    onPointerLeave: stop,
    onContextMenu: (e: Event) => {
      e.preventDefault();
      fn();
    },
  };
}

export function Header({ title, back, actions }: { title: string; back?: boolean | string; actions?: ComponentChildren }) {
  return (
    <div class="subheader">
      {back && (
        <button class="icon-btn" aria-label="Back" onClick={() => (typeof back === 'string' ? nav(back) : history.back())}>
          <Icon name="back" />
        </button>
      )}
      <h2>{title}</h2>
      <div class="grow" />
      {actions}
    </div>
  );
}

export function Row(props: { title: string; summary?: string; note?: string; onClick?: () => void; right?: ComponentChildren; children?: ComponentChildren; disabled?: boolean }) {
  return (
    <div class={'row' + (props.onClick ? ' tappable' : '') + (props.disabled ? ' disabled' : '')} onClick={props.disabled ? undefined : props.onClick}>
      <div class="row-main">
        <div class="row-title">{props.title}</div>
        {props.summary && <div class="row-summary">{props.summary}</div>}
        {props.note && <div class="row-note">{props.note}</div>}
        {props.children}
      </div>
      {props.right}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      class={'switch' + (checked ? ' on' : '')}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
    >
      <span />
    </button>
  );
}

export function Select<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label?: string }) {
  return (
    <select class="select" aria-label={label} value={value} onChange={(e) => onChange((e.target as HTMLSelectElement).value as T)} onClick={(e) => e.stopPropagation()}>
      {options.map((o) => (
        <option value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

export function Slider({ value, min, max, step = 1, onChange, unit = '' }: { value: number; min: number; max: number; step?: number; onChange: (v: number) => void; unit?: string }) {
  return (
    <div class="slider" onClick={(e) => e.stopPropagation()}>
      <input type="range" min={min} max={max} step={step} value={value} onInput={(e) => onChange(+(e.target as HTMLInputElement).value)} />
      <span class="slider-val">
        {value}
        {unit}
      </span>
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ComponentChildren }) {
  if (!open) return null;
  return (
    <div class="sheet-back" onClick={onClose}>
      <div class="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        {title && (
          <div class="sheet-head">
            <h3>{title}</h3>
            <button class="icon-btn" aria-label="Close" onClick={onClose}>
              <Icon name="close" />
            </button>
          </div>
        )}
        <div class="sheet-body">{children}</div>
      </div>
    </div>
  );
}

let toastTimer = 0;
export function toast(msg: string) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.className = 'show';
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (el!.className = ''), 2200);
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  toast('Copied');
}

export async function shareText(title: string, text: string) {
  if ((navigator as any).share) {
    try {
      await (navigator as any).share({ title, text });
      return;
    } catch {
      return;
    }
  }
  copyText(text);
}

/** Render prayer text with V./R. lines and litany responses. */
export function PrayerText({ text }: { text: string }): JSX.Element {
  return (
    <div class="prayer-text">
      {text.split('\n').map((line) => {
        if (/^[VR]\. /.test(line)) return <p class="vr"><b>{line.slice(0, 2)}</b>{line.slice(2)}</p>;
        const i = line.indexOf(' — ');
        if (i > 0) return <p class="litany">{line.slice(0, i)} <em>— {line.slice(i + 3)}</em></p>;
        if (line.startsWith('Let us pray.')) return <p><b>Let us pray.</b>{line.slice(12)}</p>;
        return <p>{line}</p>;
      })}
    </div>
  );
}

export function Tip({ id, children }: { id: string; children: ComponentChildren }) {
  const [hidden, setHidden] = useState(false);
  // imported lazily to avoid a cycle
  const s = (window as any).__katholikiSettings?.() as { tips: boolean; seenTips: string[] } | undefined;
  if (!s || !s.tips || s.seenTips.includes(id) || hidden) return null;
  return (
    <div class="tip">
      <div>{children}</div>
      <button
        class="btn-text"
        onClick={() => {
          setHidden(true);
          (window as any).__katholikiSeeTip?.(id);
        }}
      >
        Got it
      </button>
    </div>
  );
}
