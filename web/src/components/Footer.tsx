import { FAQ } from "../content/faq";
import { GUIDE_LINKS, INFO_LINKS } from "../content/links";
import { SITE } from "../content/site";

export function Faq() {
  return (
    <section>
      <h2 className="text-2xl font-bold">Frequently asked questions</h2>
      <div className="mt-5 grid gap-x-12 gap-y-7 md:grid-cols-2">
        {FAQ.map(({ q, a }) => (
          <div key={q}>
            <h3 className="font-semibold">{q}</h3>
            <p className="mt-1 max-w-[65ch] text-[15px] leading-relaxed text-muted-foreground">{a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Links({ title, links }: { title: string; links: { slug: string; nav: string }[] }) {
  return (
    <nav aria-label={title}>
      <p className="text-base font-bold">{title}</p>
      <ul className="mt-1">
        {links.map(({ slug, nav }) => (
          <li key={slug}>
            <a
              href={`/${slug}`}
              className="inline-flex min-h-11 items-center text-[15px] text-muted-foreground hover:text-foreground hover:underline"
            >
              {nav}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Footer() {
  return (
    <footer className="mt-8 w-full border-t border-border bg-card">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-9 sm:grid-cols-3 sm:px-8">
        <p className="max-w-[34ch] text-[15px] text-muted-foreground">
          <strong className="block text-base text-foreground">{SITE.name}</strong>
          Free internet speed test. No sign-up, and your results stay in your browser.
        </p>
        <Links title="Guides" links={GUIDE_LINKS} />
        <Links title="About this site" links={INFO_LINKS} />
      </div>
      <p className="border-t border-border px-6 py-4 text-center text-[13px] text-muted-foreground">
        © {new Date().getFullYear()} {SITE.name}
      </p>
    </footer>
  );
}
