import { BookOpen, Mail, ShoppingCart, UserPlus, Workflow } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

export default function EmptyStateDemo() {
  return (
    <EmptyState
      icon={<Workflow />}
      title="No automations yet"
      body="Automations send the right email when a customer signs up, abandons a cart or goes quiet. Build one from scratch or start from a proven flow."
      secondaryAction={{ label: "Read the guide", icon: <BookOpen />, href: "#" }}
      primaryAction={{ label: "New automation", href: "#" }}
      templates={[
        { label: "Welcome series", icon: <Mail />, tint: "blue", href: "#" },
        { label: "Abandoned cart", icon: <ShoppingCart />, tint: "orange", href: "#" },
        { label: "Win-back", icon: <UserPlus />, tint: "green", href: "#" },
      ]}
    />
  );
}
