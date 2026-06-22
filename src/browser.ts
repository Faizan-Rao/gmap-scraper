import { chromium, BrowserContext } from "playwright";
import path from "path";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

/**
 * Launches a Chromium context.
 *
 * By default this uses launchPersistentContext with a local userDataDir
 * (./.gmaps-profile). A persistent profile keeps cookies/local-storage
 * across runs, which makes the session look like a returning regular
 * browser rather than a fresh "incognito" instance every time -- this is
 * the main lever for reducing the chance Google treats the traffic as
 * automated.
 *
 * If you specifically want an incognito-style ephemeral session (no
 * profile written to disk), pass `incognito: true`; this uses a plain
 * launch() + newContext() instead, which behaves like an Incognito
 * window (no persisted cookies/local storage between runs). Either mode
 * uses the same realistic UA/viewport/locale settings and works fine
 * with the rest of the scraper.
 */
export async function launchBrowserContext(
  userDataDir: string,
  headless: boolean,
  incognito = false
): Promise<BrowserContext> {
  const commonOptions = {
    headless,
    userAgent: USER_AGENT,
    viewport: { width: 1366, height: 900 },
    locale: "en-US",
    timezoneId: "Asia/Karachi",
  };

  if (incognito) {
    const browser = await chromium.launch({ headless });
    return browser.newContext(commonOptions);
  }

  const resolvedDir = path.resolve(userDataDir);
  return chromium.launchPersistentContext(resolvedDir, commonOptions);
}
