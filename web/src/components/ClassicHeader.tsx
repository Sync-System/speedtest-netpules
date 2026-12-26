import { Moon, Sun } from "lucide-react";
import { useTheme } from "../lib/useTheme";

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
      {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
    </button>
  );
}

export function Logo({ href }: { href: string }) {
  return (
    <a href={href} className="flex items-center gap-2.5 font-heading text-xl font-extrabold tracking-tight">
      <img src="/favicon.svg" alt="" width={28} height={28} />
      Speedtest4u
    </a>
  );
}

export function ClassicHeader() {
  return (
    <header className="px-5 py-2 sm:px-8 sm:py-4">
      <div className="mx-auto flex max-w-6xl items-center justify-between">
        <Logo href="#top" />
        <div className="flex items-center gap-2">
          <nav className="hidden text-[15px] font-medium text-muted-foreground sm:flex">
            <a href="#history" className="px-3 py-2.5 hover:text-foreground">
              History
            </a>
            <a href="/guides" className="px-3 py-2.5 hover:text-foreground">
              Guides
            </a>
            <a href="/about" className="px-3 py-2.5 hover:text-foreground">
              About
            </a>
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
