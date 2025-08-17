import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from "fs";
import path from "path";
import "dotenv/config";
import scrapeSite from "./src/scraper.js";

const OUTPUT_DIRECTORY = "./scraped-site";
const OUTPUT_FILE_PATH = "./cloned-site.html";
const MODEL_NAME = "gemini-1.5-flash-latest";

// --- Agent Tools ---

async function scrapeSiteTool(url) {
  try {
    console.log(`\t-> Scraping ${url}...`);
    if (!fs.existsSync(OUTPUT_DIRECTORY)) {
      fs.mkdirSync(OUTPUT_DIRECTORY, { recursive: true });
    }
    const { data, html } = await scrapeSite(url);
    const jsonPath = path.join(OUTPUT_DIRECTORY, "blueprint.json");
    const htmlPath = path.join(OUTPUT_DIRECTORY, "snapshot.html");
    fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2));
    fs.writeFileSync(htmlPath, html, "utf8");
    return `Successfully scraped ${url}. Artifacts saved in ${OUTPUT_DIRECTORY}.`;
  } catch (error) {
    return `Error scraping site: ${error.message}`;
  }
}

async function readScrapedFilesTool() {
  try {
    const jsonPath = path.join(OUTPUT_DIRECTORY, "blueprint.json");
    const htmlPath = path.join(OUTPUT_DIRECTORY, "snapshot.html");
    const jsonContent = fs.readFileSync(jsonPath, "utf-8");
    const htmlContent = fs.readFileSync(htmlPath, "utf-8");
    return JSON.stringify({ blueprint: jsonContent, snapshot: htmlContent });
  } catch (error) {
    return `Error reading files: ${error.message}`;
  }
}

async function generateFinalHtmlTool(fileContentsString) {
  console.log(`\t-> Generating final HTML...`);
  const fileContents = JSON.parse(fileContentsString);
  const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: MODEL_NAME });

  const prompt = `You are a sub-task AI focused only on generating HTML. Based on the following blueprint.json and snapshot.html, create a single, self-contained HTML file. The new file must link to the original external CSS files as specified in the assets. Your response must be ONLY the raw HTML code, with no explanations or markdown.
  
  ---
  ### blueprint.json
  \`\`\`json
  ${fileContents.blueprint}
  \`\`\`

  ---
  ### snapshot.html
  \`\`\`html
  ${fileContents.snapshot}
  \`\`\`
  `;

  const result = await model.generateContent(prompt);
  let finalHtml = result.response.text();

  if (finalHtml.startsWith("```html")) {
    finalHtml = finalHtml.substring(7, finalHtml.length - 3).trim();
  } else if (finalHtml.startsWith("```")) {
    finalHtml = finalHtml.substring(3, finalHtml.length - 3).trim();
  }
  return finalHtml;
}

async function saveFinalHtmlTool(htmlContent) {
  try {
    fs.writeFileSync(OUTPUT_FILE_PATH, htmlContent, "utf8");
    return `Successfully saved the final code to ${OUTPUT_FILE_PATH}.`;
  } catch (error) {
    return `Error saving file: ${error.message}`;
  }
}

const TOOL_MAP = {
  scrapeSite: scrapeSiteTool,
  readScrapedFiles: readScrapedFilesTool,
  generateFinalHtml: generateFinalHtmlTool,
  saveFinalHtml: saveFinalHtmlTool,
};

// --- Main Agent Logic ---

async function main() {
  const targetUrl = process.argv[2];
  if (!targetUrl) {
    console.error(
      "❌ Please provide a URL to clone. Example: node run-clone-agent.js https://example.com"
    );
    return;
  }

  const client = new GoogleGenerativeAI(
    process.env.GOOGLE_GEMINI_API_KEY
  ).getGenerativeModel({ model: MODEL_NAME });

  const SYSTEM_PROMPT = `
    You are an autonomous AI agent responsible for cloning a website.
    You operate in a strict sequence: START -> THINK -> TOOL -> OBSERVE -> THINK -> ... -> OUTPUT.
    Your goal is to complete the entire cloning process using the available tools.

    Available Tools:
    - scrapeSite(url: string): Scrapes a website and saves a blueprint and HTML snapshot to disk.
    - readScrapedFiles(): Reads the saved blueprint and snapshot files from disk.
    - generateFinalHtml(fileContents: string): Takes the contents of the blueprint and snapshot as a JSON string and returns the final, cloned HTML code.
    - saveFinalHtml(htmlContent: string): Saves the final HTML code to a file.

    Rules:
    - Strictly follow the JSON output format: { "step": "...", "content": "...", "tool_name": "...", "input": "..." }
    - Perform only one tool call at a time and wait for the observation.
    - Your final step must be OUTPUT, indicating the process is complete.
  `;

  const messages = [
    { role: "user", parts: [{ text: SYSTEM_PROMPT }] },
    {
      role: "model",
      parts: [
        {
          text: JSON.stringify({
            step: "START",
            content: "I am ready to begin the cloning process.",
          }),
        },
      ],
    },
    {
      role: "user",
      parts: [
        { text: `Please clone the website at the following URL: ${targetUrl}` },
      ],
    },
  ];

  const chat = client.startChat({ history: messages });

  console.log(`🤖 Agent starting work on: ${targetUrl}`);

  while (true) {
    const result = await chat.sendMessage("Continue with the next step.");
    const rawContent = result.response.text();

    let parsedContent;
    try {
      parsedContent = JSON.parse(rawContent);
    } catch (e) {
      console.error(
        "❌ Agent failed to respond with valid JSON. Raw response:",
        rawContent
      );
      break;
    }

    messages.push({ role: "model", parts: [{ text: rawContent }] });

    if (parsedContent.step === "START" || parsedContent.step === "THINK") {
      console.log(`\t🧠`, parsedContent.content);
      continue;
    }

    if (parsedContent.step === "TOOL") {
      const toolToCall = parsedContent.tool_name;
      const toolInput = parsedContent.input;

      console.log(
        `\n🛠️  Calling Tool: ${toolToCall}(${
          toolInput ? JSON.stringify(toolInput).substring(0, 50) + "..." : ""
        })`
      );

      if (!TOOL_MAP[toolToCall]) {
        const observation = `There is no such tool as ${toolToCall}`;
        messages.push({
          role: "user",
          parts: [
            { text: JSON.stringify({ step: "OBSERVE", content: observation }) },
          ],
        });
        continue;
      }

      const responseFromTool = await TOOL_MAP[toolToCall](toolInput);
      const observation = { step: "OBSERVE", content: responseFromTool };
      messages.push({
        role: "user",
        parts: [{ text: JSON.stringify(observation) }],
      });
      continue;
    }

    if (parsedContent.step === "OUTPUT") {
      console.log(`\n✅`, parsedContent.content);
      break;
    }
  }

  console.log("\nDone.");
}

main();
