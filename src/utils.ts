import { Page, Locator } from "playwright";

/**
 * Sleep for a random duration between min and max milliseconds (inclusive).
 * Used between actions to mimic human pacing and reduce the chance of
 * the session being throttled or flagged.
 */
export async function randomDelay(minMs: number, maxMs: number): Promise<void> {
  const ms = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
  await new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Safely extract trimmed inner text from a locator, returning an empty
 * string instead of throwing if the element isn't found or times out.
 */
export async function safeText(
  locator: Locator,
  timeoutMs = 2000
): Promise<string> {
  try {
    const el = locator.first();
    await el.waitFor({ state: "attached", timeout: timeoutMs });
    const text = await el.innerText();
    return text.trim();
  } catch {
    return "";
  }
}

/**
 * Safely extract an attribute value from a locator, returning an empty
 * string instead of throwing if the element or attribute isn't found.
 */
export async function safeAttr(
  locator: Locator,
  attr: string,
  timeoutMs = 2000
): Promise<string> {
  try {
    const el = locator.first();
    await el.waitFor({ state: "attached", timeout: timeoutMs });
    const val = await el.getAttribute(attr);
    return val?.trim() ?? "";
  } catch {
    return "";
  }
}

/**
 * Retry an async operation a fixed number of times with a delay between
 * attempts. Used to absorb transient navigation/selector timeouts.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  retries = 3,
  delayMs = 1500
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await randomDelay(delayMs, delayMs + 500);
      }
    }
  }
  throw lastError;
}

/** Scroll an element into view and wait briefly for content to settle. */
export async function scrollPanel(page: Page, selector: string): Promise<void> {
  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, selector);
}
