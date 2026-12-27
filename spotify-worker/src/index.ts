export interface Env {
  SPOTIFY_CLIENT_ID: string
  SPOTIFY_CLIENT_SECRET: string
  SPOTIFY_REFRESH_TOKEN: string
  CLIENT_ORIGIN: string
}

interface SpotifyTokenResponse {
  access_token: string
  token_type: string
  expires_in: number
}

const SPOTIFY_OAUTH_ERRORS = new Set([
  "invalid_client",
  "invalid_grant",
  "invalid_request",
  "invalid_scope",
  "unauthorized_client",
  "unsupported_grant_type",
])

interface SpotifyTrack {
  type: "track"
  name: string
  explicit: boolean
  artists: Array<{ name: string }>
  album: {
    name: string
    images: Array<{ url: string; height: number; width: number }>
  }
  external_urls: { spotify?: string }
}

interface SpotifyCurrentlyPlayingResponse {
  is_playing: boolean
  item: SpotifyTrack | { type: "episode" } | null
}

interface SpotifyRecentlyPlayedItem {
  track: SpotifyTrack
  played_at: string
}

interface SpotifyRecentlyPlayedResponse {
  items: Array<SpotifyRecentlyPlayedItem>
}

const CACHE_TTL_SECONDS = 180 // 3 minutes

function getTrackActivity(
  track: SpotifyTrack,
  isPlaying: boolean,
  playedAt?: string
) {
  const songUrl = track.external_urls.spotify
  if (!songUrl) {
    return null
  }

  return {
    isPlaying,
    title: track.name,
    artist: track.artists.map((artist) => artist.name).join(", "),
    album: track.album.name,
    albumImageUrl: track.album.images[0]?.url ?? "",
    songUrl,
    explicit: track.explicit,
    playedAt,
  }
}

function getAllowedOrigins(env: Env): Array<string> {
  return env.CLIENT_ORIGIN.split(",")
    .map((o) => o.trim())
    .filter(Boolean)
}

function resolveOrigin(request: Request, env: Env): string {
  const allowed = getAllowedOrigins(env)
  const requestOrigin = request.headers.get("origin") ?? ""
  return allowed.find((o) => o === requestOrigin) ?? allowed[0]
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext
  ): Promise<Response> {
    const allowedOrigin = resolveOrigin(request, env)

    const corsHeaders = {
      "Access-Control-Allow-Origin": allowedOrigin,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders })
    }

    const url = new URL(request.url)

    // Only handle expected API path(s)
    if (url.pathname !== "/") {
      return new Response("Not Found", { status: 404 })
    }

    const cache = caches.default
    const cacheKey = new Request(request.url)

    // Check cache first
    const cached = await cache.match(cacheKey)
    if (cached) {
      const cachedHeaders = new Headers(cached.headers)
      // Strip headers that should reflect the current response, not the cached one
      cachedHeaders.delete("Access-Control-Allow-Origin")
      cachedHeaders.delete("Access-Control-Allow-Methods")
      cachedHeaders.delete("Access-Control-Allow-Headers")
      cachedHeaders.delete("X-Cache")

      const response = new Response(cached.body, {
        status: cached.status,
        statusText: cached.statusText,
        headers: {
          ...Object.fromEntries(cachedHeaders),
          ...corsHeaders,
          "X-Cache": "HIT",
        },
      })
      return response
    }

    try {
      const accessToken = await getAccessToken(env)

      // Try currently playing first
      const currentlyPlaying = await fetch(
        "https://api.spotify.com/v1/me/player/currently-playing",
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      )

      let activity: ReturnType<typeof getTrackActivity> = null

      if (currentlyPlaying.status === 200) {
        const data =
          await currentlyPlaying.json<SpotifyCurrentlyPlayingResponse>()
        if (data.is_playing && data.item?.type === "track") {
          activity = getTrackActivity(data.item, true)
        }
      }

      // Fallback to recently played
      if (!activity) {
        const recentlyPlayed = await fetch(
          "https://api.spotify.com/v1/me/player/recently-played?limit=1",
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        )

        if (!recentlyPlayed.ok) {
          throw new Error(`Spotify API error: ${recentlyPlayed.status}`)
        }

        const recentData =
          await recentlyPlayed.json<SpotifyRecentlyPlayedResponse>()
        const lastTrack = recentData.items[0]
        if (lastTrack) {
          activity = getTrackActivity(
            lastTrack.track,
            false,
            lastTrack.played_at
          )
        }
      }

      const response = new Response(JSON.stringify(activity), {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}`,
          "X-Cache": "MISS",
          ...corsHeaders,
        },
      })

      // Clone the response for caching and strip CORS headers so future requests
      // get Origin-specific headers from resolveOrigin()
      const cacheResponse = response.clone()
      cacheResponse.headers.delete("Access-Control-Allow-Origin")
      cacheResponse.headers.delete("Access-Control-Allow-Methods")
      cacheResponse.headers.delete("Access-Control-Allow-Headers")

      ctx.waitUntil(cache.put(cacheKey, cacheResponse))

      return response
    } catch (error) {
      console.error(
        error instanceof Error ? error.message : "Spotify request failed",
        error
      )
      return new Response(
        JSON.stringify({ error: "Failed to fetch Spotify data" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      )
    }
  },
}

async function getAccessToken(env: Env): Promise<string> {
  const basic = btoa(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`)

  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: env.SPOTIFY_REFRESH_TOKEN,
    }),
  })

  if (!response.ok) {
    const data = await response.json().catch(() => null)
    const code =
      data && typeof data === "object" && "error" in data
        ? data.error
        : undefined
    const reason =
      typeof code === "string" && SPOTIFY_OAUTH_ERRORS.has(code)
        ? ` (${code})`
        : ""
    throw new Error(
      `Spotify token refresh failed: HTTP ${response.status}${reason}`
    )
  }

  const data = await response.json<SpotifyTokenResponse>()
  return data.access_token
}
