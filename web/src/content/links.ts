import { SITE } from "./site";

/**
 * Footer links. Kept apart from pages.ts so the home page's JavaScript doesn't
 * carry the text of every guide. A test checks that the two agree.
 */
export const GUIDE_LINKS = [
  { slug: "what-is-a-good-internet-speed", nav: "What is a good internet speed?" },
  { slug: "why-is-my-wifi-slow", nav: "Why is my Wi-Fi slow?" },
  { slug: "how-to-fix-high-ping", nav: "How to fix high ping" },
  { slug: "what-is-bufferbloat", nav: "What is bufferbloat?" },
  { slug: "mbps-vs-mbs", nav: "Mbps vs MB/s" },
];

export const INFO_LINKS = [
  { slug: "about", nav: "About" },
  { slug: "how-it-works", nav: "How the test works" },
  { slug: "privacy", nav: "Privacy policy" },
  { slug: "terms", nav: "Terms of use" },
  ...(SITE.contactEmail ? [{ slug: "contact", nav: "Contact" }] : []),
];
