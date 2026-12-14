import { ClientPortal } from "@/components/ui/client-portal";

export default function ClientPortalDemo() {
  return (
    <ClientPortal
      client="Harbor Dental"
      project="Website and online booking rebuild"
      phases={[
        { name: "Discovery", status: "done", date: "Done 21 Nov" },
        { name: "Design", status: "done", date: "Done 5 Dec" },
        { name: "Build", status: "current", date: "Due 20 Dec" },
        { name: "Launch", status: "upcoming", date: "6 Jan" },
      ]}
      actions={[
        { id: "1", kind: "approve", label: "Approve the booking page copy", due: "Fri 19 Dec" },
        { id: "2", kind: "upload", label: "Upload team headshots", due: "Mon 22 Dec" },
        { id: "3", kind: "sign", label: "Sign the change order for SMS reminders" },
        { id: "4", kind: "review", label: "Review the staging site", done: true },
      ]}
      files={[
        { name: "Homepage design v3.fig", meta: "Design · Updated 2 days ago" },
        { name: "Booking flow map.pdf", meta: "PDF · 1.2 MB · 5 Dec" },
        { name: "Launch checklist", meta: "Doc · Shared by Dana Cho" },
      ]}
      meeting={{ title: "Weekly check-in", when: "Thu 18 Dec, 10:00", href: "#" }}
      invoice={{ number: "INV-1048", amount: "$4,200", due: "Due 22 Dec" }}
      lead={{ name: "Dana Cho", role: "Project lead, Shifu Lab" }}
    />
  );
}
