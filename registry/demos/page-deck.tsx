import { CalendarDays, ChartNoAxesColumn, ImageIcon, Music, NotebookPen } from "lucide-react";
import { PageDeck } from "@/components/ui/page-deck";

/* eslint-disable @next/next/no-img-element -- plain images keep the demo easy to copy */
const photos = ["dunes", "peaks", "candy", "arches", "tide", "orbs", "folds", "blocks", "ring"];
const days = [["Mon", "Studio visit", "10:00"], ["Tue", "Lunch with Mei", "12:30"], ["Wed", "Print deadline", "17:00"], ["Thu", "Train to Porto", "08:12"], ["Fri", "Nothing at all", "All day"]];
const bars = [38, 52, 44, 67, 58, 81, 74, 92, 86, 100];

const pages = [
  {
    label: "Photos",
    icon: <ImageIcon />,
    content: (
      <div className="grid h-full grid-cols-3 gap-1">
        {photos.map((name) => (
          <img key={name} src={`/art/${name}-s.webp`} alt="" className="size-full min-h-0 object-cover" />
        ))}
      </div>
    ),
  },
  {
    label: "Week",
    icon: <CalendarDays />,
    content: (
      <div className="flex h-full flex-col p-[6%]">
        <h3 className="display text-4xl">This week</h3>
        <ul className="mt-6 divide-y divide-border">
          {days.map(([day, what, when]) => (
            <li key={day} className="flex gap-5 py-4">
              <span className="w-10 text-muted">{day}</span>
              <span className="min-w-0 flex-1 font-medium">{what}</span>
              <span className="tabular-nums">{when}</span>
            </li>
          ))}
        </ul>
      </div>
    ),
  },
  {
    label: "Listening",
    icon: <Music />,
    content: (
      <div className="relative flex h-full flex-col justify-end">
        <img src="/art/folds.webp" alt="" className="absolute inset-0 size-full object-cover" />
        <div className="relative m-[5%] mb-20 rounded-ui bg-background p-6">
          <h3 className="text-2xl font-semibold">Slow Glass</h3>
          <p className="mt-1 text-muted">Ana Duarte Quartet</p>
          <div className="mt-5 h-1.5 rounded-full bg-surface-2">
            <div className="h-full w-2/5 rounded-full bg-accent" />
          </div>
        </div>
      </div>
    ),
  },
  {
    label: "Sales",
    icon: <ChartNoAxesColumn />,
    content: (
      <div className="flex h-full flex-col p-[6%] pb-24">
        <p className="text-muted">Sales this month</p>
        <h3 className="display mt-2 text-5xl tabular-nums">$48,210</h3>
        <div aria-hidden className="mt-8 flex min-h-0 flex-1 items-end gap-[2%]">
          {bars.map((h, i) => (
            <span key={i} className="flex-1 rounded-t-md bg-accent" style={{ height: `${h}%`, opacity: 0.35 + i * 0.07 }} />
          ))}
        </div>
      </div>
    ),
  },
  {
    label: "Notes",
    icon: <NotebookPen />,
    content: (
      <div className="h-full bg-surface-2 p-[6%]">
        <h3 className="display text-4xl">Ideas for the shop window</h3>
        <p className="mt-6 max-w-lg text-lg leading-relaxed">A tiny lift that goes up and down all night. Each floor is a different season. Someone small lives on the roof.</p>
      </div>
    ),
  },
];

export default function PageDeckDemo() {
  return (
    <div data-thumb-scroll="0">
      <PageDeck pages={pages} defaultIndex={2} defaultOpen className="h-[600px]" />
    </div>
  );
}
