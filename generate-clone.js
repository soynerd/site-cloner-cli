import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from "fs/promises";
import path from "path";
import "dotenv/config";

// --- Configuration ---
const INPUT_DIRECTORY = "./scraped-site";
const OUTPUT_FILE_PATH = "./cloned-site.html";
const MODEL_NAME = "gemini-2.5-pro";

async function generateClone() {
  if (!process.env.GOOGLE_GEMINI_API_KEY) {
    console.error(
      "❌ ERROR: GOOGLE_GEMINI_API_KEY is not set in your .env file."
    );
    return;
  }
  try {
    const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: MODEL_NAME });

    console.log(`📚 Reading assets from "${INPUT_DIRECTORY}"...`);

    const htmlPath = path.join(INPUT_DIRECTORY, "snapshot.html");
    const jsonPath = path.join(INPUT_DIRECTORY, "blueprint.json");

    const htmlContent = await fs.readFile(htmlPath, "utf-8");
    const jsonContent = await fs.readFile(jsonPath, "utf-8");

    console.log("✅ All assets read successfully.");

    const promptParts = [
      {
        text: `You are an expert frontend developer AI. Your task is to create a static clone of a webpage using the HTML structure and JSON layout blueprint I provide. The final output must be a single HTML file that links to the original external stylesheets. The blueprint.json is the definitive source for layout and positioning.`,
      },
      {
        text: `Here are the code and layout assets you must use:

---
### blueprint.json
This contains the layout map and a list of all asset URLs, including the required stylesheets under \`assets.stylesheets\`. This is the definitive source for element positioning (using the 'box' properties).
\`\`\`json
${jsonContent}
\`\`\`

---
### snapshot.html
This is the original HTML structure. Use this as the foundation. **Crucially, you must preserve the original <link rel="stylesheet"> tags found in its <head> section.**
\`\`\`html
${htmlContent}
\`\`\`

---
## Final Instructions:
1.  Create a **single, self-contained \`index.html\` file**.
2.  **DO NOT EMBED CSS.** Instead, ensure the final HTML's \`<head>\` includes the original \`<link>\` tags pointing to the external stylesheets.
3.  Use the \`blueprint.json\` as the definitive source for element positioning and attributes. Reconstruct the layout as accurately as possible based on the 'box' properties.
4.  **Your response must be ONLY the raw HTML code for the final file.** Do not include any other text or explanations.`,
      },
    ];

    console.log(`\n🤖 Sending text-only request to ${MODEL_NAME}...`);
    const result = await model.generateContent({
      contents: [{ role: "user", parts: promptParts }],
    });

    const response = result.response;

    // ---Log and check the response ---
    if (!response || !response.text) {
      console.error("❌ ERROR: Received an invalid response from the API.");
      console.error("Full API Response:", JSON.stringify(result, null, 2));
      return;
    }

    let responseContent = response.text();
    console.log("✅ Received response from AI.");

    // ---  Check if the response content is empty ---
    if (!responseContent || responseContent.trim() === "") {
      console.error(
        "❌ ERROR: The AI returned an empty response. Nothing to save."
      );
      console.error(
        "Reasoning (if available):",
        response.promptFeedback || "No feedback provided."
      );
      return;
    }

    if (responseContent.startsWith("```html")) {
      responseContent = responseContent
        .substring(7, responseContent.length - 3)
        .trim();
    } else if (responseContent.startsWith("```")) {
      responseContent = responseContent
        .substring(3, responseContent.length - 3)
        .trim();
    }

    // Switched to async file writing
    await fs.writeFile(OUTPUT_FILE_PATH, responseContent, "utf8");
    console.log(`\n🎉 Success! Cloned site saved to "${OUTPUT_FILE_PATH}"`);
  } catch (error) {
    if (error.code === "ENOENT") {
      console.error(
        `❌ ERROR: Could not find a file in "${INPUT_DIRECTORY}". Did you run the scraper successfully?`
      );
    } else {
      console.error("❌ An unexpected error occurred:", error);
    }
  }
}

generateClone();
