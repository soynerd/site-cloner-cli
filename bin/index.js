import { Command } from "commander";
import scrapeSite from "../src/scraper.js";
import fs from "fs";
import path from "path";

const program = new Command();

program
  .name("site-cloner")
  .description("Clone a site's frontend into structured JSON + HTML")
  .argument("<url>", "URL of the site to scrape")
  .option(
    "-d, --outdir <directory>",
    "Output directory for files",
    "./scraped-site"
  )
  .action(async (url, options) => {
    try {
      console.log(`🔍 Scraping ${url} ...`);

      const outputDir = path.resolve(options.outdir);
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }

      const { data, html } = await scrapeSite(url);

      const jsonPath = path.join(outputDir, "blueprint.json");
      const htmlPath = path.join(outputDir, "snapshot.html");

      fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2));
      console.log(`✅ JSON saved to ${jsonPath}`);

      fs.writeFileSync(htmlPath, html, "utf8");
      console.log(`✅ HTML snapshot saved to ${htmlPath}`);
    } catch (err) {
      console.error("❌ Error:", err.message);
    }
  });

program.parse(process.argv);
