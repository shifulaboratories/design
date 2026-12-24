/** What a new library can begin with. Everything here can be changed or removed afterwards. */
import type { Draft } from "./types";

/** Sets of Shifu components, by what the company is making. */
export const COMPONENT_SETS: { slug: string; title: string; description: string; names: string[] }[] = [
  {
    slug: "basics",
    title: "The basics",
    description: "Buttons, inputs, cards, menus and dialogs. What almost every page needs.",
    names: ["button", "badge", "card", "input", "avatar", "progress", "switch", "select", "tabs", "dialog", "dropdown-menu", "tooltip"],
  },
  {
    slug: "website",
    title: "A website",
    description: "Navigation, hero, features, pricing, questions and footer.",
    names: ["button", "navbar", "hero", "feature-grid", "logo-cloud", "pricing", "testimonial-wall", "faq", "cta-banner", "site-footer"],
  },
  {
    slug: "app",
    title: "A product or dashboard",
    description: "App frame, tables, charts, settings and sign-in.",
    names: ["app-shell", "stat-card", "line-chart", "bar-chart", "data-grid", "activity-feed", "settings-layout", "auth-form", "command-dialog", "toast-stack", "file-upload", "date-picker"],
  },
];

/** `look` is enough to draw the setup page in a style before it has been fetched. */
export const STYLES = [
  { slug: "soft", title: "Soft", description: "Quiet greys, white cards, pill buttons.", look: ["#fafafa", "#18181b", "#18181b", "#fafafa", "14px", "Inter"] },
  { slug: "cobalt", title: "Cobalt", description: "Crisp white and one sure blue.", look: ["#f6f6f7", "#0f1115", "#164cf4", "#ffffff", "14px", "Inter"] },
  { slug: "editorial", title: "Editorial", description: "Warm paper, black ink, big serifs.", look: ["#f7f5f0", "#121212", "#121212", "#f7f5f0", "0px", "Fraunces"] },
  { slug: "field", title: "Field", description: "Deep green, large and friendly.", look: ["#f3f5f4", "#0f1d1a", "#0e5c48", "#ffffff", "16px", "Figtree"] },
  { slug: "console", title: "Console", description: "Near black, tight and technical.", look: ["#0b0b0d", "#ececef", "#ececef", "#0b0b0d", "6px", "Geist"] },
];

const text = (s: string) => s.trim().replace(/^ {4}/gm, "");
const own = { tags: [] as string[], source: null, license: null, shareable: true };

export const GUIDANCE: Draft[] = [
  {
    ...own,
    kind: "guide",
    name: "house-rules",
    title: "House rules",
    description: "Read before every build. Make these your own.",
    tags: ["rules"],
    data: {
      always: true,
      content: text(`
    ## Put it together
    - Look in the library before writing a component. If something close exists, use it and pass it different content.
    - One main action per screen. Everything else is quieter.
    - Use the style's colours, corners, shadows and fonts. Never write a colour straight into the code.
    - Leave more space between groups than inside them. Line things up on one left edge.

    ## Make it work for everyone
    - Everything clickable is a button or a link, can be reached with Tab and shows where the focus is.
    - Text has a contrast of at least 4.5 to 1. Colour is never the only sign of a state.
    - It works at 360 pixels wide, with no sideways scrolling.
    - Animations stop for people who ask for less motion.

    ## Finish it
    - Draw the loading, empty and error states, not only the full one.
    - Use real words and believable numbers. No lorem ipsum.
    `),
    },
  },
  {
    ...own,
    kind: "skill",
    name: "design-review",
    title: "Design review",
    description: "Checks a page against the company's style and fixes what is off.",
    tags: ["review", "quality"],
    data: {
      when: "Someone asks to review, polish or improve how a page looks, or a page has just been built.",
      content: text(`
    # Design review

    1. Call start_building to load the style and the house rules.
    2. Look at the page itself, at 1440 and at 390 pixels wide. If you can take screenshots, do. Code alone hides most problems.
    3. Run check_code on every file you will touch.
    4. Ask these in order, and write down what fails:
       - **First look:** in three seconds, is it clear what this page is and what to do next?
       - **Order:** do size and weight follow importance? Squint: what stands out first should matter most.
       - **Space:** are related things close together and separate things apart? Are edges aligned?
       - **Consistency:** is the same thing drawn the same way everywhere? Is anything handmade that the library already has?
       - **Words:** can any sentence be cut? Do buttons say what happens?
       - **States:** hover, focus, loading, empty, error, very long text, no picture.
       - **Phone:** does anything overflow, shrink too far or become hard to tap?
    5. Fix the few things that change the page most before the small ones. Prefer removing to adding.
    6. Look at it again, then say what you changed and what you left.
    `),
    },
  },
  {
    ...own,
    kind: "skill",
    name: "make-it-ours",
    title: "Make it ours",
    description: "Turns a component from another site into one that belongs in this library.",
    tags: ["components", "adapt"],
    data: {
      when: "A component was just added from another site, or one in the library doesn't match the style.",
      content: text(`
    # Make it ours

    1. Get the component with get_item and the style with start_building.
    2. Change its colours to the style's colours. add_component and check_code list the ones that don't exist here.
    3. Use the style's corners, shadows and fonts. Remove decoration the style wouldn't have, like extra gradients and glows.
    4. If it draws its own button, input or card and the library has one, use the library's.
    5. Turn fixed words, pictures and lists into props. Keep the props few and plainly named.
    6. Check the keyboard, the focus ring, less motion and a 360 pixel width.
    7. Write an example with believable content for this company.
    8. Run check_code, then save it with save_component under the same name. The version before stays in its history.

    Keep the note about where it came from and its licence. Changing the code doesn't change who owns it.
    `),
    },
  },
  {
    ...own,
    kind: "skill",
    name: "interface-writing",
    title: "Interface writing",
    description: "Words for buttons, errors, empty states and headings.",
    tags: ["copy", "words"],
    data: {
      when: "Writing or improving any text that people see on a page or in an app.",
      content: text(`
    # Interface writing

    - Say what it does, in the words the reader would use. Short sentences.
    - **Headings** say the benefit or the fact, not the category: "Get paid in two days", not "Payments".
    - **Buttons** start with a verb and say what happens: "Send invoice", not "Submit". The next screen or message uses the same verb: "Invoice sent".
    - **Errors** say what happened and what to do: "That card was declined. Try another one." Don't blame and don't apologise twice.
    - **Empty states** say what will be here and offer the first step.
    - **Confirmations** name the thing: "Delete 3 contacts?", with "Delete contacts" and "Keep them".
    - Use sentence case. Skip "please", "simply", "just" and exclamation marks.
    - Write numbers as figures, dates the way the reader's country does, and times with their time zone when people are far apart.
    `),
    },
  },
];
