import { Film, Play } from "lucide-react";

/**
 * A video or GIF in a guide. Until the recording exists it shows a labelled
 * placeholder with the caption, so the guide reads fine without it.
 */
export function MediaSlot({ type, caption, src }: { type: "video" | "gif"; caption: string; src?: string }) {
  if (src) {
    return (
      <figure className="flex flex-col gap-2">
        {type === "video" ? (
          <video src={src} controls playsInline className="w-full border border-border" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={caption} className="w-full border border-border" />
        )}
        <figcaption className="text-sm text-muted">{caption}</figcaption>
      </figure>
    );
  }
  return (
    <figure className="flex flex-col gap-2">
      <div className="bg-grid relative flex aspect-video items-center justify-center border border-dashed border-border bg-surface">
        <div className="flex flex-col items-center gap-3 text-muted">
          <span className="flex size-12 items-center justify-center border border-border bg-background">
            {type === "video" ? <Play className="size-5" /> : <Film className="size-5" />}
          </span>
          <span className="label">{type === "video" ? "Video" : "GIF"} coming soon</span>
        </div>
      </div>
      <figcaption className="text-sm text-muted">{caption}</figcaption>
    </figure>
  );
}
