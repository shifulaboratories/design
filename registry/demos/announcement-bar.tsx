import { AnnouncementBar } from "@/components/ui/announcement-bar";

export default function AnnouncementBarDemo() {
  return (
    <div className="flex w-full flex-col gap-4">
      <AnnouncementBar tag="New" message="Workflow audits are open for January." link={{ label: "Book a slot", href: "#" }} />
      <AnnouncementBar tone="accent" message="The CRM migration guide is live." link={{ label: "Read it", href: "#" }} dismissible storageKey="demo-announcement" />
    </div>
  );
}
