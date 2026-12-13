import { Faq } from "@/components/ui/faq";

export default function FaqDemo() {
  return (
    <Faq
      eyebrow="Questions"
      title="Before you copy anything."
      items={[
        { q: "Is it free to use?", a: "Yes. Everything is MIT licensed. Use it in personal and commercial work, no credit needed." },
        { q: "Do I need shadcn?", a: "No. Every component is a single file that only needs React, Tailwind v4 and a small cn() helper. The shadcn CLI just makes copying faster." },
        { q: "How do themes work?", a: "Each theme is a set of CSS variables. Paste one theme's CSS into your globals and every component restyles itself." },
        { q: "Can I suggest a component?", a: "Open an issue or a pull request on GitHub. Small, well-named components get merged fastest." },
      ]}
    />
  );
}
