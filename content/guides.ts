/**
 * Step-by-step guides. Each block is a paragraph, a code sample, a numbered list,
 * a tip, or a media slot. Media slots are placeholders until the recordings exist.
 */

export type GuideBlock =
  | { kind: "p"; text: string }
  | { kind: "code"; lang: "bash" | "tsx" | "css" | "json" | "text"; code: string; caption?: string }
  | { kind: "list"; items: string[] }
  | { kind: "tip"; text: string }
  | { kind: "media"; type: "video" | "gif"; caption: string; src?: string };

export type Guide = {
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  level: "Beginner" | "Intermediate";
  sections: { heading: string; blocks: GuideBlock[] }[];
};

const MCP_URL = "https://design.shifulab.com/api/mcp";

export const guides: Guide[] = [
  {
    slug: "build-a-site-with-your-agent",
    title: "Build a site with your agent in 10 minutes",
    summary:
      "Connect Claude Code, Cursor or VS Code to the library's MCP server, ask for a page, and let the agent pick, install and assemble the parts.",
    minutes: 10,
    level: "Beginner",
    sections: [
      {
        heading: "What you'll end up with",
        blocks: [
          { kind: "p", text: "A landing page in your own Next.js project, built from library components in the theme you choose. Every file is yours to edit afterwards, and nothing is installed as a runtime dependency." },
          { kind: "media", type: "video", caption: "The whole flow, from an empty project to a finished landing page, in about ten minutes." },
        ],
      },
      {
        heading: "1. Start a project",
        blocks: [
          { kind: "p", text: "Any React project with Tailwind CSS v4 works. If you're starting from nothing, this gets you there, then sets up shadcn so the agent can install components by URL." },
          { kind: "code", lang: "bash", code: "npx create-next-app@latest my-site --ts --tailwind --app\ncd my-site\nnpx shadcn@latest init" },
        ],
      },
      {
        heading: "2. Connect the MCP server",
        blocks: [
          { kind: "p", text: "The server is free and needs no account. In Claude Code, run this in your project's terminal:" },
          { kind: "code", lang: "bash", code: `claude mcp add --transport http shifu-design ${MCP_URL}` },
          { kind: "p", text: "In Cursor, add it to .cursor/mcp.json. In VS Code, use .vscode/mcp.json. The Your kit page has the exact snippet for each client." },
          { kind: "code", lang: "json", code: JSON.stringify({ mcpServers: { "shifu-design": { url: MCP_URL } } }, null, 2), caption: ".cursor/mcp.json" },
          { kind: "tip", text: "Heart components and themes as you browse, then create an agent key on the Your kit page. With the key in the connection, the agent picks your favourites first and reads your notes." },
        ],
      },
      {
        heading: "3. Ask for a page",
        blocks: [
          { kind: "p", text: "Be specific about the business and the page. The agent will call plan_page to get an ordered stack of components, get_theme to set up your CSS, and get_component for each part." },
          { kind: "code", lang: "text", code: "Using the shifu-design MCP server, build a landing page for a plumbing company\nin Leeds. Use the soft theme. Plan the page first and show me the plan,\nthen install each component and put the page together in app/page.tsx.\nWrite real copy for a plumber, not placeholder text." },
          { kind: "media", type: "gif", caption: "The agent calling plan_page and showing the proposed sections before it writes any code." },
        ],
      },
      {
        heading: "4. Check the plan, then let it build",
        blocks: [
          { kind: "p", text: "A landing plan usually comes back as navigation, hero, social proof, features, how it works, testimonial, pricing, FAQ, closing CTA and footer, with alternatives for each slot. Swap anything you don't want before the agent starts:" },
          { kind: "code", lang: "text", code: "Drop pricing and the testimonial. Use split-hero instead of hero.\nGo ahead." },
          { kind: "p", text: "The agent then installs each part with the shadcn CLI, so the files land in components/ui and you own them." },
        ],
      },
      {
        heading: "5. Make it yours",
        blocks: [
          { kind: "list", items: [
            "Change the look: ask the agent to switch theme, or edit the CSS variables in app/globals.css.",
            "Change a part: edit its file in components/ui. There's no package to update.",
            "Add a section later: ask for it by what it does, for example \"a section that shows our three service areas\". search_components finds the match.",
          ] },
        ],
      },
    ],
  },
  {
    slug: "crm-dashboard-from-parts",
    title: "Build a CRM dashboard from library parts",
    summary:
      "Put a working sales dashboard together from the pipeline board, metric tiles, entity list and task queue, then wire it to your own data.",
    minutes: 20,
    level: "Intermediate",
    sections: [
      {
        heading: "The layout",
        blocks: [
          { kind: "p", text: "A good CRM home screen answers three questions in order: how are we doing, what's moving, and what do I do next. Each maps to one part." },
          { kind: "list", items: [
            "How are we doing: metric-tile, in a MetricRow of three or four.",
            "What's moving: pipeline-board, one column per stage.",
            "What do I do next: task-queue, filtered to the person looking at it.",
            "Who are we talking to: entity-list, for recent accounts.",
          ] },
          { kind: "media", type: "gif", caption: "The finished dashboard in the Cobalt theme, switching between stages." },
        ],
      },
      {
        heading: "1. Install the parts",
        blocks: [
          { kind: "code", lang: "bash", code: [
            "npx shadcn@latest add https://design.shifulab.com/r/theme-cobalt.json",
            "npx shadcn@latest add https://design.shifulab.com/r/app-frame.json",
            "npx shadcn@latest add https://design.shifulab.com/r/metric-tile.json",
            "npx shadcn@latest add https://design.shifulab.com/r/pipeline-board.json",
            "npx shadcn@latest add https://design.shifulab.com/r/task-queue.json",
            "npx shadcn@latest add https://design.shifulab.com/r/entity-list.json",
          ].join("\n") },
          { kind: "tip", text: "Or ask your agent: \"Using shifu-design, plan a dashboard page and install the parts.\" The dashboard recipe picks the same kind of stack." },
        ],
      },
      {
        heading: "2. Shape your data once",
        blocks: [
          { kind: "p", text: "Whatever your CRM is, map its records into one small type at the edge. The components never need to know where the data came from." },
          { kind: "code", lang: "tsx", code: `type Deal = {
  id: string;
  name: string;
  stage: "new" | "quoted" | "booked" | "won";
  value: number;
  daysInStage: number;
  owner: string;
};

// lib/deals.ts: the only file that talks to your CRM's API.
export async function getDeals(): Promise<Deal[]> {
  const res = await fetch(process.env.CRM_API_URL + "/deals", {
    headers: { Authorization: \`Bearer \${process.env.CRM_API_TOKEN}\` },
    next: { revalidate: 300 },
  });
  return (await res.json()).map(toDeal);
}` },
        ],
      },
      {
        heading: "3. Group deals into stages",
        blocks: [
          { kind: "p", text: "Open components/ui/pipeline-board.tsx to see the exact props. The pattern is the same for every board: group, total, flag what's late." },
          { kind: "code", lang: "tsx", code: `const STAGES = ["new", "quoted", "booked", "won"] as const;
const LATE_AFTER = { new: 2, quoted: 7, booked: 14, won: Infinity };

const columns = STAGES.map((stage) => {
  const deals = all.filter((d) => d.stage === stage);
  return {
    id: stage,
    title: stage[0].toUpperCase() + stage.slice(1),
    total: deals.reduce((s, d) => s + d.value, 0),
    items: deals.map((d) => ({ ...d, late: d.daysInStage > LATE_AFTER[stage] })),
  };
});` },
        ],
      },
      {
        heading: "4. Put it in a frame",
        blocks: [
          { kind: "p", text: "Wrap the page in app-frame so it reads as one product screen, with metrics on top, the board in the middle and tasks and accounts side by side below." },
          { kind: "tip", text: "Keep the late thresholds per stage in one place. They're the business rule people will ask you to change most often." },
        ],
      },
    ],
  },
  {
    slug: "make-your-own-theme",
    title: "Make your own theme in 15 minutes",
    summary:
      "Every component reads the same small set of CSS variables. Start from the closest theme, change a handful of tokens, and the whole library follows.",
    minutes: 15,
    level: "Beginner",
    sections: [
      {
        heading: "Start from the closest theme",
        blocks: [
          { kind: "p", text: "Open the Themes page and switch through them with a busy component on screen, like the pipeline board or pricing. Pick the one whose shape you like most: radius, density and type. Colour is the easiest thing to change later." },
          { kind: "media", type: "gif", caption: "Switching the preview theme on the Themes page while a dashboard is on screen." },
        ],
      },
      {
        heading: "Change five tokens first",
        blocks: [
          { kind: "p", text: "These five do most of the work. Change them, look at a few components, and only then reach for the rest." },
          { kind: "code", lang: "css", code: `:root {
  --background: #fbfaf7;   /* page */
  --foreground: #1b1a17;   /* text */
  --accent: #0e7a5f;       /* links, highlights, focus */
  --radius: 10px;          /* every corner */
  --display-font: "Fraunces", Georgia, serif; /* headings */
}` },
          { kind: "list", items: [
            "Check text contrast on --muted against --background. Aim for at least 4.5:1.",
            "If buttons look off, set --primary and --primary-foreground next.",
            "Tables and cards look wrong? It's almost always --border or --surface.",
          ] },
        ],
      },
      {
        heading: "Ship it as a registry item",
        blocks: [
          { kind: "p", text: "If you want your team to install it with one command, add it to lib/themes.ts in a fork and run the registry build. It writes public/r/theme-<slug>.json." },
          { kind: "code", lang: "bash", code: "npm run registry" },
        ],
      },
    ],
  },
  {
    slug: "agent-friendly-components",
    title: "Write components your agent picks correctly",
    summary:
      "Agents choose components from their names, tags and one-line descriptions. A few habits make the difference between the right part and a near miss.",
    minutes: 8,
    level: "Intermediate",
    sections: [
      {
        heading: "How the agent chooses",
        blocks: [
          { kind: "p", text: "When you ask for a page, the MCP server ranks components by matching your words against each part's name, title, description, tags and a \"use when\" sentence, then nudges the ranking with your favourites and notes. Better metadata means better picks." },
        ],
      },
      {
        heading: "Write the \"use when\" sentence",
        blocks: [
          { kind: "p", text: "One sentence, starting with the situation, not the component. Compare:" },
          { kind: "code", lang: "text", code: "Weak:   \"A card with a number.\"\nStrong: \"Highlighting one headline metric on a dashboard or marketing page.\"" },
          { kind: "p", text: "The strong version matches how people describe what they need, which is what they'll type to the agent." },
        ],
      },
      {
        heading: "Tag with the words your clients use",
        blocks: [
          { kind: "list", items: [
            "Include the plain word and the jargon: \"pipeline\", \"deals\", \"crm\", \"kanban\".",
            "Add the job, not just the shape: \"approvals\", \"intake\", \"invoices\".",
            "Leave out words every component shares, like \"ui\" or \"react\".",
          ] },
        ],
      },
      {
        heading: "Use notes for house rules",
        blocks: [
          { kind: "p", text: "Notes on the Your kit page travel with your agent key. Use them for the rules you'd otherwise repeat in every prompt." },
          { kind: "code", lang: "text", code: "pricing: always three tiers, middle one highlighted, annual toggle on\nhero: never use a stock photo; product screenshot or nothing" },
        ],
      },
    ],
  },
];

export const getGuide = (slug: string) => guides.find((g) => g.slug === slug);
