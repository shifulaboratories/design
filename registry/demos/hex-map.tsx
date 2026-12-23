"use client";

import * as React from "react";
import { HexMap } from "@/components/ui/hex-map";

const CITIES = [
  { name: "New York", lat: 40.7, lng: -74, value: 1840 },
  { name: "London", lat: 51.5, lng: -0.1, value: 1620 },
  { name: "Tokyo", lat: 35.7, lng: 139.7, value: 1490 },
  { name: "São Paulo", lat: -23.5, lng: -46.6, value: 980 },
  { name: "Lagos", lat: 6.5, lng: 3.4, value: 760 },
  { name: "Mumbai", lat: 19.1, lng: 72.9, value: 1210 },
  { name: "Sydney", lat: -33.9, lng: 151.2, value: 690 },
  { name: "San Francisco", lat: 37.8, lng: -122.4, value: 1330 },
  { name: "Mexico City", lat: 19.4, lng: -99.1, value: 610 },
  { name: "Nairobi", lat: -1.3, lng: 36.8, value: 420 },
  { name: "Berlin", lat: 52.5, lng: 13.4, value: 830 },
  { name: "Singapore", lat: 1.4, lng: 103.8, value: 890 },
  { name: "Dubai", lat: 25.2, lng: 55.3, value: 540 },
  { name: "Cape Town", lat: -33.9, lng: 18.4, value: 360 },
];
const THINGS = ["bought a desk lamp", "bought two chairs", "bought a rug", "bought a bookshelf", "bought a floor lamp"];

/** Made-up orders: one new one per tick, from a different city each time. */
const order = (n: number) => ({ id: n, place: CITIES[(n * 5) % CITIES.length].name, text: THINGS[(n * 3) % THINGS.length], size: 12 + ((n * 7) % 30) });

export default function HexMapDemo() {
  const [now, setNow] = React.useState(6);

  // Swap this timer for your own feed.
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setNow((n) => n + 1), 900);
    return () => clearInterval(timer);
  }, []);
  const events = React.useMemo(() => Array.from({ length: 5 }, (_, i) => order(now - i)), [now]);
  const places = React.useMemo(() => {
    const sold = new Map<string, number>();
    for (let i = 0; i <= now; i++) sold.set(order(i).place, (sold.get(order(i).place) ?? 0) + order(i).size);
    return CITIES.map((c) => ({ ...c, value: c.value + (sold.get(c.name) ?? 0) }));
  }, [now]);

  return <HexMap title="Orders today" places={places} events={events} />;
}
