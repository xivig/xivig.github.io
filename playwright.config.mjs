import { defineConfig } from '@playwright/test';

const isWindows = process.platform === 'win32';

export default defineConfig({
    testDir: './src/tasks/e2e',
    timeout: 45_000,
    workers: 4,
    fullyParallel: true,
    retries: process.env.CI ? 1 : 0,
    reporter: [['list']],
    use: {
        baseURL: 'http://127.0.0.1:4179',
        headless: true,
        ...(isWindows ? { channel: 'msedge' } : {}),
        screenshot: 'only-on-failure',
        trace: 'off',
    },
    webServer: {
        command: 'node src/tasks/e2e/static-server.mjs',
        url: 'http://127.0.0.1:4179/index.html',
        reuseExistingServer: !process.env.CI,
        timeout: 15_000,
    },
});
