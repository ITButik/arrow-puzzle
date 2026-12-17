// Small DOM helpers and icons shared by all screens.

export const ICONS = {
  heart:
    '<svg viewBox="0 0 24 24"><path fill="#ff4f6d" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.5 1.1 4.3 2.4.8-1.3 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>',
  pause:
    '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.5" fill="#2b2140"/><rect x="14" y="5" width="4" height="14" rx="1.5" fill="#2b2140"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path fill="#2b2140" d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.6 7.6 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1l.4 2.6h4l.4-2.6c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5L19.4 13zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><path fill="#2b2140" d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h1zm2 0h6V8a3 3 0 0 0-6 0v2z"/></svg>',
  close:
    '<svg viewBox="0 0 24 24"><path fill="none" stroke="#7a1f4b" stroke-width="3" stroke-linecap="round" d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path fill="none" stroke="#2b2140" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M15 5l-7 7 7 7"/></svg>',
  coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffc531"/><circle cx="12" cy="12" r="7" fill="none" stroke="#e59a00" stroke-width="2"/><path d="M12 8.5l1.2 2.4 2.6.4-1.9 1.8.5 2.6L12 14.5l-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z" fill="#e59a00"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path fill="#ffc531" stroke="#e59a00" stroke-width="1.2" stroke-linejoin="round" d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>',
  starEmpty:
    '<svg viewBox="0 0 24 24"><path fill="rgba(43,33,64,0.15)" stroke="rgba(43,33,64,0.25)" stroke-width="1.2" stroke-linejoin="round" d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>',
  flame:
    '<svg viewBox="0 0 24 24"><path fill="#ff6b3d" d="M12 2c1 3.5 5 5.5 5 10.5A5 5 0 0 1 12 22a5 5 0 0 1-5-5c0-2.6 1.4-4 2.4-5.2.3 1.4 1 2.4 2.1 2.7C10.8 11 11 6.2 12 2z"/><path fill="#ffd23f" d="M12 13c.6 1.6 2.4 2.5 2.4 4.6A2.4 2.4 0 0 1 12 20a2.4 2.4 0 0 1-2.4-2.4c0-1.6 1.4-2.6 2.4-4.6z"/></svg>',
  bulb: '<svg viewBox="0 0 24 24"><path fill="#ffc531" stroke="#c98a00" stroke-width="1.2" d="M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.6.5 1 1.2 1 2v.7h5.6v-.7c0-.8.4-1.5 1-2A6.5 6.5 0 0 0 12 2.5z"/><rect x="9.2" y="17.8" width="5.6" height="1.8" rx=".9" fill="#7a6a8a"/><rect x="10" y="20.2" width="4" height="1.6" rx=".8" fill="#7a6a8a"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path fill="none" stroke="#2b2140" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M9 7L4.5 11.5 9 16"/><path fill="none" stroke="#2b2140" stroke-width="2.6" stroke-linecap="round" d="M5 11.5h9a5 5 0 0 1 0 10h-2"/></svg>',
  gift: '<svg viewBox="0 0 24 24"><rect x="3" y="9" width="18" height="12" rx="2" fill="#ff6b3d"/><rect x="2" y="7" width="20" height="4" rx="1.5" fill="#ff8a5c"/><rect x="10.5" y="7" width="3" height="14" fill="#ffd23f"/><path d="M12 7c-2-4-6-4-6-1.5S9.5 7 12 7zm0 0c2-4 6-4 6-1.5S14.5 7 12 7z" fill="#ffd23f"/></svg>',
  chest:
    '<svg viewBox="0 0 24 24"><path fill="#c98a4b" d="M3 10h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path fill="#e0a560" d="M5 4h14a2 2 0 0 1 2 2v4H3V6a2 2 0 0 1 2-2z"/><rect x="3" y="9.2" width="18" height="2.2" fill="#8a5a2b"/><rect x="10" y="8" width="4" height="5.5" rx="1" fill="#ffd23f" stroke="#b07a00" stroke-width=".8"/></svg>',
  album:
    '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2.5" fill="#7b61ff"/><rect x="4" y="3" width="3.5" height="18" rx="1.5" fill="#5a40d8"/><path d="M14 7l3.2 4L14 17l-3.2-6z" fill="#ffd23f"/><path d="M14 17l-.6 2.6" stroke="#fff" stroke-width="1"/></svg>',
  shop: '<svg viewBox="0 0 24 24"><path fill="#2ec4b6" d="M5 8h14l-1.2 12a1.6 1.6 0 0 1-1.6 1.4H7.8a1.6 1.6 0 0 1-1.6-1.4z"/><path fill="none" stroke="#138a7f" stroke-width="2" stroke-linecap="round" d="M9 10V7a3 3 0 0 1 6 0v3"/></svg>',
  profile:
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.3" fill="#ff8a5c"/><path fill="#ff6b3d" d="M3.5 21c.6-4.4 4-7 8.5-7s7.9 2.6 8.5 7z"/></svg>',
  calendar:
    '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2.5" fill="#fff" stroke="#2b2140" stroke-width="1.6"/><path d="M3 9.5h18V7.5a2.5 2.5 0 0 0-2.5-2.5h-13A2.5 2.5 0 0 0 3 7.5z" fill="#e5484d"/><rect x="7" y="3" width="2" height="4" rx="1" fill="#2b2140"/><rect x="15" y="3" width="2" height="4" rx="1" fill="#2b2140"/><path d="M8 15l2.5 2.5L16 12" fill="none" stroke="#2fb26a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  trophy:
    '<svg viewBox="0 0 24 24"><path fill="#ffc531" stroke="#c98a00" stroke-width="1" d="M7 3h10v5a5 5 0 0 1-10 0z"/><path fill="none" stroke="#c98a00" stroke-width="1.8" d="M7 5H4.5v1.5A3.5 3.5 0 0 0 8 10M17 5h2.5v1.5A3.5 3.5 0 0 1 16 10"/><rect x="11" y="12.5" width="2" height="4" fill="#c98a00"/><rect x="7.5" y="16.5" width="9" height="4" rx="1.2" fill="#8a5a2b"/></svg>',
  kite: '<svg viewBox="0 0 24 24"><path fill="#ff4f6d" d="M12 2l6 7-6 9-6-9z"/><path fill="#c9244a" d="M12 2v16l-6-9z"/><path fill="none" stroke="#2b2140" stroke-width="1.2" stroke-linecap="round" d="M12 18c-1 1.5 1 2.5 0 4"/></svg>',
  level:
    '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="2" height="18" rx="1" fill="#7a6a8a"/><path fill="#2fb26a" d="M7 4h11l-2.5 4L18 12H7z"/></svg>',
  combo:
    '<svg viewBox="0 0 24 24"><path fill="none" stroke="#3fa9f5" stroke-width="2.4" stroke-linecap="round" d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/></svg>',
  city: '<svg viewBox="0 0 24 24"><path fill="#d99a80" d="M2 21V12h4V8h4v5h3V5l3-2 3 2v16z"/><path fill="#ff8fa8" d="M6 8l2-3 2 3z"/><rect x="15" y="8" width="2" height="2" fill="#fff"/><rect x="15" y="13" width="2" height="2" fill="#fff"/></svg>',
  tool: '',
  check:
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#2fb26a"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path fill="#ffc531" stroke="#c98a00" stroke-width="1.2" d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6z"/><circle cx="12" cy="19.5" r="2" fill="#c98a00"/></svg>',
  wind: '<svg viewBox="0 0 24 24"><path fill="none" stroke="#3fa9f5" stroke-width="2.4" stroke-linecap="round" d="M3 9h10a3 3 0 1 0-3-3M3 14h14a3 3 0 1 1-3 3"/></svg>',
  festival:
    '<svg viewBox="0 0 24 24"><path fill="#ff4f6d" d="M12 2l5 6-5 8-5-8z"/><path fill="#c9244a" d="M12 2v14l-5-8z"/><path fill="none" stroke="#7a4a2a" stroke-width="1.3" d="M12 16c-1 2 1 3 0 6"/><circle cx="4" cy="5" r="1.6" fill="#ffc531"/><circle cx="20" cy="4" r="1.3" fill="#2ec4b6"/><circle cx="19.5" cy="13" r="1.5" fill="#7b61ff"/><circle cx="4.5" cy="14" r="1.2" fill="#ff7a1a"/></svg>',
  play: '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="4" fill="#fff" opacity=".25"/><path d="M10 8.5v7l6-3.5z" fill="#fff"/></svg>',
};
ICONS.tool = ICONS.bulb;

export function $(sel: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(sel);
  if (!el) throw new Error(`Missing element ${sel}`);
  return el;
}

let toastTimer = 0;
export function toast(text: string): void {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('show'), 2000);
}

export function wait(ms: number): Promise<void> {
  return new Promise((r) => window.setTimeout(r, ms));
}

/** Format a number for display with thousands separators, e.g. 12500 -> "12,500". */
export function fmt(n: number): string {
  const s = String(Math.round(Math.abs(n)));
  return (n < 0 ? '-' : '') + s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Animate a number in an element from `from` to `to`. */
export function countUp(el: HTMLElement, from: number, to: number, ms: number, onTick?: () => void): Promise<void> {
  return new Promise((resolve) => {
    const start = performance.now();
    let last = from;
    const frame = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      const v = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      if (v !== last) {
        last = v;
        onTick?.();
      }
      el.textContent = fmt(v);
      if (p < 1) requestAnimationFrame(frame);
      else resolve();
    };
    requestAnimationFrame(frame);
  });
}

/** Fly a small copy of an icon from one element to another (e.g. a star into the star counter). */
export function flyIcon(html: string, from: HTMLElement, to: HTMLElement, ms = 550): Promise<void> {
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'flying-icon';
  el.innerHTML = html;
  el.style.left = `${a.left + a.width / 2 - 14}px`;
  el.style.top = `${a.top + a.height / 2 - 14}px`;
  document.body.appendChild(el);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const anim = el.animate(
    [
      { transform: 'translate(0,0) scale(1.4)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(1.1)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.6)`, opacity: 0.9 },
    ],
    { duration: ms, easing: 'cubic-bezier(.5,0,.6,1)' },
  );
  return new Promise((resolve) => {
    anim.onfinish = () => {
      el.remove();
      to.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 200 });
      resolve();
    };
  });
}
