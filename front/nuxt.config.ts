export default defineNuxtConfig({
  compatibilityDate: "2026-12-01",
  ssr: false,
  telemetry: false,
  nitro: {
    devProxy: { "/api": { target: "http://localhost:3000/api" } },
  },
});
