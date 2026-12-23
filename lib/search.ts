/** Search shared by the gallery and the ⌘K menu: ranked, forgiving of typos, and aware of other names for things. */

export type Searchable = {
  title: string;
  /** Tags and search words, lowercase. */
  tags: string[];
  /** Everything else worth matching, lowercase: description, category, when to use it. */
  text: string;
};

/** What people type, and the words our titles and tags use for it. */
const SYNONYMS: Record<string, string[]> = {
  popup: ["dialog", "modal"],
  popover: ["dialog", "tooltip"],
  spinner: ["loader", "loading"],
  loading: ["loader"],
  nav: ["navigation", "navbar"],
  menu: ["navigation"],
  graph: ["chart"],
  slider: ["carousel", "range"],
  carousel: ["gallery", "slider"],
  bg: ["background"],
  wallpaper: ["background"],
  cta: ["button", "call to action"],
  toggle: ["switch"],
  dropdown: ["select", "menu"],
  photo: ["image", "gallery"],
  photos: ["images", "gallery"],
  picture: ["image", "gallery"],
  pictures: ["images", "gallery"],
  mouse: ["cursor"],
  pointer: ["cursor"],
  swipe: ["drag"],
  parallax: ["scroll"],
  gradient: ["background"],
  fluid: ["liquid"],
  chrome: ["metal"],
  water: ["liquid"],
  neon: ["glow"],
  stars: ["space"],
  galaxy: ["space"],
  vintage: ["retro"],
  pixel: ["retro"],
  fun: ["playful"],
  headline: ["text", "hero"],
  typography: ["text"],
  login: ["sign in"],
  signup: ["sign up"],
  notification: ["toast"],
  alert: ["toast"],
  celebration: ["success", "confetti"],
  grid: ["bento", "table"],
  three: ["3d"],
  threejs: ["3d"],
};

const wordsOf = (s: string) => s.split(/[^a-z0-9]+/).filter(Boolean);

/** True when one insertion, deletion, substitution or swap turns `a` into `b`. */
export function nearly(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

/** How well one word of the query fits an item. 0 = not at all. */
function wordScore(item: Searchable, term: string): number {
  const title = wordsOf(item.title.toLowerCase());
  if (title[0] === term) return 12;
  if (title.includes(term)) return 10;
  if (item.tags.includes(term)) return 9;
  if (title.some((w) => w.startsWith(term))) return 7;
  const tagWords = item.tags.flatMap(wordsOf);
  if (tagWords.includes(term)) return 6;
  if (tagWords.some((w) => w.startsWith(term))) return 4;
  const text = wordsOf(item.text);
  if (text.includes(term)) return 2;
  if (term.length > 2 && text.some((w) => w.startsWith(term))) return 1;
  return 0;
}

function termScore(item: Searchable, term: string): number {
  const direct = wordScore(item, term);
  if (direct) return direct;
  for (const other of SYNONYMS[term] ?? [])
    if (item.tags.includes(other) || item.title.toLowerCase().includes(other)) return 3;
  return 0;
}

/** The items that match every word of the query, best first. An empty query returns them all, in order. */
export function search<T extends Searchable>(items: T[], query: string): T[] {
  const terms = wordsOf(query.toLowerCase());
  if (!terms.length) return items;
  const run = (score: (item: T, term: string) => number) =>
    items
      .map((item) => {
        const scores = terms.map((t) => score(item, t));
        return { item, score: scores.includes(0) ? 0 : scores.reduce((a, b) => a + b, 0) };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((r) => r.item);
  const found = run(termScore);
  if (found.length) return found;
  // Nothing: maybe a typo. Only then is it worth comparing against every word.
  return run((item, term) => {
    const direct = termScore(item, term);
    if (direct || term.length < 4) return direct;
    return [...wordsOf(item.title.toLowerCase()), ...item.tags.flatMap(wordsOf)].some((w) => w.length > 3 && nearly(term, w)) ? 1 : 0;
  });
}
