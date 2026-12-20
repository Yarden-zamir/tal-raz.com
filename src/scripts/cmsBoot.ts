/**
 * The one client entry of every public page: shared widgets, published/draft CMS hydration, trusted-editor PR preview
 * receiver, and (for owners on the live host) the inline editor and toolbar.
 */
import "kitshn-cms/styles.css";
import type { EditorConfig } from "kitshn-cms/editor";
import { hydrateCms } from "kitshn-cms/hydrate";
import { initLightbox, initSlideshow, initYouTubeFacades } from "kitshn-cms/widgets";
import { cmsConfig, isPreviewMode } from "../lib/cmsConfig";
import { markNoPrefetch, registerServiceWorker } from "../lib/speed";
import { collectTemplates, onHydrate, prepareNewTour, renderGallery, renderers, setYouTubeFacades } from "./cmsRender";

const previewMode = isPreviewMode();
const config: EditorConfig = { ...cmsConfig, previewMode, renderers, renderGallery, onHydrate };

collectTemplates();
prepareNewTour();
initLightbox();
for (const slideshow of document.querySelectorAll("[data-slideshow]")) initSlideshow(slideshow);
setYouTubeFacades(initYouTubeFacades(document));
markNoPrefetch();
if (!previewMode) registerServiceWorker();

void (async () => {
  try {
    // Load the editor chunk in parallel with published/draft hydration so `?draft=<slug>` previews mount immediately.
    const [, { initCmsEditor }] = await Promise.all([hydrateCms(config), import("kitshn-cms/editor")]);
    // In previewMode, kitshn-cms shows only the standalone preview banner (or nothing when embedded in Studio).
    await initCmsEditor(config);
    // The owner toolbar links to /admin/; keep hover prefetch off it.
    markNoPrefetch();
    // The footer shows a separator only next to a rendered login button.
    const slot = document.querySelector("[data-cms-auth-slot]");
    const separator = document.querySelector<HTMLElement>("[data-cms-auth-separator]");
    if (slot?.childElementCount && separator) separator.hidden = false;
  } finally {
    delete document.documentElement.dataset.draftVeil;
  }
})();
