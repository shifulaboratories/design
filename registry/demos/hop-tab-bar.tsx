"use client";

import * as React from "react";
import { Compass, Heart, House, MessageCircle, User } from "lucide-react";
import { HopTabBar } from "@/components/ui/hop-tab-bar";

const items = [
  { label: "Home", icon: <House /> },
  { label: "Explore", icon: <Compass /> },
  { label: "Saved", icon: <Heart /> },
  { label: "Chat", icon: <MessageCircle />, badge: 3 },
  { label: "You", icon: <User /> },
];
const pages = [
  { title: "Good morning, Ana", image: "/art/candy.webp" },
  { title: "Close to you", image: "/art/peaks.webp" },
  { title: "Kept for later", image: "/art/orbs.webp" },
  { title: "Three new messages", image: "/art/folds.webp" },
  { title: "Your trips", image: "/art/tide.webp" },
];

export default function HopTabBarDemo() {
  const [page, setPage] = React.useState(1);
  return (
    <div className="relative h-[480px] w-full max-w-sm overflow-hidden rounded-[2rem] border border-border bg-surface shadow-ui">
      {pages.map((p, i) => (
        <div key={p.title} aria-hidden={i !== page} className={`absolute inset-0 p-5 transition-opacity duration-500 motion-reduce:transition-none ${i === page ? "opacity-100" : "invisible opacity-0"}`}>
          <h3 className="px-1 text-2xl font-semibold">{p.title}</h3>
          {/* eslint-disable-next-line @next/next/no-img-element -- a plain image keeps the demo easy to copy */}
          <img src={p.image} alt="" className="mt-4 h-60 w-full rounded-[calc(var(--radius)*1.2)] object-cover" />
        </div>
      ))}
      <div className="absolute inset-x-3 bottom-3">
        <HopTabBar label="Main" items={items} defaultIndex={1} onChange={setPage} />
      </div>
    </div>
  );
}
