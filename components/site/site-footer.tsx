import { HoverLink as Link } from "@/components/site/hover-link";
import { Mark } from "./logo";
import { GITHUB_URL } from "./site-header";
import { WORK_WITH_US_URL } from "@/lib/showcase";

const links: [string, string][] = [
  ["Components", "/components"],
  ["Examples", "/examples"],
  ["Docs", "/docs"],
  ["Resources", "/resources"],
  ["For business", "/library"],
  ["GitHub", GITHUB_URL],
  ["shifulab.com", "https://shifulab.com"],
  ["Email us", WORK_WITH_US_URL],
];

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-12 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <Mark className="size-6" />
          <p className="text-sm text-muted">Free and open source. © 2026 Shifu Labs</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3">
          {links.map(([label, href]) => (
            <Link key={label} href={href} className="text-sm text-muted transition-colors hover:text-foreground">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
