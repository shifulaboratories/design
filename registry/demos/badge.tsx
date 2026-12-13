import { Badge } from "@/components/ui/badge";

export default function BadgeDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Badge>Draft</Badge>
      <Badge tone="accent" dot>Building</Badge>
      <Badge tone="success" dot>Live</Badge>
      <Badge tone="warning">41 days</Badge>
      <Badge tone="danger">Blocked</Badge>
    </div>
  );
}
