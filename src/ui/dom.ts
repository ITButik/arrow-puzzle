// Small DOM helpers and icons shared by all screens.

export const ICONS = {
  heart:
    '<svg viewBox="0 0 24 24"><path fill="#ff4f6d" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.5 1.1 4.3 2.4.8-1.3 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>',
  pause:
    '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.5" fill="#2b2140"/><rect x="14" y="5" width="4" height="14" rx="1.5" fill="#2b2140"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path fill="#2b2140" d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.6 7.6 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1l.4 2.6h4l.4-2.6c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5L19.4 13zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><path fill="#2b2140" d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h1zm2 0h6V8a3 3 0 0 0-6 0v2z"/></svg>',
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
};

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
      el.textContent = String(v);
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
