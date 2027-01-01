import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import vueDevTools from 'vite-plugin-vue-devtools'
import { reloadOnScriptChange } from './reloadOnScriptChange'

export default defineConfig({
  plugins: [
    // The files of public/ keep their address: imported as modules, Vitest refuses them
    vue({ template: { transformAssetUrls: { includeAbsolute: false } } }),
    tailwindcss(),
    // Its button covers the tabs of the app on small screens: only when asked
    !!process.env.VUE_DEVTOOLS && vueDevTools(),
    reloadOnScriptChange(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared': fileURLToPath(new URL('../shared', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // The API must be on the same origin as the app, as it will be once deployed
    proxy: { '/api': process.env.API_URL ?? 'http://localhost:5001' },
  },
})
