# 🤖 AI Site Cloner CLI

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

AI Site Cloner is a powerful command-line tool that uses Google's Gemini AI to create a high-fidelity, static HTML clone of any website.

Unlike traditional site downloaders that just save HTML and assets, this tool performs a deep analysis of the page's structure and layout. It then instructs a generative AI to act as an expert frontend developer and rebuild the page pixel-perfectly from a detailed blueprint, resulting in a clean, single HTML file.

## ✨ How It Works

The process is a sophisticated two-stage operation that ensures maximum accuracy:

1.  **🔎 Scrape & Analyze:** A headless browser (Puppeteer) navigates to the target URL. It doesn't just download the source code; it captures a complete snapshot of the live DOM and generates a detailed `blueprint.json`. This blueprint contains the exact position, size, styling, and content of every single element on the page.

2.  **🧠 Rebuild with AI:** The original HTML structure and the detailed `blueprint.json` are sent to the Google Gemini AI. The AI is given a precise set of instructions to reconstruct the page, using the blueprint as the definitive source of truth for layout and styling, resulting in a single, clean `cloned-site.html` file.

## 🔥 Features

- **AI-Powered Reconstruction:** Leverages the power of Gemini to intelligently rebuild web pages, not just copy them.
- **High-Fidelity Cloning:** Aims to replicate layout, spacing, and styling with near pixel-perfect accuracy by using a computed layout blueprint.
- **Two Modes of Operation:**
  - **🤖 Agent Mode:** A fully automated, one-command process.
  - **⚙️ Manual Mode:** A two-step process (scrape then generate) for more control.
- **Clean Output:** Generates a single, self-contained HTML file that links to the original external assets (CSS, etc.).

## 🛠️ Setup and Installation

Follow these steps to get the Site Cloner CLI running on your local machine.

### 1. Clone the Repository

```bash
git clone https://github.com/soynerd/site-cloner-cli.git
cd site-cloner-cli
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Environment Variables

You need a Google Gemini API key for the AI reconstruction step.

- Create a new file named `.env` in the root of the project.
- Add your API key to this file.

```.env
# Get your key from Google AI Studio: https://aistudio.google.com/app/apikey
GOOGLE_GEMINI_API_KEY="YOUR_GEMINI_API_KEY_HERE"
```

## 🚀 Usage

The tool can be run in two ways: the easy, automated **Agent Mode** or the controlled, two-step **Manual Mode**.

### Mode 1: Automated Agent (Recommended)

The `site-clone-agent.js` script automates the entire scrape-and-generate process. Just provide a URL and it will handle the rest.

**To run the agent:**

```bash
node site-clone-agent.js --url https://www.piyushgarg.dev/
```

or

```bash
site-clone https://netflix.com
```

The agent will first scrape the site into the `/scraped-site` directory and then immediately use that data to generate the final output in `/cloned/cloned-site.html`.

### Mode 2: Manual Two-Step Process

This mode gives you more control, allowing you to inspect the scraped data before generating the final clone.

#### Step 1: Scrape the Target Site

Use the `bin/index.js` script to scrape the website. This will populate the `/scraped-site` directory with `snapshot.html` and `blueprint.json`.

```bash
node bin/index.js --url https://www.piyushgarg.dev/
```

#### Step 2: Generate the Clone from Scraped Data

Once the scrape is complete, run the `generate-clone.js` script. It will read the data from `/scraped-site` and generate the final HTML file.

```bash
node generate-clone.js
```

Your final output will be located at `./cloned-site.html`.

## 📁 File Structure

Here is an overview of the key files and directories in this project:

```
.
├── /bin/
│   └── index.js          # Entry point for the manual scraping CLI.
├── /scraped-site/
│   ├── blueprint.json    # Detailed JSON map of every element's layout and style.
│   └── snapshot.html     # The raw HTML snapshot captured by the scraper.
├── /src/
│   └── scraper.js        # (Contains the core Puppeteer scraping logic).
├── loned-site.html  # The final, AI-generated HTML output.
├── generate-clone.js     # The manual script for Step 2 (AI generation).
├── site-clone-agent.js   # The automated, all-in-one script.
├── package.json
└── ...
```

## 💻 Technology Stack

- **Node.js:** The runtime environment.
- **Puppeteer:** For headless browser automation and site scraping.
- **Google Generative AI (Gemini):** For the intelligent page reconstruction.
- **dotenv:** For managing environment variables (API key).

## 🤝 Contributing

Contributions are welcome! If you have ideas for improvements or find a bug, please feel free to open an issue or submit a pull request.

## 📄 License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
