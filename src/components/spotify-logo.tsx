export function SpotifyLogo() {
  return (
    <span className="inline-flex shrink-0 p-3">
      <img
        src="/spotify/logo-black.svg"
        alt="Spotify"
        width={76}
        height={21}
        className="h-auto w-[76px] dark:hidden"
      />
      <img
        src="/spotify/logo-white.svg"
        alt="Spotify"
        width={76}
        height={21}
        className="hidden h-auto w-[76px] dark:block"
      />
    </span>
  )
}
