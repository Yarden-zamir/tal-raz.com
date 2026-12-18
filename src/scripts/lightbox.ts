/**
 * One full-screen lightbox per page. Each gallery link carries `data-lightbox="<group>"` and points at the full image,
 * so the page still works without JavaScript. Optional `data-caption` and `data-actions` (JSON list of
 * `{label, href, kind}`) add a caption and buttons under the image.
 */

interface LightboxAction {
  label: string;
  href: string;
  kind?: "primary" | "whatsapp";
}

interface Item {
  src: string;
  alt: string;
  caption: string;
  actions: LightboxAction[];
}

function readActions(raw: string | undefined): LightboxAction[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(
          (a): a is LightboxAction =>
            typeof a === "object" && a !== null && typeof a.label === "string" && typeof a.href === "string",
        )
      : [];
  } catch {
    return [];
  }
}

export function initLightbox(): void {
  const dialog = document.querySelector<HTMLDialogElement>("[data-lightbox-dialog]");
  if (!dialog) return;
  const stage = dialog.querySelector<HTMLElement>("[data-lightbox-stage]");
  const image = dialog.querySelector<HTMLImageElement>("[data-lightbox-image]");
  const counter = dialog.querySelector<HTMLElement>("[data-lightbox-counter]");
  const caption = dialog.querySelector<HTMLElement>("[data-lightbox-caption]");
  const actions = dialog.querySelector<HTMLElement>("[data-lightbox-actions]");
  const zoomButton = dialog.querySelector<HTMLButtonElement>("[data-lightbox-zoom]");
  const prevButton = dialog.querySelector<HTMLButtonElement>("[data-lightbox-prev]");
  const nextButton = dialog.querySelector<HTMLButtonElement>("[data-lightbox-next]");
  const closeButton = dialog.querySelector<HTMLButtonElement>("[data-lightbox-close]");
  if (!stage || !image || !counter || !caption || !actions || !zoomButton || !prevButton || !nextButton || !closeButton) return;

  const groups = new Map<string, HTMLAnchorElement[]>();
  for (const link of document.querySelectorAll<HTMLAnchorElement>("a[data-lightbox]")) {
    const name = link.dataset.lightbox ?? "default";
    const list = groups.get(name) ?? [];
    list.push(link);
    groups.set(name, list);
  }

  let items: Item[] = [];
  let index = 0;
  let zoomed = false;
  let opener: HTMLElement | null = null;

  const toItem = (link: HTMLAnchorElement): Item => {
    const thumb = link.querySelector("img");
    return {
      src: link.href,
      alt: thumb?.alt ?? "",
      caption: link.dataset.caption ?? "",
      actions: readActions(link.dataset.actions),
    };
  };

  const setZoom = (value: boolean) => {
    // Measure the fitted size before the zoomed class lifts the size limits.
    const fitted = image.getBoundingClientRect().width || 1;
    zoomed = value;
    dialog.classList.toggle("is-zoomed", zoomed);
    zoomButton.setAttribute("aria-pressed", String(zoomed));
    zoomButton.querySelector<HTMLElement>('[data-zoom-icon="in"]')!.hidden = zoomed;
    zoomButton.querySelector<HTMLElement>('[data-zoom-icon="out"]')!.hidden = !zoomed;
    if (zoomed) {
      // Show the file at full resolution, or 1.8× the fitted size when the file is barely larger, and centre it.
      const width = image.naturalWidth > fitted * 1.3 ? image.naturalWidth : fitted * 1.8;
      image.style.width = `${Math.round(width)}px`;
      requestAnimationFrame(() => {
        stage.scrollTop = 0;
        stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / -2;
      });
    } else {
      image.style.width = "";
    }
  };

  const render = () => {
    const item = items[index];
    if (!item) return;
    setZoom(false);
    image.style.opacity = "0";
    const ready = () => {
      image.style.opacity = "1";
      // Zoom only helps when the file holds more pixels than the screen shows.
      zoomButton.hidden = image.naturalWidth <= image.getBoundingClientRect().width * 1.15;
    };
    image.onload = ready;
    image.src = item.src;
    image.alt = item.alt;
    if (image.complete && image.naturalWidth) ready();
    counter.textContent = items.length > 1 ? `${index + 1} / ${items.length}` : "";
    caption.textContent = item.caption || item.alt;
    actions.replaceChildren(
      ...item.actions.map((action) => {
        const a = document.createElement("a");
        a.href = action.href;
        a.textContent = action.label;
        a.className =
          action.kind === "whatsapp" ? "btn btn-whatsapp" : "btn btn-primary";
        if (/^https?:/.test(action.href)) {
          a.target = "_blank";
          a.rel = "noopener";
        }
        return a;
      }),
    );
    const many = items.length > 1;
    prevButton.hidden = !many;
    nextButton.hidden = !many;
    // Warm the neighbours so arrows feel instant.
    for (const offset of [1, -1]) {
      const neighbour = items[(index + offset + items.length) % items.length];
      if (neighbour) new Image().src = neighbour.src;
    }
  };

  const go = (step: number) => {
    if (items.length < 2) return;
    index = (index + step + items.length) % items.length;
    render();
  };

  const open = (group: HTMLAnchorElement[], start: number, from: HTMLElement) => {
    items = group.map(toItem);
    index = start;
    opener = from;
    render();
    dialog.showModal();
    document.documentElement.style.overflow = "hidden";
    closeButton.focus();
  };

  dialog.addEventListener("close", () => {
    document.documentElement.style.overflow = "";
    setZoom(false);
    image.src = "data:,";
    opener?.focus();
  });

  for (const group of groups.values()) {
    group.forEach((link, i) => {
      link.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        open(group, i, link);
      });
    });
  }

  // RTL: the next image sits to the left.
  nextButton.addEventListener("click", () => go(1));
  prevButton.addEventListener("click", () => go(-1));
  closeButton.addEventListener("click", () => dialog.close());
  zoomButton.addEventListener("click", () => setZoom(!zoomed));
  // A mouse toggles zoom with one click; a touch screen with a double tap, so a single tap never jumps.
  const hover = matchMedia("(hover: hover)");
  image.addEventListener("click", () => {
    if (hover.matches && !zoomButton.hidden) setZoom(!zoomed);
  });
  image.addEventListener("dblclick", () => {
    if (!hover.matches && !zoomButton.hidden) setZoom(!zoomed);
  });
  stage.addEventListener("click", (event) => {
    if (event.target === stage && !zoomed) dialog.close();
  });

  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      go(-1);
    } else if (event.key === "z" || event.key === "Z" || event.key === "+") {
      if (!zoomButton.hidden) setZoom(!zoomed);
    }
  });

  let startX = 0;
  let startY = 0;
  let tracking = false;
  stage.addEventListener(
    "touchstart",
    (event) => {
      const touch = event.touches[0];
      if (zoomed || event.touches.length !== 1 || !touch) return;
      tracking = true;
      startX = touch.clientX;
      startY = touch.clientY;
    },
    { passive: true },
  );
  stage.addEventListener(
    "touchend",
    (event) => {
      const touch = event.changedTouches[0];
      if (!tracking || !touch) return;
      tracking = false;
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx > 0 ? 1 : -1);
    },
    { passive: true },
  );
}
