import { useQuery } from "@tanstack/react-query"

export interface SpotifyActivity {
  isPlaying: boolean
  title: string
  artist: string
  album: string
  albumImageUrl: string
  songUrl: string
  explicit?: boolean
  playedAt?: string
}

async function fetchSpotifyActivity(): Promise<SpotifyActivity | null> {
  const endpoint = import.meta.env.VITE_SPOTIFY_WORKER_URL
  if (!endpoint) {
    return null
  }

  const res = await fetch(endpoint, {
    headers: { Accept: "application/json" },
  })

  if (!res.ok) {
    throw new Error("Failed to fetch Spotify activity")
  }

  const data: unknown = await res.json()
  if (data === null) {
    return null
  }
  if (typeof data !== "object") {
    throw new Error("Invalid Spotify activity response")
  }

  const explicit = "explicit" in data ? data.explicit : undefined
  const playedAt = "playedAt" in data ? data.playedAt : undefined
  if (
    "isPlaying" in data &&
    typeof data.isPlaying === "boolean" &&
    "title" in data &&
    typeof data.title === "string" &&
    "artist" in data &&
    typeof data.artist === "string" &&
    "album" in data &&
    typeof data.album === "string" &&
    "albumImageUrl" in data &&
    typeof data.albumImageUrl === "string" &&
    "songUrl" in data &&
    typeof data.songUrl === "string" &&
    (explicit === undefined || typeof explicit === "boolean") &&
    (playedAt === undefined || typeof playedAt === "string")
  ) {
    return {
      isPlaying: data.isPlaying,
      title: data.title,
      artist: data.artist,
      album: data.album,
      albumImageUrl: data.albumImageUrl,
      songUrl: data.songUrl,
      explicit,
      playedAt,
    }
  }

  throw new Error("Invalid Spotify activity response")
}

export function useSpotifyActivity(enabled = true) {
  return useQuery<SpotifyActivity | null, Error>({
    queryKey: ["spotify-activity"],
    queryFn: fetchSpotifyActivity,
    enabled,
    staleTime: 1000 * 30, // 30 seconds
    refetchInterval: 1000 * 30, // refetch every 30 seconds when active
  })
}
