import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

// The site is served from https://formalchem.github.io/website/, so every asset
// URL the build emits has to carry that prefix.
export default defineConfig({
  base: "/website/",
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "dist",
    target: "es2022",
  },
})
