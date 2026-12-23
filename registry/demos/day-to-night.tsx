import { DayToNight } from "@/components/ui/day-to-night";

export default function DayToNightDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.44"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <DayToNight
        title="Leave the city by two."
        moments={[
          { at: 0, time: "2:10 PM", text: "Keys under the blue pot. The kettle is full." },
          { at: 0.3, time: "7:45 PM", text: "Take the small boat out while the light lasts." },
          { at: 0.56, time: "9:20 PM", text: "Somebody has lit the stove." },
          { at: 0.8, time: "11:40 PM", text: "Turn off the lamp and look up." },
        ]}
      />
    </div>
  );
}
