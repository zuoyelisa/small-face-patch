import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Relative paths so the build works on GitHub Pages under any repo name.
  base: './',
  plugins: [react(), tailwindcss()],
  // Konva alone is ~500 kB; one bundle is fine for a small single-screen app.
  build: { chunkSizeWarningLimit: 700 },
})
