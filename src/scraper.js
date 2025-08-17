import puppeteer from "puppeteer";

export default async function scrapeSite(url) {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: "networkidle2" });

  // Extract page elements
  const elements = await page.evaluate(() => {
    const all = [];
    document.querySelectorAll("body *").forEach((el, idx) => {
      const styles = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const id = "el_" + idx;

      all.push({
        id,
        tag: el.tagName.toLowerCase(),
        text: el.innerText || null,
        src: el.getAttribute("src") || null,
        href: el.getAttribute("href") || null,
        alt: el.getAttribute("alt") || null,
        content: {
          text: el.innerText || null,
          src: el.getAttribute("src"),
          href: el.getAttribute("href"),
          alt: el.getAttribute("alt"),
        },
        layout: {
          display: styles.display,
          position: styles.position,
          margin: styles.margin,
          padding: styles.padding,
          width: styles.width,
          height: styles.height,
          fontSize: styles.fontSize,
          fontWeight: styles.fontWeight,
          fontFamily: styles.fontFamily,
          textAlign: styles.textAlign,
          color: styles.color,
          backgroundColor: styles.backgroundColor,
          backgroundImage: styles.backgroundImage,
          backgroundSize: styles.backgroundSize,
          backgroundRepeat: styles.backgroundRepeat,
          flex: styles.flex,
          grid: styles.grid,
          box: {
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
          },
        },
      });
    });
    return all;
  });

  const assets = await page.evaluate(() => {
    return {
      stylesheets: [...document.querySelectorAll("link[rel=stylesheet]")].map(
        (l) => l.href
      ),
      scripts: [...document.querySelectorAll("script[src]")].map((s) => s.src),
      images: [...document.querySelectorAll("img")].map((img) => ({
        src: img.src,
        alt: img.alt,
      })),
      videos: [...document.querySelectorAll("video")].map((v) => ({
        src: v.getAttribute("src"),
        poster: v.getAttribute("poster"),
        sources: [...v.querySelectorAll("source")].map((s) => s.src),
      })),
      fonts: [...document.querySelectorAll("link[rel=stylesheet]")]
        .filter((l) => l.href.includes("fonts"))
        .map((l) => l.href),
    };
  });

  const html = await page.content();

  await browser.close();

  return {
    data: {
      url,
      elements,
      assets,
    },
    html,
  };
}
