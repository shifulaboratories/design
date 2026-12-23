/**
 * The shape of company/settings.ts, plus the few things every part of the site derives from it.
 * Anything that names the owner of this library (brand, address, contact) reads from here.
 */
import { settings } from "../company/settings";

export type Settings = {
  /** Full name of the library: page titles, search results, agent instructions. */
  name: string;
  /** What people call it in a sentence. */
  shortName: string;
  /** Lowercase, with hyphens. Names the MCP server and, in a private library, the install commands (@slug/button). */
  slug: string;
  /** Where the library is hosted, with no slash at the end. */
  url: string;
  /**
   * "private" asks search engines to stay away, drops the open source wording and makes install
   * commands work behind a sign-in. It does NOT lock the site: put a sign-in in front of it on
   * your host. See docs/company-library.md.
   */
  visibility: "public" | "private";
  owner: { name: string; url?: string };
  /** Shown as "Email us" in the footer. */
  contactEmail?: string;
  /** Shown as "GitHub" in the footer. */
  repoUrl?: string;
  /** The logo is one SVG path. It also becomes the browser icon and goes on social cards. */
  logo: { word: string; suffix?: string; path: string; viewBox: string };
  /** The line next to the logo in the footer. */
  footer: string;
  /** One or two sentences about the library. */
  description: string;
  /** Search and social text for the home page. {components} and {themes} become live counts. */
  home: { title: string; description: string; eyebrow: string; cardTitle?: string };
  /** What the owner sells, for search engines. Leave out if nothing. */
  services?: { title: string; blurb: string }[];
  themes: {
    /** The theme the site itself wears. */
    site: string;
    /** The theme previews start in, and the one agents use when nobody picks one. */
    default: string;
    /** Themes in the pickers. Each needs gallery pictures: npm run thumbs. */
    featured: string[];
    /** Themes to leave out of the library. */
    off?: string[];
  };
  /** Which library components are on. Your own, in company/registry.ts, are on unless listed in `off`. */
  components?: {
    /** Offer only these library components. Leave out to offer all of them. */
    only?: string[];
    off?: string[];
  };
  /**
   * Headers installs and agents send to get past the sign-in on a private library. Write secrets as
   * ${NAME}: they are read from each person's environment and never belong in this file.
   */
  accessHeaders?: Record<string, string>;
};

export { settings };
export const isPrivate = settings.visibility === "private";

/** The name inside a sentence: "the Shifu Design Library", but plain "Acme Design". */
export const nameInText = / (library|system|kit)$/i.test(settings.name) ? `the ${settings.name}` : settings.name;
