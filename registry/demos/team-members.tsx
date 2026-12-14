import { TeamMembers } from "@/components/ui/team-members";

export default function TeamMembersDemo() {
  return (
    <TeamMembers
      className="max-w-2xl"
      seats={8}
      members={[
        { id: "1", name: "Noor Haddad", email: "noor@tallyhq.com", role: "Owner", lastActive: "Now", you: true },
        { id: "2", name: "Mateo Ruiz", email: "mateo@tallyhq.com", role: "Admin", lastActive: "14m ago" },
        { id: "3", name: "Ingrid Solberg", email: "ingrid@tallyhq.com", role: "Member", lastActive: "3h ago" },
        { id: "4", name: "Kwame Asante", email: "kwame@tallyhq.com", role: "Viewer", lastActive: "6d ago" },
        { id: "5", email: "hana.mori@tallyhq.com", role: "Member", pending: true, lastActive: "Invited 2d ago" },
        { id: "6", email: "ops@northwindfreight.co", role: "Viewer", pending: true, lastActive: "Invited 5d ago" },
      ]}
    />
  );
}
