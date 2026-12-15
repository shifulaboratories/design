import { TeamGrid } from "@/components/ui/team-grid";

export default function TeamGridDemo() {
  return (
    <TeamGrid
      eyebrow="Team"
      title="The people doing the work"
      description="Small on purpose. You talk to the people who build it."
      people={[
        { name: "Ada Park", role: "Automation lead", bio: "Ran ops at a 40-person agency before rebuilding it in Zapier and code.", links: [{ label: "LinkedIn", href: "#" }] },
        { name: "Theo Brandt", role: "CRM architect", bio: "Has migrated more spreadsheets into HubSpot than he'd like to admit.", links: [{ label: "LinkedIn", href: "#" }, { label: "Site", href: "#" }] },
        { name: "Maya Chen", role: "Web designer", bio: "Designs sites that load fast and that clients can edit themselves.", links: [{ label: "Dribbble", href: "#" }] },
      ]}
      hiring={{ title: "Join us", description: "We're looking for a HubSpot specialist who likes clean data.", href: "#" }}
      columns={4}
    />
  );
}
