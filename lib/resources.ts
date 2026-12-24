/**
 * The reading list on /resources: other people's best writing on design.
 *
 * To add one: open the link and read it first, then say in one or two of your own
 * sentences what a reader gets from it. Don't paste the author's text.
 */

export type Resource = {
  title: string;
  /** Who made it: a company, or the writer. */
  by: string;
  href: string;
  /** Why it's worth the time, in our words. */
  why: string;
};

export type ResourceGroup = { id: string; title: string; items: Resource[] };

export const resourceGroups: ResourceGroup[] = [
  {
    id: "ai",
    title: "Designing with AI",
    items: [
      {
        title: "How our agents build on-brand pages with design.md",
        by: "Vercel",
        href: "https://vercel.com/blog/how-our-agents-build-on-brand-pages-with-design-md",
        why: "One public file that teaches any agent to design like Vercel, and the more than 200 test runs behind it. In their small test, first drafts had 39 known mistakes with the file and 91 without.",
      },
      {
        title: "The new rules of context engineering",
        by: "Anthropic",
        href: "https://claude.dev/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models/",
        why: "The case for writing fewer instructions. Anthropic cut over 80% of Claude Code’s system prompt for its newest models and saw no drop in its coding tests. Skills still help when they hold opinions only your team has.",
      },
      {
        title: "Harness design for long-running apps",
        by: "Anthropic",
        href: "https://www.anthropic.com/engineering/harness-design-long-running-apps",
        why: "How to get an agent to judge design. “Is it beautiful?” gets vague answers, so they score four things instead: design quality, originality, craft and function.",
      },
      {
        title: "Agents with taste",
        by: "Emil Kowalski",
        href: "https://aiforui.dev/agents-with-taste",
        why: "Agents build well but don’t know why one choice feels better than another. Kowalski writes the reasons down, with real numbers for easing, timing and scale.",
      },
    ],
  },
  {
    id: "companies",
    title: "Company guides",
    items: [
      {
        title: "Human Interface Guidelines",
        by: "Apple",
        href: "https://developer.apple.com/design/human-interface-guidelines/",
        why: "The reference for how apps should behave on Apple devices. Start with the eight design principles, then look up a component when you need it.",
      },
      {
        title: "Material Design 3",
        by: "Google",
        href: "https://m3.material.io/foundations",
        why: "Google’s open-source system. The foundations section is the useful part even if you never use the look: layout, states, tokens and accessibility.",
      },
      {
        title: "The research behind expressive design",
        by: "Google",
        href: "https://design.google/library/expressive-material-design-google-research",
        why: "Google ran 46 studies with more than 18,000 people to test bolder design. People often found key buttons faster, but breaking a familiar layout made one app harder to use.",
      },
      {
        title: "Web Interface Guidelines",
        by: "Vercel",
        href: "https://vercel.com/design/guidelines",
        why: "A checklist for the last 10% of a web page: focus, forms, loading, touch and motion. Run through it before you ship.",
      },
      {
        title: "Government design principles",
        by: "GOV.UK",
        href: "https://www.gov.uk/guidance/government-design-principles",
        why: "Eleven short rules from a team whose work has to make sense to everyone. The one to remember is that making something simple is the hard part.",
      },
      {
        title: "Voice and tone",
        by: "Mailchimp",
        href: "https://styleguide.mailchimp.com/voice-and-tone/",
        why: "Words are part of the design. This explains how to sound like the same company everywhere while adjusting to how the reader feels.",
      },
    ],
  },
  {
    id: "taste",
    title: "Taste and quality",
    items: [
      {
        title: "Taste for Makers",
        by: "Paul Graham",
        href: "https://paulgraham.com/taste.html",
        why: "Argues that taste isn’t just opinion. If you can get better at design, some designs must be better than others. From 2002 and still holds up.",
      },
      {
        title: "Notes on “Taste”",
        by: "Brie Wolfson",
        href: "https://www.are.na/editorial/notes-on-taste",
        why: "Separates taste from money, snobbery and being correct. It comes from paying attention for a long time.",
      },
      {
        title: "Developing Taste",
        by: "Emil Kowalski",
        href: "https://emilkowal.ski/ui/developing-taste",
        why: "The practical version: look at great work, ask why you like it, and make a lot of things.",
      },
      {
        title: "Why is quality so rare?",
        by: "Karri Saarinen, Linear",
        href: "https://linear.app/now/why-is-quality-so-rare",
        why: "Faster tools make it easier to build and harder to care. Linear’s co-founder on treating quality as the business plan.",
      },
      {
        title: "Quality Wednesdays",
        by: "Tuomas Artman, Linear",
        href: "https://linear.app/now/quality-wednesdays",
        why: "A habit any team can copy. Each engineer finds and fixes one small flaw a week, which added up to over 1,000 fixes in two years.",
      },
    ],
  },
  {
    id: "details",
    title: "Getting the details right",
    items: [
      {
        title: "Invisible Details of Interaction Design",
        by: "Rauno Freiberg",
        href: "https://rauno.me/craft/interaction-design",
        why: "Why swipes, pinches and menus on your phone feel right, taken apart one by one. You’ll notice them everywhere afterwards.",
      },
      {
        title: "Designing Fluid Interfaces",
        by: "Apple, WWDC 2018",
        href: "https://developer.apple.com/videos/play/wwdc2018/803/",
        why: "A talk on motion that follows your hand: springs, momentum, and letting people change their mind halfway through a gesture.",
      },
      {
        title: "Great Animations",
        by: "Emil Kowalski",
        href: "https://emilkowal.ski/ui/great-animations",
        why: "When to animate, how fast, and when to leave it out. Short enough to read before your next hover effect.",
      },
      {
        title: "Designing accessible color systems",
        by: "Stripe",
        href: "https://stripe.com/blog/accessible-color-systems",
        why: "How Stripe rebuilt its palette so you can tell if text will be readable by counting the steps between two colors.",
      },
      {
        title: "Understanding the color scale",
        by: "Radix",
        href: "https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale",
        why: "Gives each of 12 shades a job, from page background to body text. It takes the guessing out of hover and border colors.",
      },
      {
        title: "Designing Beautiful Shadows in CSS",
        by: "Josh W. Comeau",
        href: "https://www.joshwcomeau.com/css/designing-shadows/",
        why: "Most shadows look like gray smudges. Fix yours with one light source, a few layers and a tint from the background.",
      },
      {
        title: "Typography in ten minutes",
        by: "Matthew Butterick",
        href: "https://practicaltypography.com/typography-in-ten-minutes.html",
        why: "Five rules that fix most pages, starting with the body text: its size, line spacing, line length and font.",
      },
      {
        title: "10 usability heuristics",
        by: "Jakob Nielsen",
        href: "https://www.nngroup.com/articles/ten-usability-heuristics/",
        why: "The standard list for finding what’s wrong with a screen. It has been the same ten since 1994.",
      },
    ],
  },
];

export const resourceCount = resourceGroups.reduce((n, g) => n + g.items.length, 0);
