# gmaps-scraper

Scrape Google Maps business listings for a search query and save the results
to a CSV file. Built entirely with **Node.js + TypeScript** using
[Playwright](https://playwright.dev/) for browser automation.

## What it extracts

For each listing: name, category, address, phone, website, rating, review
count, and the Google Maps URL.

## Setup

```bash
npm install
npx playwright install chromium   # downloads the Chromium browser binary
npm run build
```

## Usage

```bash
npm start -- --query "dentists in Multan" --limit 50 --output dentists.csv
```

### Options

| Flag               | Default            | Description                                                        |
|---------------------|--------------------|----------------------------------------------------------------------|
| `-q, --query`        | (required)         | Search term, e.g. `"coffee shops in Lahore"`                        |
| `-l, --limit`        | `30`                | Max number of listings to scrape                                    |
| `-o, --output`       | `results.csv`       | Output CSV path                                                     |
| `--headless`         | `true`              | `true` for headless, `false` to watch the browser run               |
| `--incognito`        | off                 | Use an ephemeral, profile-less session (see note below)             |
| `--user-data-dir`    | `./.gmaps-profile`  | Where the persistent browser profile is stored                      |
| `--min-delay` / `--max-delay` | `800` / `2200` ms | Randomized delay range between actions                    |

### Dev mode (no build step)

```bash
npm run dev -- --query "gyms in Karachi" --limit 20
```

## Persistent profile vs. incognito mode

By default the scraper runs with a **persistent browser profile**
(`./.gmaps-profile`), so cookies and local storage carry over between runs —
this makes the traffic look like an ordinary returning browser rather than a
brand-new automated session every time, which is the main thing that helps
avoid the session being throttled or flagged.

If you'd rather not persist anything to disk, pass `--incognito`. This opens
a fresh, ephemeral context for that run only (like a Chrome Incognito
window) — no profile data is written between runs, but each run starts
"cold," which can in practice make rate-limiting more likely if you run it
very frequently back-to-back. Both modes use the same realistic
user-agent/viewport/locale settings either way.

## Responsible use & limits

- **Google's Terms of Service generally restrict automated scraping of Google
  Maps.** This tool is provided for personal research, prototyping, and
  educational use. You are responsible for ensuring your use complies with
  Google's ToS and any applicable laws (e.g., data protection regulations)
  in your jurisdiction.
- No tool can *guarantee* an account or IP won't ever be rate-limited or
  blocked by Google — this project reduces risk (randomized delays, a
  realistic persistent profile, retry logic) but cannot eliminate it.
  Keep `--limit` reasonable and avoid running large batches back-to-back.
- Google Maps' DOM/class names change periodically. If fields start coming
  back empty, the CSS selectors in `src/scraper.ts` likely need updating —
  search for the `RESULTS_FEED_SELECTOR`, `RESULT_CARD_SELECTOR`, and the
  `data-item-id` / `jsaction` selectors in `scrapeListing`.

## Project structure

```
src/
  types.ts      Business + CLI option interfaces
  utils.ts      randomDelay, safeText/safeAttr, retry helper
  browser.ts    Playwright context launch (persistent or incognito)
  scraper.ts    search, scroll/collect listings, extract per-listing data
  csvWriter.ts  streaming CSV writer
  index.ts      CLI entry point
```
