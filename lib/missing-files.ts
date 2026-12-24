/**
 * Keeps a page alive while a new version of the site is going live.
 *
 * Cloudflare swaps versions one location at a time, so for a short while a page from the new version
 * can ask for a script that its location doesn't have yet. Next gives up after about two seconds and
 * replaces the whole page with "This page couldn't load". This runs before any other script, catches
 * the failed file, and asks for it again until it arrives. The visitor keeps the page they can see.
 *
 * Files from earlier versions stay online too: see scripts/keep-old-files.ts.
 *
 * The function is sent to the browser as text, so it can't use anything from outside itself.
 */
function retryMissingFiles() {
  const FILES = "/_next/static/";
  const RELOADED = "shifu-reloaded-for-update";
  const started = new Map<string, number>();
  const handled = new WeakSet<Element>();
  let letThrough = false;

  const address = (el: EventTarget | null) => {
    if (el instanceof HTMLScriptElement) return el.src;
    if (el instanceof HTMLLinkElement && el.rel === "stylesheet") return el.href;
    return "";
  };

  const giveUp = (el: Element) => {
    // One reload gets the newest version of the page. If that was tried moments ago, let Next show its error.
    try {
      if (Date.now() - Number(sessionStorage.getItem(RELOADED)) > 5 * 60_000) {
        sessionStorage.setItem(RELOADED, String(Date.now()));
        location.reload();
        return;
      }
    } catch {}
    letThrough = true;
    el.dispatchEvent(new Event("error"));
    letThrough = false;
  };

  const retry = (el: HTMLScriptElement | HTMLLinkElement) => {
    // Running a file twice would start the page twice.
    if (handled.has(el)) return;
    handled.add(el);
    const url = address(el);
    const first = started.get(url) ?? Date.now();
    started.set(url, first);
    const waited = Date.now() - first;
    // While the page is still starting, its content is already on screen, so waiting costs little.
    // Later, someone has asked for something and is waiting for it.
    if (waited > (performance.now() - waited < 15_000 ? 120_000 : 15_000)) {
      started.delete(url);
      return giveUp(el);
    }
    setTimeout(() => {
      let again: HTMLScriptElement | HTMLLinkElement;
      if (el instanceof HTMLScriptElement) {
        again = document.createElement("script");
        // Next finds its files by the address as written, so copy it rather than the full URL.
        again.setAttribute("src", el.getAttribute("src")!);
      } else {
        again = el.cloneNode() as HTMLLinkElement;
      }
      // Whoever was waiting for the first request hears about it from this one.
      again.onload = () => {
        started.delete(url);
        el.dispatchEvent(new Event("load"));
      };
      again.onerror = () => el.dispatchEvent(new Event("error"));
      if (el instanceof HTMLLinkElement && el.isConnected) el.replaceWith(again);
      else document.head.appendChild(again);
    }, Math.min(500 + waited / 2, 5_000));
  };

  addEventListener(
    "error",
    (event) => {
      const el = event.target;
      if (letThrough || !address(el).startsWith(location.origin + FILES)) return;
      event.stopImmediatePropagation();
      retry(el as HTMLScriptElement | HTMLLinkElement);
    },
    true,
  );

  // A file can fail before this runs, because the browser holds scripts back until the styles arrive.
  for (const entry of performance.getEntriesByType("resource") as PerformanceResourceTiming[]) {
    if (entry.responseStatus < 400) continue;
    for (const el of document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>("script[src], link[rel=stylesheet]")) {
      if (address(el) === entry.name && entry.name.startsWith(location.origin + FILES)) retry(el);
    }
  }
}

export const RETRY_MISSING_FILES = `(${retryMissingFiles.toString()})()`;
