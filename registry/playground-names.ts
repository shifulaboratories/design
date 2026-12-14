/** Components with a props playground on their page. Configs live in components/site/playground.tsx. */
export const playgroundNames = [
  "button",
  "badge",
  "progress",
  "switch",
  "avatar",
  "input",
  "segmented-control",
  "tile-button",
  "stat-card",
  "thinking-indicator",
] as const;

export const hasPlayground = (name: string) => (playgroundNames as readonly string[]).includes(name);
