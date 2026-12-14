import { AlertTriangle, CreditCard, Rocket } from "lucide-react";
import { NotificationList } from "@/components/ui/notification-list";

export default function NotificationListDemo() {
  return (
    <NotificationList
      title="Inbox"
      items={[
        {
          id: "1",
          actor: "Jonah Patel",
          action: "requested a refund on",
          target: "Order #48213",
          detail: "for $129.00",
          time: "4m",
          group: "today",
          unread: true,
          actions: [{ label: "Approve", variant: "primary" }, { label: "View" }],
        },
        { id: "2", actor: "Mei Lin", action: "mentioned you in", target: "Spring launch checklist", time: "32m", group: "today", unread: true, mention: true },
        {
          id: "3",
          actor: "Deploys",
          action: "shipped",
          target: "storefront-web v2.14",
          detail: "to production",
          time: "1h",
          group: "today",
          icon: <Rocket />,
          tint: "green",
        },
        {
          id: "4",
          actor: "Billing",
          action: "could not charge",
          target: "Harbor & Pine",
          detail: "card expired",
          time: "3h",
          group: "today",
          unread: true,
          icon: <CreditCard />,
          tint: "orange",
          actions: [{ label: "View" }],
        },
        { id: "5", actor: "Sam Okoye", action: "assigned you", target: "Ticket #2291", time: "Mon", group: "earlier", mention: true },
        { id: "6", actor: "Uptime", action: "flagged slow responses on", target: "/api/checkout", time: "Sun", group: "earlier", icon: <AlertTriangle />, tint: "rose" },
      ]}
    />
  );
}
