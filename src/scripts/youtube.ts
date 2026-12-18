/** Swaps a thumbnail link for a privacy-enhanced YouTube player only when the visitor asks to play it. */
export function initYouTubeFacades(): void {
  for (const link of document.querySelectorAll<HTMLAnchorElement>("a[data-yt]")) {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
      const id = link.dataset.yt;
      if (!id || !/^[\w-]{11}$/.test(id)) return;
      event.preventDefault();
      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&hl=he`;
      iframe.title = link.dataset.ytTitle ?? "סרטון";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.className = "absolute inset-0 size-full border-0";
      link.replaceWith(iframe);
      iframe.focus();
    });
  }
}
