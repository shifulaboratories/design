# References and theme ideas

Sites worth studying when we design a new theme or component set, what each one does well, and theme ideas we could build from them. We study these for principles (spacing, hierarchy, motion, tokens). We never copy markup, copy or assets.

Last reviewed: December 2026.

## What we took from the two named inspirations

**beautifului.dev** (Beautiful UI, by the Turbo studio) is a set of primitives for AI-native interfaces: loading states, thinking traces, streamed answers with sources, approval cards, tool chips, task rows, a prompt bar, recommendation cards, diff and records tables. What makes it feel good:

- Borders are drawn as a 1px ring in the box-shadow (`0 0 0 1px` plus a tiny drop shadow), so cards look lit rather than outlined.
- Three ink levels (ink, ink-2, ink-3) on cool near-white canvases, with one blue accent and tinted status colours (green, orange, red at about 15% opacity for pill backgrounds).
- Small, dense type: Inter at 12.5–14px, medium weight for labels, mono only for counts and files.
- Every component is staged on a quiet inset panel, often with a hatched stripe pattern, so the component is the only thing with contrast.
- Pill controls outside, 7–8px radius on rows inside a card.

**beui.dev** (beUI) is a motion-first library: 240+ animated React components and a React Native port, installed through the shadcn registry, with an MCP server and an agent skill so coding agents can find and install components. What to take:

- Motion is the product: springs, press states, hover reveals, and sound as an option, always with a reduced-motion fallback.
- Agent-first distribution: Markdown versions of every docs page, `search_components` and `get_install_command` tools. We already have the equivalent in `/api/mcp` and `/r/manifest.json`.
- Light canvas, near-black primary, one saturated accent, glassy surfaces only where something floats.

**Porcelain** is our own theme built from those lessons: cool white, ring-lit cards, one blue signal colour, dense Inter type, plus seven Agent UI components (thinking indicator, reasoning trace, task rows, tool calls, approval card, prompt composer, recommendation card). Every Agent UI part reads only theme tokens, so it also works in Soft, Shifu, Signal and the rest.

## Reference sites

### Product and dashboard UI

| Site | Why it's worth studying |
| --- | --- |
| [Linear](https://linear.app) | Calm density. Analytics hidden behind an Insights tab (progressive disclosure), keyboard-first with a command menu, one accent on near-black. |
| [Vercel](https://vercel.com) | Strategic minimalism. A deployment board that is binary (ready or not), Geist type, hairline grids, one next action per screen. |
| [Stripe Dashboard](https://stripe.com) | One headline metric with a sparkline, then detail. Best-in-class number formatting and tabular alignment. |
| [Attio](https://attio.com) | CRM records tables that feel like a spreadsheet but read like a product: tags, relationship strength, inline editing. |
| [Raycast](https://raycast.com) | A single accent colour in dark mode and launcher-style lists. Good model for command menus. |
| [Resend](https://resend.com) | Headline metric over a status-coloured log table. Very clean developer dark mode. |
| [Mercury](https://mercury.com) | Balance-first fintech trust: big numbers, soft surfaces, restrained colour. |
| [Ramp](https://ramp.com) | Metrics framed as outcomes ("saved this month") rather than raw counts. |
| [Plausible](https://plausible.io) | The whole product on one page. Proof that a dashboard can be one screen. |
| [Supabase](https://supabase.com) | Dark-first with one brand green, dense tables, good empty states. |
| [Railway](https://railway.com) | A node-graph canvas for relational data instead of lists. |
| [Plaintiff Stack](https://plaintiffstack.com) | Soft light cards, stat cards with bars, kanban, trust chips. William's favourite component style (another thread is building that theme). |

### Award-winning marketing sites (for motion and art direction)

| Source | What to look at |
| --- | --- |
| [Awwwards annual winners](https://www.awwwards.com/annual-awards/winners) | 2025 Site of the Year was Lando Norris; Developer Site of the Year was Messenger; E-commerce of the Year was Scout Motors; Agency of the Year Immersive Garden. Study for scroll choreography and type-led art direction, not for component patterns. |
| [Godly](https://godly.website) | A curated feed of the best-looking sites, filterable by type. The fastest way to sample current landing-page fashion. |
| [Mobbin](https://mobbin.com) | Real app screens and flows by pattern (onboarding, paywalls, settings). Use it before designing any new block. |
| [SaaS UI](https://www.saasui.design) and [SaaSFrame](https://www.saasframe.io) | Hundreds of real SaaS dashboard and landing screens, grouped by pattern. |

### Patterns that keep showing up in 2026

1. Calm design: show only what the current task needs (Linear, Calendly).
2. AI as infrastructure: agent work shown inline as steps, chips and approvals, not as a separate "AI" badge (Notion, Intercom). Our Agent UI set covers this.
3. Command menus and unified search (Linear, Slack, Raycast).
4. Progressive disclosure: summary first, detail behind a fold (Stripe, Linear).
5. One headline number, then supporting detail (Stripe, Baremetrics, Resend).
6. Small moments of delight in B2B: celebratory states, friendly empty states (Asana, Notion).

## Built in December 2026

Five themes aimed at the kinds of sites Shifu builds for clients. Each ships with two signature components, and every component in the library works in all five.

| Theme | What we took, and from where | Signature components |
| --- | --- | --- |
| **Console** | Linear and Raycast: near-black panels, one accent, mono IDs, 32px controls, keyboard first. | Issue rows, Shortcut list |
| **Ledger Pro** | Stripe, Mercury and Ramp: tabular figures everywhere, hairline rules instead of shadows, green and red reserved for money. | Balance card, Transaction table |
| **Editorial** | Awwwards and Godly editorial picks: a big serif display face (Fraunces), spaced caps labels, square cards, pill buttons. | Chapter header, Big quote |
| **Glass** | beUI: a gradient canvas, translucent surfaces with a backdrop blur and a bright top edge, springy motion. | Floating dock, Toast stack |
| **Field** | Field-service and clinic booking apps: 48px touch targets, high contrast, amber only for urgent. | Service picker, Visit tracker |

Console, Glass and Field needed tokens the first themes did not: `control-height`, `numeric`, `canvas` and `surface-blur`. They are optional and default to the old behaviour.

## Theme ideas for later

Each one is a token set plus, where noted, a handful of components that show it off.

| Idea | Look | Modelled on | Components to add |
| --- | --- | --- | --- |
| **Records** | Spreadsheet-like white, tag pills, relationship meters | Attio | Records table with tags, filter bar, relationship strength meter |
| **Canvas** | Dot-grid background, nodes and edges, soft shadows | Railway, Figma | Node card, edge connector, minimap |
| **Editorial Night** | Black, big serif display, generous leading, slow fades | Awwwards and Godly editorial picks | Big quote, chapter header, image caption |

When one of these is picked up, add its sources here and fill in what we took from them.
