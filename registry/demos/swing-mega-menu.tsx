import { SwingMegaMenu } from "@/components/ui/swing-mega-menu";
import { buttonVariants } from "@/components/ui/button";

type Row = { title: string; note: string };

const Rows = ({ rows, columns }: { rows: Row[]; columns?: boolean }) => (
  <ul className={columns ? "grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-1 p-3" : "grid gap-1 p-3"}>
    {rows.map((row) => (
      <li key={row.title}>
        <a href="#" className="block rounded-[calc(var(--radius)*0.7)] p-3 hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-accent">
          <span className="block text-sm font-medium">{row.title}</span>
          <span className="mt-0.5 block text-sm text-muted">{row.note}</span>
        </a>
      </li>
    ))}
  </ul>
);

const product = [
  { title: "Bookings", note: "Tables, rooms and events in one diary" },
  { title: "Payments", note: "Deposits, tabs and split bills" },
  { title: "Kitchen", note: "Orders that reach the right station" },
  { title: "Guests", note: "Who they are and what they like" },
];
const guides = [
  { title: "Opening a second site", note: "What changes, and what should not" },
  { title: "Fewer no-shows", note: "Deposits people don't mind paying" },
  { title: "Reading your numbers", note: "Five to check on a Monday" },
];

const items = [
  { label: "Product", width: 540, panel: <Rows rows={product} columns /> },
  {
    label: "Customers",
    width: 640,
    panel: (
      <a href="#" className="group grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
        {/* eslint-disable-next-line @next/next/no-img-element -- a plain image keeps the demo easy to copy */}
        <img src="/art/arches-w.webp" alt="" className="h-60 w-full object-cover" />
        <span className="flex flex-col justify-center p-6">
          <span className="text-xl font-semibold text-balance">Casa Rosa filled its Tuesdays</span>
          <span className="mt-2 text-sm text-muted">Forty more covers a week from one change to how they take bookings.</span>
          <span className="mt-4 text-sm font-medium underline underline-offset-4">Read the story</span>
        </span>
      </a>
    ),
  },
  { label: "Guides", width: 340, panel: <Rows rows={guides} /> },
  { label: "Pricing", href: "#" },
];

export default function SwingMegaMenuDemo() {
  return (
    <div data-thumb-scroll="0" className="@container relative flex h-[600px] flex-col overflow-clip bg-surface-2">
      <SwingMegaMenu
        brand="Tably"
        items={items}
        defaultOpen="Product"
        actions={
          <a href="#" className={buttonVariants({ size: "sm" })}>
            Start free
          </a>
        }
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- a plain image keeps the demo easy to copy */}
      <img src="/art/candy.webp" alt="" className="min-h-0 w-full flex-1 object-cover" />
      <p className="display bg-background px-5 py-8 text-[clamp(1.75rem,6cqi,4rem)]">Full house, calm kitchen.</p>
    </div>
  );
}
