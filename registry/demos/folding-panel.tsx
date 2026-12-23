import { FoldingPanel } from "@/components/ui/folding-panel";

const stops = [
  { time: "09:30", title: "Old harbour walk", text: "Meet Inês by the blue kiosk. Bring good shoes." },
  { time: "13:00", title: "Lunch at Casa Azul", text: "Table for four in the courtyard, under Ruiz." },
  { time: "16:15", title: "Tile workshop", text: "Paint two each. They ship them home for you." },
  { time: "21:00", title: "Rooftop cinema", text: "Blankets are free. The bar is not." },
];

export default function FoldingPanelDemo() {
  return (
    <FoldingPanel title="Saturday in Lisbon" summary="4 stops, 6 km on foot" defaultOpen className="max-w-md">
      {stops.map((s) => (
        <div key={s.time} className="flex gap-5">
          <p className="w-12 shrink-0 text-sm text-muted tabular-nums">{s.time}</p>
          <div>
            <p className="font-medium">{s.title}</p>
            <p className="mt-1 text-sm text-muted">{s.text}</p>
          </div>
        </div>
      ))}
    </FoldingPanel>
  );
}
