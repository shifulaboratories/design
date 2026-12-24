import { LanyardBadge } from "@/components/ui/lanyard-badge";

export default function LanyardBadgeDemo() {
  return (
    <div className="w-full max-w-3xl">
      <LanyardBadge
        label="Ana Ruiz's speaker pass"
        strap="Form 27"
        back={
          <div className="flex size-full flex-col bg-primary p-6 pt-12 text-primary-foreground">
            <p className="text-sm font-medium">Friday, main hall</p>
            <ul className="mt-4 grid gap-3 text-sm">
              <li>9:30 Doors and coffee</li>
              <li>10:00 Objects with manners</li>
              <li>12:00 Lunch on the roof</li>
              <li>14:00 Workshop, room 3</li>
            </ul>
            <p className="mt-auto text-sm">Wifi: form27</p>
          </div>
        }
      >
        <div className="flex size-full flex-col p-5 pt-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art/arches.webp" alt="" draggable={false} className="min-h-0 w-full flex-1 rounded-xl object-cover" />
          <p className="mt-4 text-sm font-medium text-muted">Speaker</p>
          <p className="display text-3xl">Ana Ruiz</p>
          <p className="mt-1 text-sm text-muted">Industrial designer, Oslo</p>
        </div>
      </LanyardBadge>
    </div>
  );
}
