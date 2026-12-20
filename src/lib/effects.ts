export function flyToCart(el: HTMLElement): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cartLink = document.querySelector<HTMLElement>('a[href="#cart"].z-ic');
  if (!cartLink) return;
  const a = el.getBoundingClientRect();
  const b = cartLink.getBoundingClientRect();
  const dot = document.createElement('div');
  dot.className = 'fly';
  dot.style.left = `${a.left + a.width / 2 - 9}px`;
  dot.style.top = `${a.top + a.height / 2 - 9}px`;
  document.body.appendChild(dot);

  const anim = dot.animate(
    [
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      {
        transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${
          b.top + b.height / 2 - a.top - a.height / 2
        }px) scale(.3)`,
        opacity: 0.4,
      },
    ],
    { duration: 650, easing: 'cubic-bezier(.5,-.2,.7,1)' }
  );
  anim.onfinish = () => {
    dot.remove();
    cartLink.classList.add('bump');
    window.setTimeout(() => cartLink.classList.remove('bump'), 400);
  };
}

export function triggerBump(selector: string): void {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return;
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
  window.setTimeout(() => el.classList.remove('bump'), 400);
}

export function spawnRipple(button: HTMLButtonElement, clientX: number, clientY: number, detail: number): void {
  const r = button.getBoundingClientRect();
  const d = Math.max(r.width, r.height);
  const sp = document.createElement('span');
  sp.className = 'rip';
  sp.style.width = `${d}px`;
  sp.style.height = `${d}px`;
  sp.style.left = `${(detail ? clientX - r.left : r.width / 2) - d / 2}px`;
  sp.style.top = `${(detail ? clientY - r.top : r.height / 2) - d / 2}px`;
  button.appendChild(sp);
  window.setTimeout(() => sp.remove(), 600);
}

export function replayAnimation(el: HTMLElement | null, className: string): void {
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}
