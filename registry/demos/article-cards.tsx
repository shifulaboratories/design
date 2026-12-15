"use client";
import * as React from "react";
import { ArticleCards, type ArticleCardsProps } from "@/components/ui/article-cards";
import { SegmentedControl } from "@/components/ui/segmented-control";

type State = NonNullable<ArticleCardsProps["state"]>;
const states: { value: State; label: string }[] = [
  { value: "ready", label: "Ready" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
];

const articles = [
  {
    title: "Why your CRM turned back into a spreadsheet",
    href: "#a",
    category: "CRM",
    excerpt: "Three patterns we see in every messy CRM, and the small rules that keep it clean after launch.",
    author: { name: "Theo Brandt" },
    date: "Dec 9, 2026",
    readTime: "6 min",
  },
  { title: "The five automations every service business should run", href: "#b", category: "Automation", excerpt: "Lead routing, follow-ups, invoicing, reviews and the weekly report.", author: { name: "Ada Park" }, date: "Dec 2, 2026", readTime: "4 min" },
  { title: "A website is a form with a story around it", href: "#c", category: "Websites", excerpt: "How we design marketing sites around the one action that matters.", author: { name: "Maya Chen" }, date: "Nov 25, 2026", readTime: "5 min" },
  { title: "What we learned moving 12 firms off spreadsheets", href: "#d", category: "Case notes", excerpt: "The migration checklist, the surprises, and what we'd do differently.", author: { name: "Theo Brandt" }, date: "Nov 18, 2026", readTime: "8 min" },
];

export default function ArticleCardsDemo() {
  const [state, setState] = React.useState<State>("ready");
  return (
    <div className="flex w-full flex-col items-center gap-2 pt-6">
      <SegmentedControl options={states} value={state} onValueChange={setState} />
      <ArticleCards eyebrow="Blog" title="Notes from the work" viewAll={{ label: "All posts", href: "#" }} articles={articles} featureFirst state={state} />
    </div>
  );
}
