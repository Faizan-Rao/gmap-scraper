import { format } from "fast-csv";
import { createWriteStream, WriteStream } from "fs";
import { Business, CSV_HEADERS } from "./types";

export class CsvResultWriter {
  private stream: WriteStream;
  private csvStream: ReturnType<typeof format>;

  constructor(outputPath: string) {
    this.stream = createWriteStream(outputPath, { encoding: "utf8" });
    this.csvStream = format({ headers: CSV_HEADERS as string[] });
    this.csvStream.pipe(this.stream);
  }

  write(business: Business): void {
    this.csvStream.write(business);
  }

  async close(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.csvStream.end();
      this.stream.on("finish", () => resolve());
      this.stream.on("error", reject);
    });
  }
}
