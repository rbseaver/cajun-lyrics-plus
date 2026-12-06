import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Stamp local dev/builds with the same `version+sha.<commit>` the Docker
// image produces. An explicitly-set VITE_APP_VERSION (e.g. the Dockerfile's)
// always wins; outside a git checkout we leave it unset → 'development'.
if (!process.env.VITE_APP_VERSION) {
  try {
    const { version } = JSON.parse(
      readFileSync(resolve(process.cwd(), '../package.json'), 'utf8'),
    )
    const sha = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim()
    process.env.VITE_APP_VERSION = `${version}+sha.${sha}`
  } catch {
    // Not a git checkout or package.json unreadable — keep the fallback.
  }
}

// Proxy /api to the .NET API at https://localhost:7156, accepting the
// self-signed dev cert. Shared with preview: `vite preview` does not
// inherit server.proxy, so it needs its own entry.
const apiProxy = {
  target: 'https://localhost:7156',
  changeOrigin: true,
  secure: false,
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    fs: {
      allow: [resolve(process.cwd(), '..')],
    },
    proxy: {
      '/api': apiProxy,
    },
  },
  preview: {
    proxy: {
      '/api': apiProxy,
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/test/**', 'src/main.tsx'],
    },
  },
})
