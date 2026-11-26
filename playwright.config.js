import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
export default defineConfig({
  testDir: './tests/e2e', timeout: 60000, workers: 2,
  use: { baseURL: 'http://127.0.0.1:4186', viewport: { width: 390, height: 844 },
    launchOptions: { executablePath: process.env.PLAYWRIGHT_BROWSER_PATH || (existsSync(edge) ? edge : undefined) } },
  webServer: { command: 'npm run dev -- --host 127.0.0.1 --port 4186 --strictPort', port: 4186, env: { VITE_USE_MOCK: 'true' }, reuseExistingServer: false, timeout: 20000 },
});
