import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const src = fileURLToPath(new URL('./src', import.meta.url))

export default defineConfig({
  // Each test file gets its own empty database, with the real migrations
  test: { env: { DATABASE_FILE: ':memory:' } },
  resolve: {
    alias: [
      { find: /^@shared-types\//, replacement: `${src}/types/` },
      {
        find: /^@(controllers|db|middlewares|routes|services|utils)\//,
        replacement: `${src}/$1/`,
      },
    ],
  },
})
