import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const src = fileURLToPath(new URL('./src', import.meta.url))

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@shared-types\//, replacement: `${src}/types/` },
      {
        find: /^@(constants|controllers|middlewares|models|routes|services|utils)\//,
        replacement: `${src}/$1/`,
      },
    ],
  },
})
