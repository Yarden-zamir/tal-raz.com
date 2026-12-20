/**
 * Full-bleed hero slideshow: `[data-hero-autoplay]` holds `[data-slide]` figures and advances on its own every
 * `data-interval` milliseconds (default 4000) with a CSS crossfade.
 *
 * Unlike kitshn-cms `initSlideshow`, a pointer resting anywhere on the photo does not pause it: a full-bleed hero is
 * where the cursor usually sits. Only hovering or focusing `[data-hero-controls]` (arrows, dots) pauses it, and a
 * manual step restarts the timer. Calling `initHeroAutoplay` again on the same root cleans up the previous timer and
 * listeners (used when CMS hydration or live preview replaces the slides).
 */
export interface HeroAutoplay {
  goTo(index: number): void;
  destroy(): void;
  readonly index: number;
}

const cleanups = new WeakMap<HTMLElement, () => void>();

export function initHeroAutoplay(root: HTMLElement): HeroAutoplay {
  cleanups.get(root)?.();

  const controller = new AbortController();
  const { signal } = controller;
  const slides = [...root.querySelectorAll<HTMLElement>("[data-slide]")];
  const interval = Number(root.dataset.interval) || 4000;
  const controls = [...root.querySelectorAll<HTMLElement>("[data-hero-controls]")];
  const dots = root.querySelector<HTMLElement>("[data-slide-dots]");
  const label = (n: number) => `תמונה ${n} מתוך ${slides.length}`;
  let index = Math.max(0, slides.findIndex((slide) => slide.classList.contains("is-active")));
  let timer: ReturnType<typeof setTimeout> | undefined;
  let held = false;

  root.style.setProperty("--hero-interval", `${interval}ms`);
  root.setAttribute("aria-roledescription", "carousel");
  slides.forEach((slide, i) => {
    slide.setAttribute("role", "group");
    slide.setAttribute("aria-roledescription", "slide");
    slide.setAttribute("aria-label", label(i + 1));
  });

  const dotButtons = slides.map((_, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "hero-dot";
    dot.setAttribute("aria-label", label(i + 1));
    dot.addEventListener("click", () => step(i), { signal });
    return dot;
  });
  if (dots) {
    if (slides.length > 1) dots.replaceChildren(...dotButtons);
    else dots.replaceChildren();
  }

  /**
   * Start loading a slide's photo before it shows, so the crossfade never reveals a blank frame. Hidden slides keep
   * their URL in `data-src` until then, so the first paint fetches only the first photo.
   */
  function warm(i: number) {
    if (!slides.length) return;
    const img = slides[(i + slides.length) % slides.length]?.querySelector("img");
    if (!img) return;
    const deferred = img.getAttribute("data-src");
    if (deferred) {
      img.setAttribute("src", deferred);
      img.removeAttribute("data-src");
    }
    if (img.loading !== "eager") img.loading = "eager";
  }

  function goTo(i: number, initial = false) {
    if (!slides.length) return;
    index = ((i % slides.length) + slides.length) % slides.length;
    slides.forEach((slide, k) => {
      const active = k === index;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
      slide.inert = !active;
    });
    dotButtons.forEach((dot, k) => dot.setAttribute("aria-current", String(k === index)));
    root.dataset.heroIndex = String(index);
    warm(index);
    if (!initial) warm(index + 1);
  }

  function schedule() {
    clearTimeout(timer);
    timer = undefined;
    if (held || document.hidden || slides.length < 2) {
      return;
    }
    timer = setTimeout(() => {
      goTo(index + 1);
      schedule();
    }, interval);
  }

  function step(i: number) {
    goTo(i);
    schedule();
  }

  root.querySelector("[data-slide-prev]")?.addEventListener("click", () => step(index - 1), { signal });
  root.querySelector("[data-slide-next]")?.addEventListener("click", () => step(index + 1), { signal });

  for (const area of controls) {
    const hold = (on: boolean) => {
      if (held === on) return;
      held = on;
      if (!on) goTo(index);
      schedule();
    };
    area.addEventListener(
      "pointerenter",
      (event) => {
        if (event.pointerType === "mouse") hold(true);
      },
      { signal },
    );
    area.addEventListener("pointerleave", () => hold(false), { signal });
    area.addEventListener("focusin", () => hold(true), { signal });
    area.addEventListener(
      "focusout",
      (event) => {
        if (!area.contains(event.relatedTarget as Node | null)) hold(false);
      },
      { signal },
    );
    area.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        // Right to left: ArrowLeft moves forward.
        step(index + (event.key === "ArrowLeft" ? 1 : -1));
        event.preventDefault();
      },
      { signal },
    );
  }

  let startX: number | null = null;
  let startY = 0;
  root.addEventListener(
    "touchstart",
    (event) => {
      startX = event.touches[0]?.clientX ?? null;
      startY = event.touches[0]?.clientY ?? 0;
    },
    { passive: true, signal },
  );
  root.addEventListener(
    "touchend",
    (event) => {
      const touch = event.changedTouches[0];
      if (startX === null || !touch) return;
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      startX = null;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      // Right to left: a swipe to the right shows the next photo.
      step(index + (dx > 0 ? 1 : -1));
    },
    { passive: true, signal },
  );

  document.addEventListener(
    "visibilitychange",
    () => {
      if (!document.hidden) goTo(index);
      schedule();
    },
    { signal },
  );

  function destroy() {
    clearTimeout(timer);
    timer = undefined;
    controller.abort();
    cleanups.delete(root);
  }

  cleanups.set(root, destroy);

  goTo(index, true);
  // Warm the next photo once the page has loaded, well before the first crossfade.
  const warmNext = () => setTimeout(() => !signal.aborted && warm(index + 1), Math.min(2000, Math.max(250, interval / 3)));
  if (document.readyState === "complete") warmNext();
  else window.addEventListener("load", warmNext, { once: true, signal });
  schedule();

  return {
    goTo: step,
    destroy,
    get index() {
      return index;
    },
  };
}
