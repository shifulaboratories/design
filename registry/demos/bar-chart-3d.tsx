import { BarChart3d } from "@/components/ui/bar-chart-3d";

export default function BarChart3dDemo() {
  return (
    <BarChart3d
      title="Orders shipped"
      columns={["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug"]}
      rows={[
        { label: "2024", values: [120, 135, 128, 160, 172, 190, 184, 205] },
        { label: "2025", values: [190, 210, 226, 240, 232, 275, 300, 318] },
        { label: "2026", values: [290, 330, 318, 372, 410, 432, 468, 512] },
      ]}
    />
  );
}
