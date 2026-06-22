import { BrowserContext, Page } from "playwright";
import { Business, ScraperOptions } from "./types";
import { randomDelay, safeText, safeAttr, withRetry } from "./utils";

// NOTE: Google Maps frequently changes its DOM/class names (they look
// auto-generated and rotate over time). The selectors below are current
// as of this writing but may need to be updated if scraping starts
// returning empty fields. Where possible, fall back to text-based or
// role-based selectors which tend to be more stable than class names.

const RESULTS_FEED_SELECTOR = 'div[role="feed"]';
const RESULT_CARD_SELECTOR = 'div[role="feed"] > div > div[role="article"], div[role="feed"] a.hfpxzc';

export async function runSearch(
  context: BrowserContext,
  options: ScraperOptions
): Promise<Page> {
  const page = await context.newPage();
  const url = `https://www.google.com/maps/search/${encodeURIComponent(
    options.query
  )}`;

  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
  await randomDelay(options.minDelayMs, options.maxDelayMs);

  // Dismiss cookie consent dialog if it appears (varies by region).
  try {
    const consentButton = page.locator(
      'button:has-text("Accept all"), button:has-text("I agree")'
    );
    if (await consentButton.first().isVisible({ timeout: 3000 })) {
      await consentButton.first().click();
      await randomDelay(500, 1200);
    }
  } catch {
    // No consent dialog shown - safe to continue.
  }

  await page.waitForSelector(RESULTS_FEED_SELECTOR, { timeout: 30000 });
  return page;
}

/**
 * Scrolls the results feed, collecting unique listing link handles, until
 * `limit` listings are gathered or the feed stops producing new results
 * (reached the end of available listings).
 */
export async function collectListingLinks(
  page: Page,
  limit: number,
  minDelayMs: number,
  maxDelayMs: number
): Promise<string[]> {
  const collected = new Set<string>();
  let previousCount = 0;
  let stagnantRounds = 0;

  while (collected.size < limit && stagnantRounds < 4) {
    const anchors = await page.locator('div[role="feed"] a.hfpxzc').all();
    for (const anchor of anchors) {
      const href = await anchor.getAttribute("href");
      if (href) collected.add(href);
      if (collected.size >= limit) break;
    }

    if (collected.size >= limit) break;

    await page.evaluate((sel) => {
      const feed = document.querySelector(sel);
      if (feed) feed.scrollTop = feed.scrollHeight;
    }, RESULTS_FEED_SELECTOR);

    await randomDelay(minDelayMs, maxDelayMs);

    if (collected.size === previousCount) {
      stagnantRounds += 1;
    } else {
      stagnantRounds = 0;
    }
    previousCount = collected.size;
  }

  return Array.from(collected).slice(0, limit);
}

/**
 * Navigates to a single listing URL and extracts the business details
 * from the side panel. Missing fields resolve to empty strings rather
 * than throwing, so one bad listing never aborts the whole run.
 */
export async function scrapeListing(
  page: Page,
  url: string,
  minDelayMs: number,
  maxDelayMs: number
): Promise<Business> {
  return withRetry(async () => {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
    await randomDelay(minDelayMs, maxDelayMs);

    await page.waitForSelector("h1", { timeout: 15000 }).catch(() => {});

    const name = await safeText(page.locator("h1").first());

    const category = await safeText(
      page.locator('button[jsaction*="category"]').first()
    );

    const address = await safeText(
      page.locator('button[data-item-id="address"]').first()
    );

    const phone = await safeText(
      page.locator('button[data-item-id^="phone:tel:"]').first()
    );

    const website = await safeAttr(
      page.locator('a[data-item-id="authority"]').first(),
      "href"
    );

    const rating = await safeText(
      page.locator('div[role="img"][aria-label*="stars"]').first()
    );

    const reviewCountRaw = await safeText(
      page.locator('button[jsaction*="reviewChart"]').first()
    );
    const reviewCount = reviewCountRaw.replace(/[^\d]/g, "");

    return {
      name,
      category,
      address,
      phone,
      website,
      rating: rating.split(" ")[0] ?? rating,
      reviewCount,
      mapsUrl: page.url(),
    };
  }, 3, 2000);
}
