import type { ComponentType } from "react"
import { IconBrandYoutube } from "@tabler/icons-react"
import { SpotifyLogo } from "@/components/spotify-logo"

export interface MusicPlatform {
  id: string
  name: string
  icon: ComponentType<{ className?: string }>
}

export const musicPlatforms = {
  youtube: {
    id: "youtube",
    name: "YouTube",
    icon: IconBrandYoutube,
  },
  spotify: {
    id: "spotify",
    name: "Spotify",
    icon: SpotifyLogo,
  },
} satisfies Record<string, MusicPlatform>

export type MusicPlatformId = keyof typeof musicPlatforms

export function getMusicPlatform(id: MusicPlatformId): MusicPlatform {
  return musicPlatforms[id]
}

export function getAllMusicPlatformIds(): Array<MusicPlatformId> {
  return Object.keys(musicPlatforms).filter((id): id is MusicPlatformId =>
    Object.hasOwn(musicPlatforms, id)
  )
}
