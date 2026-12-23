"use client";

import { MeaningMap, type MapDocument, type MapPoint } from "@/components/ui/meaning-map";

const documents: MapDocument[] = [
  { id: "refund", title: "Refund policy", group: "Support", at: [-0.92, 0.42, 0.3] },
  { id: "late", title: "What to say about late parcels", group: "Support", at: [-1.1, 0.12, 0.05] },
  { id: "angry", title: "Calming an angry caller", group: "Support", at: [-0.72, 0.62, -0.15] },
  { id: "return", title: "Returns by country", group: "Support", at: [-0.78, 0.15, 0.42] },
  { id: "hours", title: "Holiday support hours", group: "Support", at: [-1.2, 0.5, -0.2] },
  { id: "late-pay", title: "Customers who pay late", group: "Money", at: [0.02, -0.55, 0.66] },
  { id: "invoice", title: "Invoice template", group: "Money", at: [0.28, -0.72, 0.48] },
  { id: "credit", title: "When to give store credit", group: "Money", at: [-0.36, -0.2, 0.55] },
  { id: "budget", title: "Budget for next year", group: "Money", at: [0.42, -0.5, 0.9] },
  { id: "tax", title: "Tax checklist", group: "Money", at: [0.2, -0.88, 0.82] },
  { id: "leave", title: "Parental leave", group: "People", at: [0.88, 0.52, 0.25] },
  { id: "first-day", title: "Your first day", group: "People", at: [1.08, 0.3, -0.05] },
  { id: "burnout", title: "Signs a teammate is burning out", group: "People", at: [0.66, 0.66, -0.2] },
  { id: "raise", title: "How raises are decided", group: "People", at: [0.76, 0.1, 0.4] },
  { id: "holiday", title: "Booking time off", group: "People", at: [1.12, 0.62, 0.1] },
  { id: "outage", title: "Site down: who to call", group: "Product", at: [0.1, 0.1, -0.95] },
  { id: "roadmap", title: "Roadmap to summer", group: "Product", at: [0.44, -0.2, -0.88] },
  { id: "login", title: "Why log-ins fail on old phones", group: "Product", at: [-0.18, 0.28, -0.72] },
  { id: "checkout", title: "Checkout tests that worked", group: "Product", at: [0.16, -0.3, -0.62] },
  { id: "names", title: "Naming new features", group: "Product", at: [0.62, 0.02, -1.08] },
];

const searches = [
  { text: "They want their money back", at: [-0.72, 0.18, 0.4] as MapPoint },
  { text: "Someone on my team seems tired", at: [0.78, 0.56, -0.02] as MapPoint },
  { text: "Everything is on fire", at: [-0.12, 0.26, -0.72] as MapPoint },
];

/** Stands in for an embedding model: lands near the documents that share a word, or a theme. */
const hints: Record<string, string> = { money: "Money", pay: "Money", cost: "Money", team: "People", job: "People", hire: "People", bug: "Product", app: "Product", customer: "Support", help: "Support" };
function find(text: string): MapPoint {
  const words = text.toLowerCase().split(/\W+/).filter((w) => w.length > 2);
  const like = documents.filter((d) => words.some((w) => d.title.toLowerCase().includes(w) || hints[w] === d.group));
  const near = like.length ? like : documents.slice(text.length % 15, (text.length % 15) + 3);
  return [0, 1, 2].map((k) => near.reduce((sum, d) => sum + d.at[k], 0) / near.length) as MapPoint;
}

export default function MeaningMapDemo() {
  return <MeaningMap documents={documents} searches={searches} onSearch={find} />;
}
