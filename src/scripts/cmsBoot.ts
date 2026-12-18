/**
 * The one client entry of every public page: the shared widgets, published CMS edits and, for owners, the editor.
 * Anonymous visitors get the footer's quiet owner login; Members with `control` get the owner toolbar.
 */
import "kitshn-cms/styles.css";
import type { EditorConfig } from "kitshn-cms/editor";
import { hydrateCms } from "kitshn-cms/hydrate";
import { initLightbox, initSlideshow, initYouTubeFacades } from "kitshn-cms/widgets";
import { baseConfig } from "../lib/cmsConfig";
import { markNoPrefetch, registerServiceWorker } from "../lib/speed";
import { collectTemplates, onHydrate, prepareNewTour, renderGallery, renderers, setYouTubeFacades } from "./cmsRender";

const config: EditorConfig = { ...baseConfig, renderers, renderGallery, onHydrate };

collectTemplates();
prepareNewTour();
initLightbox();
for (const slideshow of document.querySelectorAll("[data-slideshow]")) initSlideshow(slideshow);
setYouTubeFacades(initYouTubeFacades(document));
markNoPrefetch();
registerServiceWorker();

void (async () => {
  await hydrateCms(config);
  // The editor loads after the published content, so it never delays the page.
  const { initCmsEditor } = await import("kitshn-cms/editor");
  await initCmsEditor(config);
  // The owner toolbar links to /admin/; keep hover prefetch off it.
  markNoPrefetch();
  // The footer shows a separator only next to a rendered login button.
  const slot = document.querySelector("[data-cms-auth-slot]");
  const separator = document.querySelector<HTMLElement>("[data-cms-auth-separator]");
  if (slot?.childElementCount && separator) separator.hidden = false;
})();
