import { HoverLink as Link } from "@/components/site/hover-link";
import { Mark } from "./logo";
import { settings } from "@/lib/settings";
import { CONTACT_URL } from "@/lib/site";
import { recipes } from "@/registry/recipes/index";
import { templates } from "@/registry/templates";

const { owner, repoUrl } = settings;

const links = [
  ["Components", "/components"],
  templates.length + recipes.length > 0 && ["Examples", "/examples"],
  ["Docs", "/docs"],
  repoUrl && ["GitHub", repoUrl],
  owner.url && [new URL(owner.url).host, owner.url],
  CONTACT_URL && ["Email us", CONTACT_URL],
].filter((link): link is [string, string] => Array.isArray(link));

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-12 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <Mark className="size-6" />
          <p className="text-sm text-muted">{settings.footer}</p>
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
