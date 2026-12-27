import { useSpotifyActivity } from "@/hooks/use-spotify"
import { IconArrowUpRight } from "@tabler/icons-react"
import { SpotifyLogo } from "./spotify-logo"

function SpotifySkeleton() {
  return (
    <div
      aria-hidden="true"
      className="w-full min-w-0 max-w-sm rounded-2xl border border-border bg-background motion-safe:animate-pulse"
    >
      <div className="flex items-center gap-3 px-4 pt-4">
        <div className="size-16 shrink-0 rounded-[4px] bg-muted lg:rounded-[8px]" />
        <div className="flex min-w-0 flex-col gap-2">
          <div className="h-3 w-20 max-w-full rounded bg-muted" />
          <div className="h-4 w-32 max-w-full rounded bg-muted" />
          <div className="h-3 w-24 max-w-full rounded bg-muted" />
        </div>
      </div>
      <div className="px-4 py-3">
        <div className="h-[21px] w-[76px] rounded bg-muted" />
      </div>
    </div>
  )
}

export function SpotifyActivity() {
  const { data, isLoading, isError } = useSpotifyActivity()

  if (isLoading) {
    return <SpotifySkeleton />
  }
  if (
    isError ||
    !data?.songUrl?.startsWith("https://open.spotify.com/track/")
  ) {
    return null
  }

  return (
    <a
      href={data.songUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="group block w-full min-w-0 max-w-sm rounded-2xl border border-border bg-background shadow-sm transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <div className="flex items-start gap-3 px-4 pt-4">
        {data.albumImageUrl && (
          <img
            src={data.albumImageUrl}
            alt={data.album}
            width={64}
            height={64}
            className="size-16 shrink-0 rounded-[4px] object-contain lg:rounded-[8px]"
          />
        )}
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {data.isPlaying && (
              <span
                aria-hidden="true"
                className="size-1.5 shrink-0 rounded-full bg-green-600 dark:bg-green-400"
              />
            )}
            {data.isPlaying ? "Now Playing" : "Last Played"}
          </p>
          <p className="text-sm font-bold text-foreground wrap-anywhere">
            {data.title}
            {data.explicit && (
              <>
                {" "}
                <span
                  className="inline-flex rounded bg-muted px-1 text-[10px] leading-4 font-semibold text-muted-foreground"
                  title="Explicit"
                >
                  <span aria-hidden="true">E</span>
                  <span className="sr-only">Explicit</span>
                </span>
              </>
            )}
          </p>
          <p className="text-sm text-muted-foreground wrap-anywhere">
            {data.artist}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between pl-1 pr-4">
        <SpotifyLogo />
        <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground group-hover:underline group-focus-visible:underline">
          Open Spotify
          <IconArrowUpRight aria-hidden="true" className="size-3 shrink-0" />
        </span>
      </div>
    </a>
  )
}
