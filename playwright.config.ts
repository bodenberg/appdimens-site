import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

const installed = '/opt/pw-browsers/chromium';
export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: 0,
  fullyParallel: true,
  use: {
    baseURL: 'http://localhost:4323/appdimens-site/',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(existsSync(installed) ? { executablePath: installed } : {}) },
  },
  webServer: { command: 'npx astro preview --port 4323 --ignore-lock', url: 'http://localhost:4323/appdimens-site/', reuseExistingServer: false },
});
