interface VideoEmbedProps {
  /** Path to an MP4 in /public/videos/. */
  src: string;
  /** Caption shown below the video. */
  title: string;
  /** Optional poster image; falls back to the video's first frame. */
  poster?: string;
  /** Optional duration badge, e.g. "2:15". */
  duration?: string;
  /** Optional .vtt captions path. Rendered as a <track> when present. */
  captions?: string;
}

/**
 * Local MP4 embedded inside a Learn article. Native controls, metadata-only
 * preload, fixed 16:9 box so the drawer doesn't reflow when the video loads.
 */
export function VideoEmbed({
  src,
  title,
  poster,
  duration,
  captions,
}: VideoEmbedProps) {
  return (
    <figure className="my-4">
      <div className="aspect-video w-full overflow-hidden rounded-lg border border-surface-border bg-black">
        <video
          controls
          preload="metadata"
          poster={poster}
          playsInline
          className="h-full w-full"
        >
          <source src={src} type="video/mp4" />
          {captions && (
            <track kind="captions" src={captions} srcLang="en" label="English" default />
          )}
        </video>
      </div>
      <figcaption className="mt-1.5 flex items-center gap-2 text-xs text-text-secondary">
        <span>{title}</span>
        {duration && (
          <span className="rounded bg-surface-secondary px-1.5 py-0.5 text-text-muted">
            {duration}
          </span>
        )}
      </figcaption>
    </figure>
  );
}
