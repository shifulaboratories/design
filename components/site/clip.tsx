"use client";

import * as React from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Moving previews on component cards. A clip is only in the page while its card is well in view, so a
 * gallery of hundreds holds a handful of small silent videos at a time. While the page scrolls they all
 * hold still and none start, which keeps scrolling as smooth as with plain images. Nothing plays, or downloads,
 * with reduced motion or data saving on, and a device that can't keep up drops back to playing on hover.
 */

const KEY = "sd-previews-paused";
/** The page counts as still this long after its last scroll event. */
const SETTLE = 180;

/** Calls every watcher when the page starts and stops scrolling, from one listener. */
const watchers = new Set<(scrolling: boolean) => void>();
let settling = 0;
function onScroll() {
  if (!settling) watchers.forEach((fn) => fn(true));
  clearTimeout(settling);
  settling = window.setTimeout(() => {
    settling = 0;
    watchers.forEach((fn) => fn(false));
  }, SETTLE);
}
function watchScroll(fn: (scrolling: boolean) => void) {
  if (!watchers.size) window.addEventListener("scroll", onScroll, { passive: true });
  watchers.add(fn);
  return () => {
    watchers.delete(fn);
    if (!watchers.size) window.removeEventListener("scroll", onScroll);
  };
}

/**
 * Tells each card when it comes into or goes out of view. One observer serves them all, and it rests while
 * the page scrolls: checking hundreds of cards on every frame is what would make scrolling heavy.
 */
const cards = new Map<Element, (inView: boolean) => void>();
let observer: IntersectionObserver | undefined;
let unwatchScroll: (() => void) | undefined;
function watchView(card: Element, fn: (inView: boolean) => void) {
  observer ??= new IntersectionObserver((entries) => entries.forEach((e) => cards.get(e.target)?.(e.isIntersecting)), { threshold: 0.6 });
  unwatchScroll ??= watchScroll((scrolling) => (scrolling ? observer!.disconnect() : cards.forEach((_, el) => observer!.observe(el))));
  cards.set(card, fn);
  if (!settling) observer.observe(card);
  return () => {
    cards.delete(card);
    observer!.unobserve(card);
    if (cards.size) return;
    unwatchScroll?.();
    unwatchScroll = undefined;
  };
}

/** One media query for them all, too. */
let motion: MediaQueryList | undefined;
const lessMotion = () => (motion ??= window.matchMedia("(prefers-reduced-motion: reduce)"));
const watchMotion = (fn: () => void) => {
  lessMotion().addEventListener("change", fn);
  return () => lessMotion().removeEventListener("change", fn);
};
const useLessMotion = () => React.useSyncExternalStore(watchMotion, () => lessMotion().matches, () => true);

const listeners = new Set<() => void>();
/** This visit only: the device dropped too many frames. */
let struggling = false;

const store = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    window.addEventListener("storage", fn);
    return () => {
      listeners.delete(fn);
      window.removeEventListener("storage", fn);
    };
  },
  paused() {
    if (struggling) return true;
    try {
      return localStorage.getItem(KEY) === "1";
    } catch {
      return false;
    }
  },
  set(paused: boolean) {
    struggling = false;
    try {
      localStorage.setItem(KEY, paused ? "1" : "0");
    } catch {
      struggling = paused; // no storage: remember it for this visit
    }
    listeners.forEach((fn) => fn());
  },
  giveUp() {
    if (struggling) return;
    struggling = true;
    listeners.forEach((fn) => fn());
  },
};

const usePaused = () => React.useSyncExternalStore(store.subscribe, store.paused, () => false);
const savesData = () => !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

/** Stops or restarts every moving preview. Hidden from people who already asked for less motion. */
export function PreviewsToggle({ className }: { className?: string }) {
  const paused = usePaused();
  const Icon = paused ? Play : Pause;
  return (
    <button
      type="button"
      onClick={() => store.set(!paused)}
      className={cn(
        "inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:hidden",
        className,
      )}
    >
      <Icon aria-hidden className="size-4" />
      {paused ? "Play previews" : "Pause previews"}
    </button>
  );
}

/** Plays over the still image it sits on, filling the box they share, while in view or, when previews are paused, while `hovered`. */
export function Clip({ src, hovered }: { src: string; hovered: boolean }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [inView, setInView] = React.useState(false);
  const paused = usePaused();
  const reduced = useLessMotion();

  React.useEffect(() => {
    if (reduced || savesData()) return;
    return watchView(ref.current!.parentElement!, setInView);
  }, [reduced]);

  return (
    <>
      <span ref={ref} hidden />
      {inView && !reduced && (!paused || hovered) && <Film key={src} src={src} />}
    </>
  );
}

function Film({ src }: { src: string }) {
  const [shown, setShown] = React.useState(false);
  const ref = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    const video = ref.current!;
    // play() is refused in low-power mode, for one. The still image stays, so there is nothing to handle.
    const unwatch = watchScroll((scrolling) => (scrolling ? video.pause() : void video.play().catch(() => {})));
    const timer = window.setInterval(() => {
      const { droppedVideoFrames: dropped, totalVideoFrames: total } = video.getVideoPlaybackQuality();
      if (total > 60 && dropped / total > 0.3 && !document.hidden) store.giveUp();
    }, 3000);
    return () => {
      unwatch();
      clearInterval(timer);
      // Lets go of the download and the decoder now, not whenever the element is collected.
      video.removeAttribute("src");
      video.load();
    };
  }, []);

  return (
    <video
      ref={ref}
      src={src}
      autoPlay
      loop
      muted
      playsInline
      disablePictureInPicture
      disableRemotePlayback
      tabIndex={-1}
      aria-hidden
      onPlaying={() => setShown(true)}
      // A pixel shorter than the still, or browsers time the page by when the clip arrives.
      className={cn("absolute inset-x-0 top-0 h-[calc(100%-1px)] w-full object-cover transition-opacity duration-300", !shown && "opacity-0")}
    />
  );
}
