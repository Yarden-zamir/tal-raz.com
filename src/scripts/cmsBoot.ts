/**
 * The one client entry of every public page: shared widgets, published/draft CMS hydration, trusted-editor PR preview
 * receiver, and (for owners on the live host, or draft/preview sessions) the lazily loaded inline editor and toolbar.
 */
import "kitshn-cms/widgets.css";
import studioCssUrl from "kitshn-cms/styles.css?url";
import { getMe } from "kitshn-cms/client";
import { getActiveDraftId } from "kitshn-cms/drafts";
import type { EditorConfig } from "kitshn-cms/editor";
import { hydrateCms, type CmsManifest } from "kitshn-cms/hydrate";
import { initLightbox, initSlideshow, initYouTubeFacades } from "kitshn-cms/widgets";
import { cmsConfig, isPreviewMode } from "../lib/cmsConfig";
import { markNoPrefetch, registerServiceWorker } from "../lib/speed";
import { collectTemplates, onHydrate, prepareNewTour, renderGallery, renderers, setYouTubeFacades } from "./cmsRender";

function readBuiltManifest(): CmsManifest | undefined {
  // Never short-circuit hydration on 404.astro where a CMS-added tour may need to reveal itself from live data.
  if (document.querySelector("[data-new-tour]")) return undefined;
  const raw = document.querySelector<HTMLMetaElement>('meta[name="kcms-built-manifest"]')?.content;
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as Partial<CmsManifest>;
    if (parsed && typeof parsed === "object" && parsed.sections && typeof parsed.sections === "object") {
      return parsed as CmsManifest;
    }
  } catch {
    // Ignore malformed build manifest.
  }
  return undefined;
}

function revealAuthSeparator(): void {
  const slot = document.querySelector("[data-cms-auth-slot]");
  const separator = document.querySelector<HTMLElement>("[data-cms-auth-separator]");
  if (slot?.childElementCount && separator) separator.hidden = false;
}

/** The kitshn sign-in URL that brings the owner back to this exact page (path, query and hash). */
function loginHref(): string {
  return `/_kitshn/login?next=${encodeURIComponent(location.pathname + location.search + location.hash)}`;
}

function renderPublicAdminLink(): void {
  if (new URLSearchParams(location.search).get("kcms_preview") === "1") return;
  const slots = document.querySelectorAll<HTMLElement>("[data-cms-auth-slot]");
  if (!slots.length) return;
  for (const slot of slots) {
    const link = document.createElement("a");
    link.href = loginHref();
    link.textContent = "כניסת מנהל";
    link.className = "kcms-auth-btn inline-flex min-h-10 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[0.85rem] text-current no-underline transition-opacity hover:underline focus-visible:opacity-100";
    link.dataset.astroPrefetch = "false";
    link.dataset.noPrerender = "";
    // The hash can change after render (in-page anchors), so rebuild the return path at click time.
    link.addEventListener("click", () => {
      link.href = loginHref();
    });
    slot.replaceChildren(link);
  }
  revealAuthSeparator();
}

const STUDIO_CSS_TIMEOUT_MS = 10_000;
let editorStylesPromise: Promise<void> | null = null;

/** Appends one Studio stylesheet `<link>`; rejects on `error` or timeout and removes the broken link. */
function attachStudioCss(href: string): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.dataset.kcmsStudioCss = "";
    const timer = setTimeout(() => fail(new Error(`Studio CSS timed out after ${STUDIO_CSS_TIMEOUT_MS} ms: ${href}`)), STUDIO_CSS_TIMEOUT_MS);
    function fail(error: Error): void {
      clearTimeout(timer);
      link.remove();
      reject(error);
    }
    link.addEventListener("load", () => {
      clearTimeout(timer);
      resolve();
    }, { once: true });
    link.addEventListener("error", () => fail(new Error(`Studio CSS failed to load: ${href}`)), { once: true });
    document.head.appendChild(link);
  });
}

/**
 * Attaches the Studio stylesheet only when the editor loads. A static `?url` import yields just the hashed URL, so
 * public pages ship none of the Studio CSS. A failed or stalled load retries once with a cache-busting query; if that
 * also fails the promise rejects (and resets, so a later call may try again) and the editor must not mount unstyled.
 */
function loadEditorStyles(): Promise<void> {
  editorStylesPromise ??= (async () => {
    try {
      await attachStudioCss(studioCssUrl);
    } catch (error) {
      console.warn("[tal-raz] Retrying Studio CSS", error);
      const retry = new URL(studioCssUrl, location.href);
      retry.searchParams.set("kcms_retry", String(Date.now()));
      await attachStudioCss(retry.href);
    }
  })().catch((error: unknown) => {
    editorStylesPromise = null;
    throw error;
  });
  return editorStylesPromise;
}

type EditorModule = typeof import("kitshn-cms/editor");

/** Loads the Studio CSS and editor chunk together; resolves `null` (after logging) when either fails. */
async function loadEditor(): Promise<EditorModule | null> {
  const [styles, editor] = await Promise.allSettled([loadEditorStyles(), import("kitshn-cms/editor")]);
  if (styles.status === "fulfilled" && editor.status === "fulfilled") return editor.value;
  const reason = styles.status === "rejected" ? styles.reason : editor.status === "rejected" ? editor.reason : undefined;
  console.error("[tal-raz] The editor did not load, so it stays closed.", reason);
  return null;
}

/** A small, self-styled notice that the editor failed to load, with a reload button. */
function showEditorLoadNotice(): void {
  if (document.querySelector("[data-kcms-load-notice]")) return;
  const notice = document.createElement("div");
  notice.dataset.kcmsLoadNotice = "";
  notice.setAttribute("role", "alert");
  notice.dir = "rtl";
  notice.style.cssText =
    "position:fixed;inset-inline:12px;bottom:12px;z-index:2147483000;margin-inline:auto;max-width:28rem;" +
    "display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border-radius:8px;" +
    "background:#2b2722;color:#fff;font:500 14px/1.4 Heebo,Arial,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.25)";
  const text = document.createElement("span");
  text.textContent = "כלי העריכה לא נטען.";
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "טעינה מחדש";
  button.style.cssText =
    "min-height:40px;padding:6px 12px;border:0;border-radius:6px;background:#fff;color:#2b2722;font:inherit;cursor:pointer";
  button.addEventListener("click", () => location.reload());
  notice.append(text, button);
  document.body.appendChild(notice);
}

/** Lifts the `?draft=` veil that the layout's inline script sets before first paint. */
function liftDraftVeil(): void {
  delete document.documentElement.dataset.draftVeil;
}

/**
 * Lifts the draft veil as soon as the editor mounts a redesign draft's full-viewport preview frame (it adds
 * `kcms-draft-preview-active` to `<html>`), so the frame's own loading cover shows instead of the old live page.
 * Returns a function that stops watching.
 */
function liftDraftVeilOnPreviewMount(): () => void {
  const root = document.documentElement;
  if (root.dataset.draftVeil === undefined) return () => {};
  const observer = new MutationObserver(() => {
    if (!root.classList.contains("kcms-draft-preview-active")) return;
    liftDraftVeil();
    observer.disconnect();
  });
  observer.observe(root, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

const previewMode = isPreviewMode();
const draftParam = typeof cmsConfig.drafts === "object" ? cmsConfig.drafts.param : undefined;
const hasDraft = Boolean(getActiveDraftId(undefined, draftParam));
const builtManifest = !previewMode && !hasDraft ? readBuiltManifest() : undefined;
const config: EditorConfig = { ...cmsConfig, previewMode, builtManifest, renderers, renderGallery, onHydrate };

collectTemplates();
prepareNewTour();
initLightbox();
for (const slideshow of document.querySelectorAll("[data-slideshow]")) initSlideshow(slideshow);
setYouTubeFacades(initYouTubeFacades(document));
markNoPrefetch();
if (!previewMode) registerServiceWorker({ previewMode });

// A `?draft=` value that names no valid draft shows the live page at once.
if (!hasDraft && !previewMode) liftDraftVeil();
const stopVeilWatch = liftDraftVeilOnPreviewMount();

void (async () => {
  try {
    if (hasDraft || previewMode) {
      // Load Studio CSS and editor chunk in parallel with draft/preview hydration so draft banners and controls mount immediately.
      const editorReady = loadEditor();
      await hydrateCms(config);
      const editor = await editorReady;
      if (!editor) {
        if (!previewMode) {
          renderPublicAdminLink();
          showEditorLoadNotice();
        }
        return;
      }
      await editor.initCmsEditor(config);
      markNoPrefetch();
      revealAuthSeparator();
      return;
    }

    // Anonymous public fast path: render a lightweight sign-in link with 0 bytes of Studio CSS or editor JS.
    renderPublicAdminLink();
    const [, me] = await Promise.all([hydrateCms(config), getMe()]);
    if (me.signedIn && me.canControl) {
      const editor = await loadEditor();
      if (!editor) {
        // Keep the sign-in link and never mount an unstyled editor.
        showEditorLoadNotice();
        return;
      }
      for (const slot of document.querySelectorAll("[data-cms-auth-slot]")) slot.replaceChildren();
      await editor.initCmsEditor(config);
      markNoPrefetch();
      revealAuthSeparator();
    }
  } catch (error) {
    console.error("[tal-raz] CMS boot failed", error);
  } finally {
    stopVeilWatch();
    liftDraftVeil();
  }
})();
