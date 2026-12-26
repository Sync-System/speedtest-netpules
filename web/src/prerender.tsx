import { renderToStaticMarkup, renderToString } from "preact-render-to-string";
import App from "./App";
import { Logo } from "./components/ClassicHeader";
import { Footer } from "./components/Footer";
import { FAQ } from "./content/faq";
import { GUIDES, PAGES, type Page } from "./content/pages";
import { SITE } from "./content/site";

/** JSON-LD sits in a <script>, so "<" must not be able to close it. */
function jsonLd(data: object): string {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

const attr = (text: string) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/** Home page: real markup for crawlers and first paint; the app then takes over. */
export function renderHome(template: string): string {
  // Starts connecting to the test server before the app has loaded.
  const preconnect = API_BASE ? `<link rel="preconnect" href="${API_BASE}" crossorigin />\n    ` : "";
  const faq = jsonLd({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  });
  return template
    .replace("</head>", () => `${preconnect}${faq}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${renderToString(<App />)}</div>`);
}

function Article({ page }: { page: Page }) {
  const updated = new Date(page.updated).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const more = GUIDES.filter((g) => g.slug !== page.slug).slice(0, 3);
  // Keeps a figure and its unit on one line, e.g. in the tables on a phone.
  const body = page.body.replace(/(\d\+?) (?=(?:ms|Mbps|Gbps|MB|GB)\b)/g, "$1\u00a0");
  return (
    <div className="flex min-h-screen flex-col">
      <header className="px-5 py-2 sm:px-8 sm:py-4">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between">
          <Logo href="/" />
          <a
            href="/guides"
            className="-mr-3 flex min-h-11 items-center px-3 text-[15px] font-medium text-muted-foreground hover:text-foreground"
          >
            Guides
          </a>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-12 pt-6 sm:px-8 sm:pt-10">
        <h1 className="max-w-[22ch] text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
          {page.title}
        </h1>
        {page.slug !== "guides" && page.slug !== "404" && (
          <p className="mt-3 text-sm text-muted-foreground">Updated {updated}</p>
        )}
        <div className="article mt-6" dangerouslySetInnerHTML={{ __html: body }} />
        {page.kind === "guide" && (
          <aside className="mt-12 rounded-2xl bg-secondary p-6 sm:p-8">
            <h2 className="text-2xl font-bold">Check your connection now</h2>
            <p className="mt-1 text-muted-foreground">Free, about 20 seconds, no sign-up.</p>
            <a
              href="/"
              className="mt-4 inline-flex min-h-11 items-center rounded-full bg-primary px-6 font-bold text-primary-foreground"
            >
              Run the speed test
            </a>
            <h3 className="mt-7 font-semibold">Read next</h3>
            <ul className="mt-1">
              {more.map((g) => (
                <li key={g.slug}>
                  <a href={`/${g.slug}`} className="inline-flex min-h-11 items-center text-primary underline">
                    {g.nav}
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </main>
      <Footer />
    </div>
  );
}

export const NOT_FOUND: Page = {
  slug: "404",
  nav: "",
  title: "Page not found",
  description: "This page doesn't exist.",
  updated: "2026-12-27",
  kind: "info",
  body: `<p class="lead">This page doesn't exist or has moved.</p><p><a href="/">Run a speed test</a> or browse the <a href="/guides">guides</a>.</p>`,
};

/** A complete static page. `shared` is what every page's head has in common: the styles and the script from index.html. */
export function renderPage(page: Page, shared: string): string {
  const url = `${SITE.url}/${page.slug}`;
  const missing = page === NOT_FOUND;
  const article = jsonLd({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: page.title,
    description: page.description,
    dateModified: page.updated,
    image: `${SITE.url}/og-image.png`,
    mainEntityOfPage: url,
    author: { "@type": "Organization", name: SITE.name, url: `${SITE.url}/about` },
    publisher: { "@type": "Organization", name: SITE.name, url: SITE.url },
  });
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${attr(page.title)}${page.title.includes(SITE.name) ? "" : ` | ${SITE.name}`}</title>
    <meta name="description" content="${attr(page.description)}" />
    ${missing ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${url}" />`}
    <meta name="theme-color" content="#06282d" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta property="og:type" content="${page.kind === "guide" ? "article" : "website"}" />
    <meta property="og:title" content="${attr(page.title)}" />
    <meta property="og:description" content="${attr(page.description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:site_name" content="${SITE.name}" />
    <meta property="og:image" content="${SITE.url}/og-image.png" />
    <meta name="twitter:card" content="summary_large_image" />
    ${shared}
    ${page.kind === "guide" ? article : ""}
  </head>
  <body>${renderToStaticMarkup(<Article page={page} />)}</body>
</html>
`;
}

export function renderSitemap(): string {
  const newest = PAGES.map((p) => p.updated).sort().at(-1);
  const urls = [{ loc: `${SITE.url}/`, updated: newest }, ...PAGES.map((p) => ({ loc: `${SITE.url}/${p.slug}`, updated: p.updated }))];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${u.updated}</lastmod></url>`).join("\n")}
</urlset>
`;
}

export { PAGES, SITE };
