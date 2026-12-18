/**
 * Crossfade slideshow: arrows, dots, swipe, arrow keys while focused, and autoplay that pauses on hover, on focus,
 * in a hidden tab and entirely under `prefers-reduced-motion`.
 */
const INTERVAL_MS = 5500;

export function initSlideshows(): void {
  for (const root of document.querySelectorAll<HTMLElement>("[data-slideshow]")) setup(root);
}

function setup(root: HTMLElement): void {
  const slides = [...root.querySelectorAll<HTMLElement>("[data-slide]")];
  const dots = [...root.querySelectorAll<HTMLButtonElement>("[data-slideshow-dot]")];
  const track = root.querySelector<HTMLElement>("[data-slideshow-track]");
  if (slides.length < 2 || !track) return;

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let index = 0;
  let timer: number | undefined;
  let hovered = false;
  let focused = false;

  const show = (next: number) => {
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === index;
      slide.classList.toggle("is-active", active);
      if (active) slide.removeAttribute("aria-hidden");
      else slide.setAttribute("aria-hidden", "true");
      const img = slide.querySelector("img");
      if (active && img) img.loading = "eager";
    });
    dots.forEach((dot, i) => (i === index ? dot.setAttribute("aria-current", "true") : dot.removeAttribute("aria-current")));
    // Start loading the following slide before it fades in.
    const upcoming = slides[(index + 1) % slides.length]?.querySelector("img");
    if (upcoming) upcoming.loading = "eager";
  };

  const stop = () => {
    window.clearInterval(timer);
    timer = undefined;
  };
  const start = () => {
    stop();
    if (reduced.matches || hovered || focused || document.hidden) return;
    timer = window.setInterval(() => show(index + 1), INTERVAL_MS);
  };
  const step = (delta: number) => {
    show(index + delta);
    start();
  };

  root.querySelector("[data-slideshow-next]")?.addEventListener("click", () => step(1));
  root.querySelector("[data-slideshow-prev]")?.addEventListener("click", () => step(-1));
  dots.forEach((dot, i) =>
    dot.addEventListener("click", () => {
      show(i);
      start();
    }),
  );

  root.addEventListener("mouseenter", () => {
    hovered = true;
    stop();
  });
  root.addEventListener("mouseleave", () => {
    hovered = false;
    start();
  });
  root.addEventListener("focusin", () => {
    focused = true;
    stop();
  });
  root.addEventListener("focusout", (event) => {
    if (!root.contains(event.relatedTarget as Node | null)) {
      focused = false;
      start();
    }
  });
  root.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") step(1);
    else if (event.key === "ArrowRight") step(-1);
  });
  document.addEventListener("visibilitychange", start);
  reduced.addEventListener("change", start);

  // Swipe: in RTL the next slide comes from the left, so a swipe to the right advances.
  let startX = 0;
  let startY = 0;
  track.addEventListener(
    "touchstart",
    (event) => {
      const touch = event.touches[0];
      if (!touch) return;
      startX = touch.clientX;
      startY = touch.clientY;
    },
    { passive: true },
  );
  track.addEventListener(
    "touchend",
    (event) => {
      const touch = event.changedTouches[0];
      if (!touch) return;
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx > 0 ? 1 : -1);
    },
    { passive: true },
  );

  start();
}
