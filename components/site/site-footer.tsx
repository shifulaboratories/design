import { HoverLink as Link } from "@/components/site/hover-link";
import { Mark } from "./logo";
import { GITHUB_URL } from "./site-header";
import { WORK_WITH_US_URL } from "@/lib/showcase";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
        <div className="flex flex-col gap-4">
          <Mark className="size-7" />
          <p className="max-w-xs text-sm text-muted">
            The open-source design and component library behind Shifu Labs properties. Free forever, no account needed, MIT licensed.
          </p>
        </div>
        {[
          { title: "Library", links: [["Components", "/components"], ["Templates", "/templates"], ["Recipes", "/recipes"], ["Themes", "/themes"], ["Showcase", "/showcase"], ["Docs", "/docs"]] },
          { title: "Resources", links: [["Playbooks", "/playbooks"], ["Guides", "/guides"], ["Free tools", "/tools"], ["Changelog", "/changelog"]] },
          { title: "Source", links: [["GitHub", GITHUB_URL], ["Registry index", "/r/registry.json"], ["License", `${GITHUB_URL}/blob/main/LICENSE`]] },
          { title: "Shifu Labs", links: [["shifulab.com", "https://shifulab.com"], ["Built by Shifu", "/showcase#built-by-shifu"], ["Email us", WORK_WITH_US_URL]] },
        ].map((g) => (
          <div key={g.title} className="flex flex-col gap-3">
            <p className="label text-muted">{g.title}</p>
            {g.links.map(([label, href]) => (
              <Link key={label} href={href} className="text-sm transition-colors hover:text-accent">
                {label}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <div className="border-t border-border">
        <div className="label mx-auto flex max-w-7xl justify-between px-5 py-5 text-muted">
          <span>Know the trade · Pick the tools · Do the work</span>
          <span>© 2026 Shifu Labs</span>
        </div>
      </div>
    </footer>
  );
}
