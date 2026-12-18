/**
 * The full-bleed hero slideshow of the variants: `[data-hero-autoplay]` holds `[data-slide]` figures and advances on
 * its own every `data-interval` milliseconds (default 4000) with a CSS crossfade.
 *
 * Unlike kitshn-cms `initSlideshow`, a pointer resting anywhere on the photo does not pause it: a full-bleed hero is
 * where the cursor usually sits. Only hovering or focusing `[data-hero-controls]` (arrows, dots) pauses it, and a
 * manual step restarts the timer. With `prefers-reduced-motion` it keeps advancing; CSS drops the zoom and keeps a
 * gentle fade. It stops while the tab is hidden. The current slide is on `data-hero-index`, and an optional
 * `[data-hero-progress]` element restarts its fill animation with each slide.
 */
export interface HeroAutoplay {
  goTo(index: number): void;
  readonly index: number;
}

export function initHeroAutoplay(root: HTMLElement): HeroAutoplay {
  const slides = [...root.querySelectorAll<HTMLElement>("[data-slide]")];
  const interval = Number(root.dataset.interval) || 4000;
  const controls = [...root.querySelectorAll<HTMLElement>("[data-hero-controls]")];
  const dots = root.querySelector<HTMLElement>("[data-slide-dots]");
  const progress = root.querySelector<HTMLElement>("[data-hero-progress]");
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
    dot.addEventListener("click", () => step(i));
    return dot;
  });
  if (dots && slides.length > 1) dots.replaceChildren(...dotButtons);

  /** Start loading a slide's photo before it shows, so the crossfade never reveals a blank frame. */
  function warm(i: number) {
    const img = slides[(i + slides.length) % slides.length]?.querySelector("img");
    if (img && img.loading !== "eager") img.loading = "eager";
  }

  function goTo(i: number) {
    index = ((i % slides.length) + slides.length) % slides.length;
    slides.forEach((slide, k) => {
      const active = k === index;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
      slide.inert = !active;
    });
    dotButtons.forEach((dot, k) => dot.setAttribute("aria-current", String(k === index)));
    root.dataset.heroIndex = String(index);
    warm(index + 1);
    if (progress) {
      progress.classList.remove("is-running");
      void progress.offsetWidth; // restart the CSS animation
      if (!held && !document.hidden) progress.classList.add("is-running");
    }
  }

  function schedule() {
    clearTimeout(timer);
    timer = undefined;
    if (held || document.hidden || slides.length < 2) {
      progress?.classList.remove("is-running");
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

  root.querySelector("[data-slide-prev]")?.addEventListener("click", () => step(index - 1));
  root.querySelector("[data-slide-next]")?.addEventListener("click", () => step(index + 1));

  for (const area of controls) {
    const hold = (on: boolean) => {
      if (held === on) return;
      held = on;
      if (!on) goTo(index);
      schedule();
    };
    area.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") hold(true);
    });
    area.addEventListener("pointerleave", () => hold(false));
    area.addEventListener("focusin", () => hold(true));
    area.addEventListener("focusout", (event) => {
      if (!area.contains(event.relatedTarget as Node | null)) hold(false);
    });
    area.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      // Right to left: ArrowLeft moves forward.
      step(index + (event.key === "ArrowLeft" ? 1 : -1));
      event.preventDefault();
    });
  }

  let startX: number | null = null;
  let startY = 0;
  root.addEventListener(
    "touchstart",
    (event) => {
      startX = event.touches[0]?.clientX ?? null;
      startY = event.touches[0]?.clientY ?? 0;
    },
    { passive: true },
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
    { passive: true },
  );

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) goTo(index);
    schedule();
  });

  goTo(index);
  warm(1);
  warm(2);
  schedule();

  return {
    goTo: step,
    get index() {
      return index;
    },
  };
}
