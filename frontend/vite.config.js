import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
// /api isteklerini yerel backend'e yönlendirir: CORS ayarı gerekmez,
// tablet/telefon bilgisayarın IP adresiyle açıldığında da çalışır.
const api = { "/api": "http://localhost:8000", "/health": "http://localhost:8000" };
export default defineConfig({
  server: { host: true, proxy: api },
  preview: { host: true, proxy: api },
  plugins: [
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      workbox: { globPatterns: ["**/*.{html,js,css,woff2,svg,png}"] },
      manifest: {
        name: "Yapay Rehberim",
        short_name: "Rehberim",
        lang: "tr",
        display: "standalone",
        start_url: "/",
        background_color: "#f6f4ff",
        theme_color: "#3d5cff",
        icons: [192, 512].map((n) => ({
          src: "/icon-" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
    }),
  ],
});
