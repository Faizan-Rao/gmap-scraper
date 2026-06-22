export interface Business {
  name: string;
  category: string;
  address: string;
  phone: string;
  website: string;
  rating: string;
  reviewCount: string;
  mapsUrl: string;
}

export interface ScraperOptions {
  query: string;
  limit: number;
  output: string;
  headless: boolean;
  minDelayMs: number;
  maxDelayMs: number;
  userDataDir: string;
}

export const CSV_HEADERS: (keyof Business)[] = [
  "name",
  "category",
  "address",
  "phone",
  "website",
  "rating",
  "reviewCount",
  "mapsUrl",
];
