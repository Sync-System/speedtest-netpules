import { createHash } from "node:crypto";
import fs from "node:fs";
import { expect, test } from "vitest";
import { GUIDE_LINKS, INFO_LINKS } from "../src/content/links";
import { GUIDES, INFO, PAGES } from "../src/content/pages";
import { NOT_FOUND, renderHome, renderPage, renderSitemap } from "../src/prerender";
import { getVerdicts } from "../src/lib/verdict";

test("footer links match the pages", () => {
  const pick = (pages: { slug: string; nav: string }[]) => pages.map(({ slug, nav }) => ({ slug, nav }));
  expect(GUIDE_LINKS).toEqual(pick(GUIDES));
  expect(INFO_LINKS).toEqual(pick(INFO));
});

test("every internal link goes to a real page", () => {
  const known = new Set(["/", ...PAGES.map((page) => `/${page.slug}`)]);
  for (const page of [...PAGES, NOT_FOUND]) {
    const html = renderPage(page, "");
    for (const [, href] of html.matchAll(/<a [^>]*href="(\/[^"]*)"/g)) expect(known, page.slug).toContain(href);
  }
});

test.each(PAGES.map((page) => [page.slug, page] as const))("%s has usable search metadata", (slug, page) => {
  const html = renderPage(page, "");
  expect(html.match(/<h1/g)).toHaveLength(1);
  expect(html).toContain(`<link rel="canonical" href="https://speedtest4u.com/${slug}" />`);
  expect(page.title.length).toBeLessThanOrEqual(60);
  expect(page.description.length).toBeLessThanOrEqual(160);
  expect(renderSitemap()).toContain(`/${slug}</loc>`);
});

test("the home page is real HTML without JavaScript", () => {
  const html = renderHome('<head></head><div id="root"></div>');
  expect(html).toContain("<h1");
  expect(html).toContain('"@type":"FAQPage"');
  expect(html.replace(/<[^>]*>/g, " ").split(/\s+/).length).toBeGreaterThan(300);
});

test("both security policies allow the script in index.html", () => {
  const read = (path: string) => fs.readFileSync(new URL(path, import.meta.url), "utf8");
  const script = read("../index.html").match(/<script>([^]*?)<\/script>/)![1];
  const hash = `'sha256-${createHash("sha256").update(script).digest("base64")}'`;
  expect(read("../public/_headers")).toContain(hash);
  expect(read("../../server/app.js")).toContain(hash);
});

test("the 404 page is not indexed", () => {
  expect(renderPage(NOT_FOUND, "")).toContain('content="noindex"');
});

test("verdicts follow the measurements", () => {
  const good = { downloadMbps: 100, uploadMbps: 50, pingMs: 15, jitterMs: 2, loadedPingMs: 25, loadedPingFailed: false };
  expect(getVerdicts(good).map((v) => v.level)).toEqual(["good", "good", "good", "good"]);
  expect(getVerdicts({ ...good, pingMs: 300 })[2].level).toBe("poor");
  expect(getVerdicts({ ...good, loadedPingFailed: true })[1].level).toBe("limited");
});
