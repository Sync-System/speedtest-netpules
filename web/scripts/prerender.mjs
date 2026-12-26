// Runs after both Vite builds: turns dist/index.html into real HTML and writes
// one static file per content page, plus 404.html and the sitemap.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const web = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(web, "dist");
const { renderHome, renderPage, renderSitemap, PAGES, NOT_FOUND, SITE } = await import("../dist-ssr/prerender.js");

const template = fs.readFileSync(path.join(dist, "index.html"), "utf8");
const styles = (template.match(/<link rel="stylesheet"[^>]*>/g) ?? []).join("\n    ");
if (!styles) throw new Error("no stylesheet found in dist/index.html");

const home = renderHome(template);
if (home.includes('<div id="root"></div>')) throw new Error("home page was not pre-rendered");
fs.writeFileSync(path.join(dist, "index.html"), home);
for (const page of [...PAGES, NOT_FOUND]) {
  fs.writeFileSync(path.join(dist, `${page.slug}.html`), renderPage(page, styles));
}
fs.writeFileSync(path.join(dist, "sitemap.xml"), renderSitemap());
fs.rmSync(path.join(web, "dist-ssr"), { recursive: true, force: true });

console.log(`pre-rendered home and ${PAGES.length} pages`);
if (!SITE.contactEmail) console.warn("Contact page skipped: set contactEmail in web/src/content/site.ts");
