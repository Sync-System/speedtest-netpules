import { useTheme } from "../lib/useTheme";
import { Icon } from "./Icon";

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const next = theme === "dark" ? "light" : "dark";

  return (
    <button
      onClick={toggle}
      // Names the action, not the state: that's what pressing it does.
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
    >
      <Icon name={theme === "dark" ? "sun" : "moon"} size={19} />
    </button>
  );
}

/** The mark is drawn in place (it matches public/favicon.svg) to save a request. */
export function Logo({ href }: { href: string }) {
  return (
    <a href={href} className="flex min-h-11 items-center gap-2.5 text-xl font-extrabold tracking-tight">
      <svg viewBox="0 0 32 32" width={28} height={28} fill="none" stroke-width="4" stroke-linecap="round" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#0b4a50" />
        <path d="M8.2 22.5A10 10 0 1 1 23.8 22.5" stroke="#2f7a7c" />
        <path d="M8.2 22.5A10 10 0 0 1 19.4 6.9" stroke="#63e0c2" />
        <circle cx="16" cy="16.5" r="2.6" fill="#ff9a78" />
      </svg>
      Speedtest4u
    </a>
  );
}

const LINK = "min-h-11 items-center px-3 hover:text-foreground";

export function ClassicHeader() {
  return (
    <header className="px-5 py-2 sm:px-8 sm:py-4 short:py-0">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between">
        <Logo href="#top" />
        <div className="flex items-center sm:gap-2">
          <nav className="flex text-[15px] font-medium text-muted-foreground">
            <a href="#history" className={`hidden sm:flex ${LINK}`}>
              History
            </a>
            <a href="/guides" className={`hidden min-[360px]:flex ${LINK}`}>
              Guides
            </a>
            <a href="/about" className={`hidden sm:flex ${LINK}`}>
              About
            </a>
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
