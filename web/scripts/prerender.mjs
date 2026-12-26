// Runs after both Vite builds: turns dist/index.html into real HTML and writes
// one static file per content page, plus 404.html and the sitemap. The styles
// go inside each page, so it can be drawn as soon as it arrives.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const web = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(web, "dist");
const { renderHome, renderPage, renderSitemap, PAGES, NOT_FOUND, SITE } = await import("../dist-ssr/prerender.js");

const built = fs.readFileSync(path.join(dist, "index.html"), "utf8").replace(/\s*<!--[^]*?-->/g, "");
const link = built.match(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/);
const script = built.match(/<script>[^]*?<\/script>/);
if (!link || !script) throw new Error("no stylesheet or inline script found in dist/index.html");
const stylesheet = path.join(dist, link[1]);
const styles = `<style>${fs.readFileSync(stylesheet, "utf8").trim()}</style>`;
fs.rmSync(stylesheet);

const home = renderHome(built.replace(link[0], () => styles));
if (home.includes('<div id="root"></div>')) throw new Error("home page was not pre-rendered");
fs.writeFileSync(path.join(dist, "index.html"), home);
for (const page of [...PAGES, NOT_FOUND]) {
  fs.writeFileSync(path.join(dist, `${page.slug}.html`), renderPage(page, `${script[0]}\n    ${styles}`));
}
fs.writeFileSync(path.join(dist, "sitemap.xml"), renderSitemap());
fs.rmSync(path.join(web, "dist-ssr"), { recursive: true, force: true });

console.log(`pre-rendered home and ${PAGES.length} pages`);
if (!SITE.contactEmail) console.warn("Contact page skipped: set contactEmail in web/src/content/site.ts");
