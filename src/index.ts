import { Command } from "commander";
import { launchBrowserContext } from "./browser";
import { runSearch, collectListingLinks, scrapeListing } from "./scraper";
import { CsvResultWriter } from "./csvWriter";
import { ScraperOptions } from "./types";
import { randomDelay } from "./utils";

async function main() {
  const program = new Command();

  program
    .name("gmaps-scraper")
    .description(
      "Scrape Google Maps business listings for a query into a CSV file."
    )
    .requiredOption("-q, --query <query>", 'Search query, e.g. "dentists in Multan"')
    .option("-l, --limit <number>", "Max number of listings to scrape", "30")
    .option("-o, --output <file>", "Output CSV file path", "results.csv")
    .option("--headless <bool>", "Run browser headless (true/false)", "true")
    .option(
      "--incognito",
      "Use an ephemeral incognito-style session instead of a persistent profile",
      false
    )
    .option(
      "--user-data-dir <dir>",
      "Directory for the persistent browser profile",
      "./.gmaps-profile"
    )
    .option("--min-delay <ms>", "Minimum delay between actions (ms)", "800")
    .option("--max-delay <ms>", "Maximum delay between actions (ms)", "2200");

  program.parse(process.argv);
  const opts = program.opts();

  const options: ScraperOptions = {
    query: opts.query,
    limit: parseInt(opts.limit, 10),
    output: opts.output,
    headless: opts.headless !== "false",
    minDelayMs: parseInt(opts.minDelay, 10),
    maxDelayMs: parseInt(opts.maxDelay, 10),
    userDataDir: opts.userDataDir,
  };

  console.log(`Starting scrape for: "${options.query}" (limit: ${options.limit})`);

  const context = await launchBrowserContext(
    options.userDataDir,
    options.headless,
    Boolean(opts.incognito)
  );

  const writer = new CsvResultWriter(options.output);

  try {
    const page = await runSearch(context, options);

    console.log("Collecting listing links from results feed...");
    const links = await collectListingLinks(
      page,
      options.limit,
      options.minDelayMs,
      options.maxDelayMs
    );
    console.log(`Found ${links.length} listing(s) to scrape.`);

    let scraped = 0;
    for (const link of links) {
      try {
        const business = await scrapeListing(
          page,
          link,
          options.minDelayMs,
          options.maxDelayMs
        );
        writer.write(business);
        scraped += 1;
        console.log(`Scraped ${scraped}/${links.length}: ${business.name || "(no name found)"}`);
      } catch (err) {
        console.warn(`Failed to scrape listing (${link}):`, (err as Error).message);
      }

      await randomDelay(options.minDelayMs, options.maxDelayMs);
    }

    console.log(`Done. ${scraped} listing(s) written to ${options.output}`);
  } finally {
    await writer.close();
    await context.close();
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
