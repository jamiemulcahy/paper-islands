import { defineConfig } from '@playwright/test'

// Parallel worktrees: E2E_PORT=4301 npm run test:e2e
// Shards side by side must share one build (and tell Vite that several servers are meant): npm run build, then E2E_BUILT=1 E2E_PORT=4301 npx playwright test --shard=1/3
const port = Number(process.env.E2E_PORT ?? 4173)

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  // Many tests play a whole game at its real speed: up to 30 seconds, the usual limit, on a busy machine.
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    channel: 'chrome',
    // It would answer before the tests' stand-in for the site. offline.spec.ts turns it on.
    serviceWorkers: 'block',
    viewport: { width: 1024, height: 768 },
    // Recording slows every test, and nothing keeps the recordings on GitHub.
    trace: process.env.CI ? 'off' : 'retain-on-failure',
  },
  projects: [
    { name: 'mouse' },
    { name: 'touch', use: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } },
  ],
  webServer: {
    // Tests run against the real build, which is what the iPad gets.
    command: `${process.env.E2E_BUILT ? '' : 'npm run build && '}npx vite preview --port ${port} --strictPort${process.env.E2E_BUILT ? ' --bypass-lock' : ''}`,
    port,
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
