# Spotify Activity Cloudflare Worker

This Cloudflare Worker fetches your Spotify activity (currently playing or last played track) and exposes it via a simple JSON API with CORS enabled.

## How It Works

1. The worker uses a **Spotify Refresh Token** to get a temporary access token.
2. It first calls the **[Get Currently Playing Track](https://developer.spotify.com/documentation/web-api/reference/get-the-users-currently-playing-track)** endpoint.
3. If nothing is playing, it falls back to **[Get Recently Played Tracks](https://developer.spotify.com/documentation/web-api/reference/get-recently-played)**.
4. It returns a normalized JSON object.

## Setup Instructions

### 1. Create a Spotify App

1. Go to the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
2. Click **"Create app"**.
3. Fill in the app name and description.
4. Register `http://127.0.0.1:3000/callback` as a **Redirect URI**.
5. Save the **Client ID** and **Client Secret**.

### 2. Get a Refresh Token

1. Build the authorization URL:
   ```
   https://accounts.spotify.com/authorize?client_id=YOUR_CLIENT_ID&response_type=code&redirect_uri=http%3A%2F%2F127.0.0.1%3A3000%2Fcallback&scope=user-read-currently-playing%20user-read-recently-played
   ```
2. Open it in your browser and authorize with the Spotify account whose activity the worker displays.
3. Copy the `code` query parameter from the redirected URL. With no local server running, the browser may show a connection error while still displaying the callback URL in the address bar.
4. Exchange the code in a local Bash session. Enter the app's Client Secret when `curl` asks for a password.
   ```bash
   read -r -p 'Spotify Client ID: ' spotify_client_id
   read -r -s -p 'Spotify authorization code: ' spotify_code
   printf '\n'
   curl -sS https://accounts.spotify.com/api/token \
     --user "$spotify_client_id" \
     --data-urlencode 'grant_type=authorization_code' \
     --data-urlencode "code=$spotify_code" \
     --data-urlencode 'redirect_uri=http://127.0.0.1:3000/callback'
   unset spotify_client_id spotify_code
   ```
5. Copy the **`refresh_token`** from the response for the Wrangler secret prompt.

Spotify refresh tokens expire 180 days after authorization. Access-token refreshes do not extend that deadline. See [Spotify's refresh-token documentation](https://developer.spotify.com/personal/documentation/web-api/concepts/refresh-tokens).

### 3. Deploy the Worker

1. Install dependencies:

   ```bash
   cd spotify-worker
   npm install
   ```

2. Update `wrangler.toml` with your allowed frontend origins:

   ```toml
   [vars]
   CLIENT_ORIGIN = "https://yourdomain.com, http://localhost:3000"
   ```

   You can add multiple origins separated by commas. The worker will automatically match the incoming request's `Origin` header against this list.

3. Set secrets:

   ```bash
   npx wrangler secret put SPOTIFY_CLIENT_ID
   npx wrangler secret put SPOTIFY_CLIENT_SECRET
   npx wrangler secret put SPOTIFY_REFRESH_TOKEN
   ```

4. Deploy:

   ```bash
   npx wrangler deploy
   ```

5. Copy the deployed worker URL and add it to your frontend `.env.local`:
   ```
   VITE_SPOTIFY_WORKER_URL=https://spotify.samton.dev
   ```

## Restore a Failing Worker

Open the failed request's console event in Cloudflare Workers Logs. The worker logs Spotify's HTTP status and its OAuth error code when available.

- `invalid_grant` means Spotify rejected the stored refresh token. Repeat the authorization steps with the existing Spotify app, then run `npx wrangler secret put SPOTIFY_REFRESH_TOKEN` from `spotify-worker/` and paste the new token at the prompt. Wrangler deploys the secret update immediately. [Cloudflare Workers secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
- `invalid_client` means Spotify rejected the app credentials. Compare `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` with the existing app's Dashboard values and update the mismatched secret.
- HTTP `429` or `5xx` from Spotify indicates a temporary failure. Check again later before replacing credentials.

Verify the live worker with a fresh cache key after the update.

```bash
curl -fsS "https://spotify.samton.dev/?check=$(date +%s)"
```

## Response Format

```json
{
  "isPlaying": false,
  "title": "Song Name",
  "artist": "Artist Name",
  "album": "Album Name",
  "albumImageUrl": "https://i.scdn.co/image/...",
  "songUrl": "https://open.spotify.com/track/...",
  "explicit": false,
  "playedAt": "2025-05-01T12:00:00.000Z"
}
```

The worker includes `playedAt` for recently played tracks. If no linkable track is available, the worker returns `null`.
