import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || '@playwright/test');
export async function launch() {
  return chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    headless: true,
    args: ['--disable-dev-shm-usage','--disable-background-networking','--disable-extensions','--disable-component-update']
  });
}
