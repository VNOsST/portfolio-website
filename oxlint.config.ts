import cloudflare from "@cloudflare/oxlint-config"
import { defineConfig } from "oxlint"

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  ignorePatterns: [
    ...(cloudflare.ignorePatterns ?? []),
    "**/.nx/**",
    "**/.svelte-kit/**",
    "**/build/**",
    "**/coverage/**",
    "**/dist/**",
    "**/snap/**",
    "**/vite.config.*.timestamp-*.*",
    "src/routeTree.gen.ts",
  ],
})
