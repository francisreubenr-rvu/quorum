/**
 * Shared, minimal motion helpers for the Quorum landing page.
 * Spring-style scroll reveals, cursor-tilt, count-up numerics, curtain
 * reveal, and rule draw-in — all direct DOM manipulation (no React
 * re-renders) for efficiency. Ported from the Claude Design source
 * (motion.js) with no behavioral changes.
 */

const SPRING = 'cubic-bezier(.16,1,.3,1)';
const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initReveal(root: ParentNode = document): () => void {
  const els = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
  if (!els.length) return () => {};
  if (!('IntersectionObserver' in window) || reducedMotion()) return () => {};

  els.forEach((el) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(18px)';
    el.style.transition = `opacity .6s ${SPRING}, transform .6s ${SPRING}`;
  });

  const reveal = (el: HTMLElement) => {
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
  };
  const staggerCount = new Map<Element | null, number>();
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target as HTMLElement;
        const parent = el.parentElement;
        const idx = staggerCount.get(parent) || 0;
        staggerCount.set(parent, idx + 1);
        const delay = Math.min(idx * 70, 280);
        setTimeout(() => reveal(el), delay);
        observer.unobserve(el);
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -10% 0px' }
  );
  els.forEach((el) => observer.observe(el));
  // Safety net: never let content stay permanently hidden if the observer
  // misses an element (e.g. zero-height ancestor during initial paint).
  const safety = setTimeout(() => {
    els.forEach(reveal);
    observer.disconnect();
  }, 1800);
  return () => {
    observer.disconnect();
    clearTimeout(safety);
  };
}

export function initTilt(root: ParentNode = document): () => void {
  if (window.matchMedia('(pointer: coarse)').matches || reducedMotion()) return () => {};
  const els = Array.from(root.querySelectorAll<HTMLElement>('[data-tilt]'));
  const cleanups: Array<() => void> = [];
  els.forEach((el) => {
    let raf: number | null = null;
    el.style.transition = `transform .25s cubic-bezier(.34,1.56,.64,1)`;
    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        el.style.transform = `perspective(700px) rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 8).toFixed(2)}deg) translateY(-3px)`;
        raf = null;
      });
    };
    const onLeave = () => {
      el.style.transform = 'perspective(700px) rotateX(0) rotateY(0) translateY(0)';
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    cleanups.push(() => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    });
  });
  return () => cleanups.forEach((fn) => fn());
}

export function initCountUp(root: ParentNode = document): () => void {
  const els = Array.from(root.querySelectorAll<HTMLElement>('[data-countup]'));
  if (!els.length) return () => {};
  const finish = (el: HTMLElement) => {
    el.textContent = (parseFloat(el.dataset.countup || '0') || 0) + (el.dataset.countupSuffix || '');
  };
  if (!('IntersectionObserver' in window)) {
    els.forEach(finish);
    return () => {};
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target as HTMLElement;
        const target = parseFloat(el.dataset.countup || '0') || 0;
        const suffix = el.dataset.countupSuffix || '';
        if (reducedMotion()) {
          el.textContent = target + suffix;
          observer.unobserve(el);
          return;
        }
        const duration = 900;
        const start = performance.now();
        function tick(now: number) {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = Math.round(target * eased) + suffix;
          if (t < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        observer.unobserve(el);
      });
    },
    { threshold: 0.4 }
  );
  els.forEach((el) => observer.observe(el));
  // Safety net: if the observer never fires, snap to the final value so the
  // headline metric can never render permanently as 0.
  const safety = setTimeout(() => {
    els.forEach(finish);
    observer.disconnect();
  }, 2500);
  return () => {
    observer.disconnect();
    clearTimeout(safety);
  };
}

export function initCurtain(root: ParentNode = document): () => void {
  const groups = Array.from(root.querySelectorAll<HTMLElement>('[data-curtain]'));
  if (!groups.length) return () => {};
  const cleanups: Array<() => void> = [];
  groups.forEach((group) => {
    const panels = Array.from(group.querySelectorAll<HTMLElement>('[data-curtain-panel]'));
    if (!panels.length || reducedMotion()) return;
    panels.forEach((p) => {
      p.style.transition = 'transform .9s cubic-bezier(.65,0,.35,1)';
    });
    let opened = false;
    const open = () => {
      if (opened) return;
      opened = true;
      panels.forEach((p) => {
        const dir = p.getAttribute('data-curtain-panel') === 'left' ? '-100%' : '100%';
        p.style.transform = `translateX(${dir})`;
      });
    };
    if (!('IntersectionObserver' in window)) {
      open();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            open();
            observer.disconnect();
          }
        });
      },
      { threshold: 0.3 }
    );
    observer.observe(group);
    const safety = setTimeout(open, 2200);
    cleanups.push(() => {
      observer.disconnect();
      clearTimeout(safety);
    });
  });
  return () => cleanups.forEach((fn) => fn());
}

export function initRules(root: ParentNode = document): () => void {
  const els = Array.from(root.querySelectorAll<HTMLElement>('[data-rule]'));
  if (!els.length || !('IntersectionObserver' in window) || reducedMotion()) return () => {};
  const cleanups: Array<() => void> = [];
  els.forEach((el) => {
    const target = el.style.width;
    if (!target) return;
    el.style.width = '0px';
    el.style.transition = 'width .8s cubic-bezier(.65,0,.35,1) .15s';
    const draw = () => {
      el.style.width = target;
    };
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            draw();
            observer.disconnect();
          }
        });
      },
      { threshold: 0.5 }
    );
    observer.observe(el);
    const safety = setTimeout(draw, 2000);
    cleanups.push(() => {
      observer.disconnect();
      clearTimeout(safety);
    });
  });
  return () => cleanups.forEach((fn) => fn());
}

export function initPageMotion(root: ParentNode = document): () => void {
  const cleanups = [initReveal(root), initTilt(root), initCountUp(root), initCurtain(root), initRules(root)];
  return () => cleanups.forEach((fn) => fn && fn());
}
