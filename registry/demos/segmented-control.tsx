import { SegmentedControl } from "@/components/ui/segmented-control";

export default function SegmentedControlDemo() {
  return (
    <div className="flex flex-col items-center gap-4">
      <SegmentedControl
        options={[
          { value: "all", label: "All" },
          { value: "live", label: "Live" },
          { value: "building", label: "Building" },
          { value: "soon", label: "Soon" },
        ]}
      />
      <SegmentedControl
        defaultValue="month"
        options={[
          { value: "week", label: "Week" },
          { value: "month", label: "Month" },
          { value: "year", label: "Year" },
        ]}
      />
    </div>
  );
}
